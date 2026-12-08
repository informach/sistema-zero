import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { profileMergeChoicesHash } from '@sistemazero/core/profile-merge'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { SchoolAccessService } from '../../src/application/school-access/school-access.service'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import {
  ProfileMergeBirthDateMismatchError,
  ProfileMergeConflictError,
  ProfileMergeNotAllowedError,
} from '../../src/domain/profile-merge/errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProfileMergeRepository } from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import {
  institutionAccessTickets,
  institutionBadges,
  institutionLearnerProfiles,
  profileMergeRuns,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolAccessRepository } from '../../src/infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'

/**
 * Lote M do Sistema Zero Escola no PostgreSQL real: a junção do perfil da escola no da família,
 * lado Auth. As três coortes começam só com o vínculo certo, uma junção viva por perfil, o propósito
 * dos pares, a cerca e o vínculo com a volta. Banco próprio de teste (`TEST_DATABASE_URL`, com
 * "test" no nome); sem ele a suíte se pula. O consentimento (a sessão do responsável) é provado no
 * serviço; aqui a junção passa a `running` pelo SQL.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const STAFF = '33333333-3333-4333-8333-333333333333'

const failure = (promise: PromiseLike<unknown>) =>
  Promise.resolve(promise).then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!databaseUrl)('Junção do perfil da escola no PostgreSQL real (lote M)', () => {
  let conn: DbConnection
  let schoolRepository: DrizzleSchoolAccessRepository
  let merges: DrizzleProfileMergeRepository
  let users: DrizzleUserRepository
  let adult: UserAggregate
  let SCHOOL = randomUUID()
  const later = new Date(Date.now() + 60_000)

  const school = () =>
    new SchoolAccessService({
      repository: schoolRepository,
      tokens: createJoseTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
        accessTtlSeconds: 900,
      }),
      guardians: {
        resolveParentSession: async (userId, sessionId) => ({
          actor: { actorId: userId, sessionId },
          recentAuthentication: true,
        }),
      },
      guardianAuthority: {
        authorize: async (request) => ({
          actor: request.actor,
          profileId: request.profileId,
          permission: request.permission,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(Date.now() + 1500).toISOString(),
        }),
      },
      provisionalWork: { hasWork: async () => false },
    })

  const actor = () => ({ actorId: adult.id, sessionId: randomUUID() })
  const claimsOf = (user: UserAggregate): AccessTokenClaims => ({
    sub: user.id,
    sid: randomUUID(),
    authTime: Math.floor(Date.now() / 1000),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    status: user.status,
    app: 'familia',
  })

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('TEST_DATABASE_URL é obrigatório para esta suíte')
    if (!new URL(databaseUrl).pathname.includes('test'))
      throw new Error('Use banco dedicado de teste')
    conn = createDbConnection(databaseUrl, { max: 8 })
    await conn.sql`set client_min_messages = warning`
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    schoolRepository = new DrizzleSchoolAccessRepository(conn.db)
    merges = new DrizzleProfileMergeRepository(conn.db)
    users = new DrizzleUserRepository(conn.db)
  })
  afterAll(async () => {
    await conn?.close()
  })
  beforeEach(async () => {
    SCHOOL = randomUUID()
    adult = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`juncao-${randomUUID()}@example.com`),
      passwordHash: 'unused-test-hash',
      firstName: 'Mariana',
      lastName: 'Costa',
      role: 'customer',
    })
    await users.create(adult)
  })

  async function learnerWithTicket(birthDate = '2016-03-14') {
    const registrationId = randomUUID()
    const { profileId } = await school().ensureLearnerProfile({
      requestId: registrationId,
      institutionId: SCHOOL,
      registrationId,
      fullName: 'Theo Almeida Costa',
      birthDate,
    })
    const { tickets } = await school().issueTickets({
      institutionId: SCHOOL,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      items: [{ registrationId, className: '5º ano B', fullName: 'Theo Almeida Costa', birthDate }],
    })
    const issued = tickets[0]
    if (issued?.outcome !== 'issued') throw new Error('Bilhete não saiu')
    return { registrationId, provisionalId: profileId, code: issued.code }
  }

  async function familyChild(birthDate: string | null = '2016-03-14') {
    const id = randomUUID()
    const now = new Date()
    await conn.db.insert(profiles).values({
      id,
      accountUserId: adult.id,
      name: 'Theo da família',
      birthDate,
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    return id
  }

  async function ticketIdOf(code: string) {
    const [row] = await conn.db
      .select({ id: institutionAccessTickets.id })
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.institutionId, SCHOOL))
    if (!row) throw new Error(`sem bilhete ${code}`)
    return row.id
  }

  async function running(runId: string) {
    await conn.db
      .update(profileMergeRuns)
      .set({
        state: 'running',
        preview: [],
        previewHash: 'a'.repeat(64),
        previewExpiresAt: later,
        consentRecord: { choices: {} },
        consentHash: 'b'.repeat(64),
        consentedAt: new Date(),
      })
      .where(eq(profileMergeRuns.id, runId))
  }

  test('coorte b: o perfil assumido junta com o outro perfil da família, e a volta restaura', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(adult), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    const target = await familyChild()
    const runId = randomUUID()
    const { run, created } = await merges.startFromProfiles(
      actor(),
      runId,
      { sourceProfileId: student.provisionalId, targetProfileId: target },
      { target: later, source: later },
    )
    expect(created).toBe(true)
    expect(run.origin).toBe('taken_provisional')
    expect(run.state).toBe('previewing')
    expect(run.institutionName).toBe('Escola Ipê Amarelo')

    // Uma junção viva por perfil.
    expect(
      await failure(
        merges.startFromProfiles(
          { actorId: randomUUID(), sessionId: randomUUID() },
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: target },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeConflictError)

    // O propósito: só a prévia em `previewing`, com os fatos de F.
    const preview = await merges.purpose({
      purpose: 'profile_merge_purpose_v1',
      runId,
      peer: 'members',
    })
    expect(preview.run?.allows).toBe('preview')
    expect(preview.run?.target.creatorAccountId).toBe(adult.id)

    await running(runId)
    const apply = await merges.purpose({
      purpose: 'profile_merge_purpose_v1',
      runId,
      peer: 'members',
    })
    // O passo seguinte é a cerca do Auth: nenhum par aplica ainda.
    expect(apply.run?.allows).toBeNull()
    expect(apply.run?.choicesHash).toBe(profileMergeChoicesHash({}))

    const fence = await merges.applyFence(runId)
    expect(fence).toEqual({ status: 'active' })
    const [archived] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.provisionalId))
    expect(archived?.status).toBe('archived')
    await merges.recordStep(runId, 'auth_fence', { state: 'done', before: fence })
    expect(
      (await merges.purpose({ purpose: 'profile_merge_purpose_v1', runId, peer: 'members' })).run
        ?.allows,
    ).toBe('apply')
    await merges.recordStep(runId, 'members', { state: 'done' })
    await merges.recordStep(runId, 'hub', { state: 'done' })

    const link = await merges.applyLink(runId)
    const [linked] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.provisionalProfileId, student.provisionalId))
    expect(linked?.linkMode).toBe('link_existing')
    expect(linked?.profileId).toBe(target)
    await merges.recordStep(runId, 'auth_link', { state: 'done', before: link })

    // A volta: o vínculo e o perfil voltam como estavam.
    await merges.startReverting(runId, 'step_failed')
    await merges.revertLink(runId, link as never)
    const [back] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.provisionalProfileId, student.provisionalId))
    expect(back?.linkMode).toBe('take_provisional')
    expect(back?.profileId).toBe(student.provisionalId)
    await merges.revertFence(runId, fence as { status: string })
    const [active] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.provisionalId))
    expect(active?.status).toBe('active')
    await merges.finish(runId, 'reverted', 'step_failed')
    const view = await merges.readForStaff(runId)
    expect(view.state).toBe('reverted')
    expect(view.finishedAt).not.toBeNull()
  })

  test('coorte c: o bilhete só é resgatado no vínculo, com o crachá indo para F', async () => {
    const student = await learnerWithTicket()
    const { badges } = await school().issueBadges({
      institutionId: SCHOOL,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      validThrough: '2099-12-20',
      items: [
        {
          registrationId: student.registrationId,
          className: '5º ano B',
          fullName: 'Theo Almeida Costa',
        },
      ],
    })
    expect(badges[0]?.outcome).toBe('issued')
    const target = await familyChild()
    const ticketId = await ticketIdOf(student.code)
    const runId = randomUUID()
    const { run } = await merges.startFromTicket(actor(), runId, {
      ticketId,
      targetProfileId: target,
      authorizedUntil: later,
    })
    expect(run.origin).toBe('school_ticket')
    const [pending] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.id, ticketId))
    expect(pending?.state).toBe('pending')

    await running(runId)
    await merges.recordStep(runId, 'auth_fence', {
      state: 'done',
      before: await merges.applyFence(runId),
    })
    await merges.recordStep(runId, 'members', { state: 'done' })
    await merges.recordStep(runId, 'hub', { state: 'done' })
    const link = await merges.applyLink(runId)
    const [redeemed] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.id, ticketId))
    expect(redeemed?.state).toBe('redeemed')
    expect(redeemed?.redeemedProfileId).toBe(target)
    expect(redeemed?.redemptionMode).toBe('link_existing')
    const [badge] = await conn.db
      .select()
      .from(institutionBadges)
      .where(eq(institutionBadges.registrationId, student.registrationId))
    expect(badge?.profileId).toBe(target)

    await merges.startReverting(runId, 'step_failed')
    await merges.revertLink(runId, link as never)
    const [reopened] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.id, ticketId))
    expect(reopened?.state).toBe('pending')
    expect(reopened?.redeemedProfileId).toBeNull()
    const [badgeBack] = await conn.db
      .select()
      .from(institutionBadges)
      .where(eq(institutionBadges.registrationId, student.registrationId))
    expect(badgeBack?.profileId).toBe(student.provisionalId)
  })

  test('as recusas: nascimento diferente, F provisório, sem vínculo', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(adult), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    const otherBirth = await familyChild('2015-01-01')
    expect(
      await failure(
        merges.startFromProfiles(
          actor(),
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: otherBirth },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeBirthDateMismatchError)
    // Sem a guarda de S, a coorte b não começa.
    const target = await familyChild()
    expect(
      await failure(
        merges.startFromProfiles(
          actor(),
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: target },
          { target: later, source: null },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeNotAllowedError)
    // Outro provisório (sem vínculo de assumido) não serve como F.
    const another = await learnerWithTicket()
    expect(
      await failure(
        merges.startFromProfiles(
          actor(),
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: another.provisionalId },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeNotAllowedError)
  })

  test('os candidatos da página do filho: o assumido aparece para o outro perfil da conta', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(adult), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    const target = await familyChild()
    const fromTarget = await merges.candidates(target, {
      organizes: async (ids) => new Set(ids),
      hasWork: async () => true,
    })
    expect(fromTarget.map((entry) => [entry.origin, entry.source.profileId])).toEqual([
      ['taken_provisional', student.provisionalId],
    ])
    const fromSource = await merges.candidates(student.provisionalId, {
      organizes: async (ids) => new Set(ids),
      hasWork: async () => true,
    })
    expect(fromSource.map((entry) => entry.target.profileId)).toEqual([target])
    // Sem organizar S, nada.
    expect(
      await merges.candidates(target, {
        organizes: async () => new Set([target]),
        hasWork: async () => true,
      }),
    ).toEqual([])
  })
})
