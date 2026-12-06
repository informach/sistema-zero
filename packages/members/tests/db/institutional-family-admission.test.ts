/**
 * C3: a admissão do perfil que a família assumiu da escola, no PostgreSQL real. O transporte do
 * Auth (o comando do worker e a fonte do crachá) é fixture declarada; o banco, as migrations, a
 * política Kids e os gravadores são os de verdade.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { InstitutionalProfileAdmissionCommand } from '@sistemazero/core/profile-admission/institutional-admission'
import { and, eq, sql } from 'drizzle-orm'
import { KidsProfileAdmissionService } from '../../src/application/kids-journey/kids-profile-admission.service'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import { ProfileAdmissionInstitutionalOriginError } from '../../src/domain/kids-journey/kids-journey.errors'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { DrizzleInstitutionalFamilyAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/institutional-family-admission'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import {
  canonicalLearnerProfiles,
  creationSubjectGenerations,
  kidsJourneyEarned,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

/** O erro de uma promessa, ou `null` (nunca `expect(promise).rejects` com o postgres.js). */
/** A Jornada reconciliada de novo muda só a ordem das listas e o `updatedAt`: o conteúdo fica. */
function sameJourney(rows: readonly Record<string, unknown>[]) {
  return rows.map(({ updatedAt: _updatedAt, ...row }) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        Array.isArray(value) ? [...value].map(String).sort() : value,
      ]),
    ),
  )
}

async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'C3: admissão do perfil assumido da escola no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      await publishKidsSeedForTest(database.connection.db)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })

    const commandFor = (
      f: ReturnType<typeof schoolExecutionRequestFixture>,
      family = randomUUID(),
    ): InstitutionalProfileAdmissionCommand => ({
      purpose: 'institutional_profile_admission_v1',
      profileId: f.profileId,
      accountUserId: family,
      institutionId: f.institutionId,
      registrationId: f.registrationId,
      authProfileCreatedAtUTC6: f.generationCreatedAt,
    })
    const services = (f: ReturnType<typeof schoolExecutionRequestFixture>) => {
      const db = database.connection.db
      return {
        family: new KidsProfileAdmissionService(
          new DrizzleKidsJourneyRepository(db, f.options.clock),
          new DrizzleInstitutionalFamilyAdmissionRepository(db, f.options.clock),
        ),
        school: new SchoolLearningAdmissionService({
          seats: { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
          store: new DrizzleSchoolLearningAdmissionRepository(db, f.options.clock),
        }),
      }
    }
    async function state(profileId: string) {
      const db = database.connection.db
      const [profile] = await db
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, profileId))
      const [anchor] = await db
        .select()
        .from(creationSubjectGenerations)
        .where(
          and(
            eq(creationSubjectGenerations.subjectKind, 'learner_profile'),
            eq(creationSubjectGenerations.subjectId, profileId),
          ),
        )
      const journey = await db
        .select()
        .from(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, profileId))
      const origins = await db
        .select()
        .from(subjectDomainOrigins)
        .where(eq(subjectDomainOrigins.subjectId, profileId))
      return { profile, anchor, journey, origins }
    }

    test('sem o crachá antes: o mesmo perfil nasce com a origem da matrícula, sem a conta da família; repetir e o crachá depois reaproveitam', async () => {
      const f = schoolExecutionRequestFixture(),
        command = commandFor(f),
        { family, school } = services(f)
      const receipt = await family.initializeInstitutional(command)
      expect(receipt).toMatchObject({
        profileId: f.profileId,
        accountUserId: command.accountUserId,
        institutionId: f.institutionId,
        registrationId: f.registrationId,
        authProfileCreatedAtUTC6: f.generationCreatedAt,
        status: 'materialized',
      })
      expect(receipt?.policyVersion).toBeGreaterThan(0)
      const first = await state(f.profileId)
      expect(first.profile?.creatorAccountSnapshotId).toBeNull()
      expect(first.profile?.originInstitutionId).toBe(f.institutionId)
      expect(first.profile?.originRegistrationId).toBe(f.registrationId)
      expect(first.anchor?.creatorAccountSnapshotId).toBeNull()
      expect(first.anchor?.institutionOriginSha256).toBe(first.profile?.institutionOriginSha256)
      expect(first.journey).toHaveLength(1)
      expect(first.journey[0]?.accountId).toBeNull()
      expect(
        first.origins
          .map((row) => row.domain)
          .sort()
          .join(','),
      ).toBe('creations,curriculum,gamification,learning,persona')
      expect(
        first.origins.every(
          (row) =>
            row.creatorAccountSnapshotId === null &&
            row.sourceKind === 'learner_materialization_v2' &&
            row.institutionOriginSha256 === first.profile?.institutionOriginSha256,
        ),
      ).toBe(true)
      // A conta da família não aparece em nenhuma linha do perfil.
      const [leak] = await database.connection.db.execute<{ found: boolean }>(
        sql`select exists(select 1 from members.kids_journey_earned where account_id=${command.accountUserId}::uuid) as found`,
      )
      expect(leak?.found).toBe(false)
      // Repetir devolve o mesmo, sem linha nova.
      expect(await family.initializeInstitutional(command)).toEqual(receipt)
      // O crachá depois reaproveita os recibos: mesma geração, nenhum recibo novo.
      const admitted = await school.prepare(createSchoolLearningExecutionRequest(f.options))
      expect(admitted).toMatchObject({ profileId: f.profileId, creationSource: 'canonical' })
      const after = await state(f.profileId)
      expect(after.anchor).toEqual(first.anchor)
      expect(after.origins.map((row) => row.receiptRef).sort()).toEqual(
        first.origins.map((row) => row.receiptRef).sort(),
      )
      expect(sameJourney(after.journey)).toEqual(sameJourney(first.journey))
    })

    test('o crachá admitiu antes: a família recebe o recibo sobre o que já existe, sem recriar nada', async () => {
      const f = schoolExecutionRequestFixture(),
        { family, school } = services(f)
      await school.prepare(createSchoolLearningExecutionRequest(f.options))
      const before = await state(f.profileId)
      const receipt = await family.initializeInstitutional(commandFor(f))
      expect(receipt?.status).toBe('materialized')
      const after = await state(f.profileId)
      expect(after.profile).toEqual(before.profile)
      expect(after.anchor).toEqual(before.anchor)
      expect(after.origins.map((row) => row.receiptRef).sort()).toEqual(
        before.origins.map((row) => row.receiptRef).sort(),
      )
      expect(sameJourney(after.journey)).toEqual(sameJourney(before.journey))
    })

    test('outra matrícula ou outro nascimento para o mesmo perfil: conflito, nada muda', async () => {
      const f = schoolExecutionRequestFixture(),
        { family, school } = services(f)
      await school.prepare(createSchoolLearningExecutionRequest(f.options))
      const before = await state(f.profileId)
      for (const forged of [
        { ...commandFor(f), registrationId: randomUUID() },
        { ...commandFor(f), institutionId: randomUUID() },
        { ...commandFor(f), authProfileCreatedAtUTC6: '2026-12-05T12:00:00.000000Z' },
      ])
        expect(await rejection(family.initializeInstitutional(forged))).toBeInstanceOf(
          LearnerProfileConflictError,
        )
      const after = await state(f.profileId)
      expect(after).toEqual(before)
    })

    test('a materialização antiga pela conta deixa o perfil com dono errado: a admissão recusa, sem adotar', async () => {
      const f = schoolExecutionRequestFixture(),
        family = randomUUID(),
        { family: service } = services(f)
      // O caminho de antes do C3: o worker mandava só a conta e o Members gravava a Jornada nela.
      await new DrizzleKidsJourneyRepository(
        database.connection.db,
        f.options.clock,
      ).initializeProfile({ userId: f.profileId, accountId: family })
      expect(
        await rejection(service.initializeInstitutional(commandFor(f, family))),
      ).toBeInstanceOf(LearnerProfileConflictError)
      const after = await state(f.profileId)
      expect(after.profile).toBeUndefined()
      expect(after.anchor).toBeUndefined()
      expect(after.origins).toEqual([])
    })

    test('revisão do C3: a rota da CONTA recusa o perfil de origem da escola antes de gravar (Auth antigo numa implantação dividida)', async () => {
      const f = schoolExecutionRequestFixture(),
        command = commandFor(f),
        { family } = services(f)
      await family.initializeInstitutional(command)
      const before = await state(f.profileId)
      // O pedido de um worker antigo: só a dona de agora, sem a origem.
      expect(
        await rejection(
          family.initialize({ userId: f.profileId, accountId: command.accountUserId }),
        ),
      ).toBeInstanceOf(ProfileAdmissionInstitutionalOriginError)
      const after = await state(f.profileId)
      expect(sameJourney(after.journey)).toEqual(sameJourney(before.journey))
      expect(after.profile).toEqual(before.profile)
      expect(after.origins.map((row) => row.receiptRef).sort()).toEqual(
        before.origins.map((row) => row.receiptRef).sort(),
      )
      const [leak] = await database.connection.db.execute<{ found: boolean }>(
        sql`select exists(select 1 from members.kids_journey_earned where account_id=${command.accountUserId}::uuid) as found`,
      )
      expect(leak?.found).toBe(false)
      // O perfil da família (sem origem da escola) segue a admissão da conta de sempre.
      const own = { userId: randomUUID(), accountId: randomUUID() }
      expect(await family.initialize(own)).toMatchObject(own)
    })

    test('histórico V1 de arquivos no perfil: recusa, sem adotar os arquivos nem criar o registro', async () => {
      const f = schoolExecutionRequestFixture(),
        { family } = services(f)
      await database.connection
        .sql`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values(${f.profileId},${randomUUID()},'kids','studio',1)`
      expect(await rejection(family.initializeInstitutional(commandFor(f)))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      const after = await state(f.profileId)
      expect(after.profile).toBeUndefined()
      expect(after.origins).toEqual([])
      expect(after.journey).toEqual([])
    })
  },
)
