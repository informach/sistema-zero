import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  LearnerMaterializationV2ReceiptSchema,
  type LearnerMaterializationV2Source,
} from '@sistemazero/core/profile-admission/materialization-v2'
import { eq, sql } from 'drizzle-orm'
import postgres from 'postgres'
import { KidsProfileAdmissionService } from '../../src/application/kids-journey/kids-profile-admission.service'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../src/domain/learning/learner-profile.errors'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import {
  accessGrants,
  accountDeletionFences,
  canonicalLearnerProfiles,
  creationCleanupJobs,
  kidsJourneyEarned,
  kidsJourneyPolicy,
  learnerMaterializationOperations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
import { openKidsJourneyTestDatabase } from './kids-journey-database'

const target = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !target)
  throw new Error('URL SQL familiar obrigatória.')
if (target) {
  const value = new URL(target)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(value.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(value.pathname)
  )
    throw new Error('Exige PostgreSQL local descartável identificado.')
}
const databaseName = `kids_journey_canonical_${randomUUID().replaceAll('-', '')}`
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  created = false
function current() {
  if (!connection) throw new Error('Banco não preparado.')
  return connection
}
async function rejected(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (cause) {
    return cause
  }
  throw new Error('Deveria falhar.')
}
function command(sharedId = false) {
  const creatorAccountSnapshotId = randomUUID()
  return learnerMaterializationV2Fixture({
    creatorAccountSnapshotId,
    learner: {
      profileId: sharedId ? creatorAccountSnapshotId : randomUUID(),
      admission: 'pending',
      custody: { kind: 'family_account', familyId: randomUUID() },
    },
  })
}

describe.skipIf(!target)(
  'materialização da identidade infantil canônica no PostgreSQL real',
  () => {
    let repository: DrizzleKidsJourneyRepository, service: KidsProfileAdmissionService
    const materialize = (input: LearnerMaterializationV2Source) =>
      service.initializeLearnerV2(learnerMaterializationV2Fixture(input))
    beforeAll(async () => {
      if (!target) throw new Error('URL ausente.')
      const url = new URL(target)
      url.pathname = '/postgres'
      admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
      if (!/^kids_journey_canonical_[0-9a-f]{32}$/.test(databaseName))
        throw new Error('Nome inválido.')
      await admin.unsafe(`create database "${databaseName}"`)
      created = true
      url.pathname = `/${databaseName}`
      connection = await openKidsJourneyTestDatabase(url.toString())
      repository = new DrizzleKidsJourneyRepository(connection.db)
      service = new KidsProfileAdmissionService(repository)
    }, 60_000)
    afterAll(async () => {
      await connection?.close()
      if (admin)
        try {
          if (created) await admin.unsafe(`drop database "${databaseName}"`)
        } finally {
          await admin.end({ timeout: 2 })
        }
    })

    test('a admissão pela conta confirma a geração, inclusive em repetição concorrente', async () => {
      const owner = { userId: randomUUID(), accountId: randomUUID() }
      const authCreatedAtUTC6 = '2026-11-02T10:00:00.123456Z'
      const admit = () => service.initialize({ ...owner, authCreatedAtUTC6 })
      const receipts = await Promise.all([admit(), admit()])
      for (const receipt of receipts)
        expect(receipt).toEqual({ ...owner, policyVersion: 1, authCreatedAtUTC6 })
      await expect(
        service.initialize({ ...owner, authCreatedAtUTC6: '2026-11-02T10:00:00.123457Z' }),
      ).rejects.toThrow(LearnerProfileConflictError)
      expect(await admit()).toEqual(receipts[0])
    })

    test('a admissão pela conta não assume histórico antigo sem origem', async () => {
      const owner = { userId: randomUUID(), accountId: randomUUID() }
      expect(await service.initialize(owner)).not.toBeNull()
      await expect(
        service.initialize({ ...owner, authCreatedAtUTC6: '2026-11-02T10:00:00.123456Z' }),
      ).rejects.toThrow(LearnerProfileConflictError)
    })

    test.each([
      false,
      true,
    ])('login do criador excluído não impede materializar criança preservada (UUID compartilhado=%s)', async (shared) => {
      const input = command(shared)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: input.creatorAccountSnapshotId, createdAt: new Date() })
      expect(
        await repository.initializeProfile({
          userId: input.learner.profileId,
          accountId: input.creatorAccountSnapshotId,
        }),
      ).toBeNull()
      expect(await materialize(input)).toMatchObject({
        profileId: input.learner.profileId,
        creatorAccountSnapshotId: input.creatorAccountSnapshotId,
        operationId: input.operationId,
        policyVersion: 1,
        status: 'materialized',
      })
      expect(
        (
          await current()
            .db.select()
            .from(kidsJourneyEarned)
            .where(eq(kidsJourneyEarned.userId, input.learner.profileId))
        )[0],
      ).toMatchObject({
        accountId: input.creatorAccountSnapshotId,
        policyVersion: 1,
        level: 'noob',
      })
      expect(
        await current()
          .db.select()
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, input.creatorAccountSnapshotId)),
      ).toHaveLength(1)
      expect(await current().db.select().from(accessGrants)).toHaveLength(0)
    })

    test('retry mantém a mesma identidade e snapshot sem duplicar registro nem conceder produto', async () => {
      const input = command(),
        first = await materialize(input)
      const [before] = await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId))
      if (!before) throw new Error('Identidade materializada ausente.')
      expect(await materialize(input)).toEqual(first)
      expect(await materialize({ ...input, operationId: randomUUID() })).toMatchObject({
        profileId: input.learner.profileId,
        status: 'materialized',
      })
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId)),
      ).toEqual([before])
      expect(
        await current()
          .db.select()
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, input.learner.profileId)),
      ).toHaveLength(1)
      expect(await current().db.select().from(accessGrants)).toHaveLength(0)
    })

    test('snapshot do criador não pode ser trocado por outro adulto ou pela família', async () => {
      const input = command()
      await materialize(input)
      expect(
        await rejected(() => materialize({ ...input, creatorAccountSnapshotId: randomUUID() })),
      ).toBeInstanceOf(LearnerProfileConflictError)
      if (input.learner.custody.kind !== 'family_account') throw new Error('Fixture inválida.')
      expect(
        await rejected(() =>
          materialize({
            ...input,
            creatorAccountSnapshotId:
              input.learner.custody.kind === 'family_account'
                ? input.learner.custody.familyId
                : randomUUID(),
          }),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      expect(
        (
          await current()
            .db.select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId))
        )[0]?.creatorAccountSnapshotId,
      ).toBe(input.creatorAccountSnapshotId)
    })

    test.each([
      'profile',
      'family',
    ] as const)('operação de materialização não aceita outro corpo após confirmar (%s)', async (kind) => {
      const input = command()
      await materialize(input)
      const changed: LearnerMaterializationV2Source =
        kind === 'profile'
          ? { ...input, learner: { ...input.learner, profileId: randomUUID() } }
          : {
              ...input,
              learner: {
                ...input.learner,
                custody: { kind: 'family_account', familyId: randomUUID() },
              },
            }
      expect(await rejected(() => materialize(changed))).toBeInstanceOf(LearnerProfileConflictError)
      expect(await materialize(input)).toMatchObject({
        operationId: input.operationId,
        profileId: input.learner.profileId,
        status: 'materialized',
      })
    })

    test('sem a política Kids, o primeiro pedido completa o checkpoint e a repetição o devolve', async () => {
      const input = command()
      // Lote FC2: este banco nunca teve a política da Jornada Kids e a admissão não espera por ela.
      const [policy] = await current().db.select().from(kidsJourneyPolicy)
      expect(policy).toBeUndefined()
      expect(await materialize(input)).toMatchObject({ status: 'materialized' })
      const [completed] = await current()
        .db.select()
        .from(learnerMaterializationOperations)
        .where(eq(learnerMaterializationOperations.id, input.operationId))
      if (!completed) throw new Error('Checkpoint materializado ausente.')
      expect(completed.firstPolicyVersion).toBe(1)
      expect(completed.completedAt instanceof Date).toBe(true)
      expect(
        await rejected(() =>
          materialize({
            ...input,
            learner: { ...input.learner, profileId: randomUUID() },
          }),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      await materialize(input)
      expect(
        await current()
          .db.select()
          .from(learnerMaterializationOperations)
          .where(eq(learnerMaterializationOperations.id, input.operationId)),
      ).toEqual([completed])
    })

    test('checkpoint pendente deixado por um Members antigo é retomado e completado', async () => {
      const input = command()
      // O Members antigo, sem a política publicada, deixava a operação gravada e pendente (âncora e
      // registro canônico já feitos, sem a linha do registro Kids). Reproduz esse estado.
      await materialize(input)
      await current()
        .db.update(learnerMaterializationOperations)
        .set({ firstPolicyVersion: null, completedAt: null })
        .where(eq(learnerMaterializationOperations.id, input.operationId))
      await current()
        .db.delete(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, input.learner.profileId))
      expect(await materialize(input)).toMatchObject({
        operationId: input.operationId,
        status: 'materialized',
        policyVersion: 1,
      })
      const [resumed] = await current()
        .db.select()
        .from(learnerMaterializationOperations)
        .where(eq(learnerMaterializationOperations.id, input.operationId))
      expect(resumed?.firstPolicyVersion).toBe(1)
      expect(resumed?.completedAt instanceof Date).toBe(true)
      expect(
        await current()
          .db.select({ accountId: kidsJourneyEarned.accountId })
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, input.learner.profileId)),
      ).toEqual([{ accountId: input.creatorAccountSnapshotId }])
    })

    test('banco recusa checkpoint concluído sem versão pedagógica', async () => {
      const input = command()
      await materialize(input)
      expect(
        await rejected(() =>
          current()
            .db.update(learnerMaterializationOperations)
            .set({ firstPolicyVersion: null })
            .where(eq(learnerMaterializationOperations.id, input.operationId)),
        ),
      ).toBeDefined()
    })

    test('purga de outro login espera a materialização antes de conferir o alvo canônico', async () => {
      const input = command(),
        unrelatedAccount = randomUUID(),
        cleanupId = randomUUID()
      const ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      // Pausa a materialização no registro Kids (a trava da gamificação do perfil, lote FC2),
      // depois das travas do sujeito que a purga precisa esperar.
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${input.learner.profileId}`},0))`,
        )
        ready.resolve()
        await release.promise
      })
      async function waitForAdvisoryWaiters(count: number) {
        let waiting = 0
        const end = Date.now() + 1000
        do {
          const [row] = await current()
            .sql`select count(*)::int as waiting from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and wait_event='advisory'`
          waiting = Number(row?.waiting ?? 0)
          if (waiting >= count) break
          await Bun.sleep(5)
        } while (Date.now() < end)
        expect(waiting).toBe(count)
      }
      await ready.promise
      const materialized = Promise.allSettled([materialize(input)])
      let purged: Promise<PromiseSettledResult<void>[]> | null = null
      try {
        await waitForAdvisoryWaiters(1)
        purged = Promise.allSettled([
          new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
            userIds: [input.learner.profileId],
            accountId: unrelatedAccount,
            cleanup: {
              id: cleanupId,
              prefixes: ['synthetic/'],
              createdAt: new Date(),
              notBefore: new Date(),
            },
          }),
        ])
        await waitForAdvisoryWaiters(2)
      } finally {
        release.resolve()
        await holder
        await materialized
        if (purged) await purged
      }
      expect((await materialized)[0]?.status).toBe('fulfilled')
      if (!purged) throw new Error('Purga não iniciou.')
      const [result] = await purged
      expect(result?.status).toBe('rejected')
      if (result?.status === 'rejected')
        expect(result.reason).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
      expect(
        await current()
          .db.select()
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, input.learner.profileId)),
      ).toHaveLength(1)
      expect(
        await current()
          .db.select()
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, unrelatedAccount)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(creationCleanupJobs)
          .where(eq(creationCleanupJobs.id, cleanupId)),
      ).toHaveLength(0)
    })

    test('encerramento infantil terminal impede RPC atrasado de recriar projeção', async () => {
      const input = command()
      await materialize(input)
      const [before] = await current()
        .db.select()
        .from(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, input.learner.profileId))
      if (!before) throw new Error('Projeção pedagógica ausente.')
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: new Date() })
        .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId))
      expect(await rejected(() => materialize(input))).toBeInstanceOf(LearnerProfileConflictError)
      expect(
        await current()
          .db.select()
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, input.learner.profileId)),
      ).toEqual([before])
    })

    test('inicializador legado não reassume uma identidade canônica pelo snapshot financeiro', async () => {
      const input = command()
      await materialize(input)
      expect(
        await repository.initializeProfile({
          userId: input.learner.profileId,
          accountId: input.creatorAccountSnapshotId,
        }),
      ).toBeNull()
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId)),
      ).toHaveLength(1)
    })

    test.each([
      false,
      true,
    ])('purga legada recusa escopo canônico antes de cerca/limpeza (UUID compartilhado=%s)', async (shared) => {
      const input = command(shared)
      await materialize(input)
      const id = randomUUID()
      expect(
        await rejected(() =>
          new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
            userIds: [input.creatorAccountSnapshotId],
            accountId: input.creatorAccountSnapshotId,
            cleanup: { id, prefixes: ['synthetic/'], createdAt: new Date(), notBefore: new Date() },
          }),
        ),
      ).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
      expect(
        await current()
          .db.select()
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, input.creatorAccountSnapshotId)),
      ).toHaveLength(0)
      expect(
        await current().db.select().from(creationCleanupJobs).where(eq(creationCleanupJobs.id, id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, input.learner.profileId)),
      ).toHaveLength(1)
    })

    test('servidor real expõe só RPC privado estrito e responde pela projeção realmente persistida', async () => {
      const { buildApp } = await import('../helpers')
      const app = buildApp({
        kidsProfileAdmission: { service, admissionToken: 'canonical-synthetic-token' },
      }).app
      const request = (body: unknown, headers: Record<string, string> = {}) =>
        new Request('http://members.test/members/internal/kids-journey/materializations/v2', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': 'canonical-synthetic-token',
            'x-consumer-id': 'auth-family-admission',
            ...headers,
          },
          body: JSON.stringify(body),
        })
      const input = learnerMaterializationV2Fixture()
      const deniedHeaders: Record<string, string>[] = [
        { 'x-internal-token': 'wrong' },
        { authorization: 'Bearer rejected' },
        { 'x-auth-user-role': 'admin' },
      ]
      for (const headers of deniedHeaders)
        expect((await app.handle(request(input, headers))).status).toBe(401)
      expect((await app.handle(request({ ...input, approved: true }))).status).toBe(400)
      expect(
        (await app.handle(request({ ...input, learner: { ...input.learner, admission: 'ready' } })))
          .status,
      ).toBe(400)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId)),
      ).toHaveLength(0)
      const response = await app.handle(request(input))
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      const receipt = LearnerMaterializationV2ReceiptSchema.parse(await response.json())
      expect(receipt).toMatchObject({
        operationId: input.operationId,
        profileId: input.learner.profileId,
        creatorAccountSnapshotId: input.creatorAccountSnapshotId,
        status: 'materialized',
      })
      expect(
        await current()
          .db.select()
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, receipt.profileId)),
      ).toHaveLength(1)
    })
  },
)
