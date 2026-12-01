import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type FamilyLearnerMaterializationCommand,
  FamilyLearnerMaterializationReceiptSchema,
} from '@sistemazero/core/profile-admission'
import { eq, sql } from 'drizzle-orm'
import postgres from 'postgres'
import { KidsProfileAdmissionService } from '../../src/application/kids-journey/kids-profile-admission.service'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../src/domain/kids-journey/learner-profile.errors'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import type { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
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
import { openKidsJourneyTestDatabase } from './kids-journey-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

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
function command(sharedId = false): FamilyLearnerMaterializationCommand {
  const creatorAccountSnapshotId = randomUUID()
  return {
    operationId: randomUUID(),
    creatorAccountSnapshotId,
    learner: {
      profileId: sharedId ? creatorAccountSnapshotId : randomUUID(),
      admission: 'pending',
      custody: { kind: 'family_account', familyId: randomUUID() },
    },
  }
}

describe.skipIf(!target)(
  'materialização da identidade infantil canônica no PostgreSQL real',
  () => {
    let repository: DrizzleKidsJourneyRepository, service: KidsProfileAdmissionService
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
      repository = await publishKidsSeedForTest(connection.db)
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
      expect(await service.initializeLearner(input)).toMatchObject({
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
        first = await service.initializeLearner(input)
      const [before] = await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId))
      if (!before) throw new Error('Identidade materializada ausente.')
      expect(await service.initializeLearner(input)).toEqual(first)
      expect(
        await service.initializeLearner({ ...input, operationId: randomUUID() }),
      ).toMatchObject({ profileId: input.learner.profileId, status: 'materialized' })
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
      await service.initializeLearner(input)
      expect(
        await rejected(() =>
          service.initializeLearner({ ...input, creatorAccountSnapshotId: randomUUID() }),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      if (input.learner.custody.kind !== 'family_account') throw new Error('Fixture inválida.')
      expect(
        await rejected(() =>
          service.initializeLearner({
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
      await service.initializeLearner(input)
      const changed =
        kind === 'profile'
          ? { ...input, learner: { ...input.learner, profileId: randomUUID() } }
          : {
              ...input,
              learner: {
                ...input.learner,
                custody: { kind: 'family_account', familyId: randomUUID() },
              },
            }
      expect(await rejected(() => service.initializeLearner(changed))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(await service.initializeLearner(input)).toMatchObject({
        operationId: input.operationId,
        profileId: input.learner.profileId,
        status: 'materialized',
      })
    })

    test('seed indisponível conserva comando e retomada completa só o primeiro checkpoint', async () => {
      const input = command()
      await current().db.update(kidsJourneyPolicy).set({ phase: 'initializing', version: 0 })
      try {
        expect(await service.initializeLearner(input)).toBeNull()
        expect(
          await rejected(() =>
            service.initializeLearner({
              ...input,
              learner: { ...input.learner, profileId: randomUUID() },
            }),
          ),
        ).toBeInstanceOf(LearnerProfileConflictError)
        const [pending] = await current()
          .db.select()
          .from(learnerMaterializationOperations)
          .where(eq(learnerMaterializationOperations.id, input.operationId))
        expect(pending).toMatchObject({ firstPolicyVersion: null, completedAt: null })
      } finally {
        await current().db.update(kidsJourneyPolicy).set({ phase: 'published', version: 1 })
      }
      expect(await service.initializeLearner(input)).toMatchObject({ status: 'materialized' })
      const [completed] = await current()
        .db.select()
        .from(learnerMaterializationOperations)
        .where(eq(learnerMaterializationOperations.id, input.operationId))
      if (!completed) throw new Error('Checkpoint materializado ausente.')
      expect(completed.firstPolicyVersion).toBe(1)
      expect(completed.completedAt instanceof Date).toBe(true)
      await service.initializeLearner(input)
      expect(
        await current()
          .db.select()
          .from(learnerMaterializationOperations)
          .where(eq(learnerMaterializationOperations.id, input.operationId)),
      ).toEqual([completed])
    })

    test('banco recusa checkpoint concluído sem versão pedagógica', async () => {
      const input = command()
      await service.initializeLearner(input)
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
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('kids-journey-policy',0))`,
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
      const materialized = Promise.allSettled([service.initializeLearner(input)])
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
      await service.initializeLearner(input)
      const [before] = await current()
        .db.select()
        .from(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, input.learner.profileId))
      if (!before) throw new Error('Projeção pedagógica ausente.')
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: new Date() })
        .where(eq(canonicalLearnerProfiles.profileId, input.learner.profileId))
      expect(await rejected(() => service.initializeLearner(input))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(
        await current()
          .db.select()
          .from(kidsJourneyEarned)
          .where(eq(kidsJourneyEarned.userId, input.learner.profileId)),
      ).toEqual([before])
    })

    test('inicializador legado não reassume uma identidade canônica pelo snapshot financeiro', async () => {
      const input = command()
      await service.initializeLearner(input)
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
      await service.initializeLearner(input)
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
        new Request('http://members.test/members/internal/kids-journey/materializations', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': 'canonical-synthetic-token',
            ...headers,
          },
          body: JSON.stringify(body),
        })
      const input = command()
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
      const receipt = FamilyLearnerMaterializationReceiptSchema.parse(await response.json())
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
