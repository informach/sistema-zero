import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  canonicalRankingCohortFacts,
  type RankingCohortFactsRequest,
  RankingCohortFactsRequestSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { sha256Hex } from '@sistemazero/core/security'
import {
  type SubjectFinancialFactsTarget,
  subjectFinancialFactsKey,
} from '@sistemazero/core/subject-financial-facts'
import { eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleRankingCohortFactsRepository } from '../../src/infrastructure/persistence/drizzle/ranking-cohort-facts.repository'
import {
  familyAccounts,
  institutionLearnerProfiles,
  profiles,
  schema,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { readCohortSources } from '../../src/infrastructure/persistence/drizzle/subject-financial-facts.reader'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL familiar obrigatória.')
const birth = '2026-01-01T00:00:00.123456Z'
describe.skipIf(!configured)(
  'batch factual da coorte — PostgreSQL real, sem engine de ranking',
  () => {
    const name = `ranking_facts_auth_${randomUUID().replaceAll('-', '')}`
    let connection: DbConnection | undefined,
      admin: ReturnType<typeof postgres> | undefined,
      created = false
    const current = () => {
      if (!connection) throw new Error('Banco próprio não aberto.')
      return connection
    }
    beforeAll(async () => {
      if (!configured) throw new Error('URL ausente.')
      const url = new URL(configured)
      if (
        !['postgres:', 'postgresql:'].includes(url.protocol) ||
        !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
        !url.port ||
        !/^ranking_facts_auth_[0-9a-f]{32}$/.test(name)
      )
        throw new Error('Exige banco GUID local próprio.')
      url.pathname = '/postgres'
      admin = postgres(url.toString(), { max: 1, onnotice() {} })
      await admin.unsafe(`create database "${name}"`)
      created = true
      url.pathname = `/${name}`
      connection = createDbConnection(url.toString(), { max: 4 })
      await migrate(connection.db, {
        migrationsFolder: path.join(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsSchema: 'drizzle',
        migrationsTable: 'auth_migrations',
      })
    }, 60_000)
    afterAll(async () => {
      const failures: unknown[] = []
      try {
        await connection?.close()
      } catch (error) {
        failures.push(error)
      }
      try {
        if (created && admin) await admin.unsafe(`drop database "${name}"`)
      } catch (error) {
        failures.push(error)
      }
      try {
        await admin?.end({ timeout: 2 })
      } catch (error) {
        failures.push(error)
      }
      if (failures.length) throw new AggregateError(failures, 'Falha na limpeza do banco próprio.')
    })
    const repository = (clock = () => new Date()) =>
      new DrizzleRankingCohortFactsRepository(current().db, clock)
    const request = (
      targets: SubjectFinancialFactsTarget[],
      at = Date.now(),
      ttl = 2000,
    ): RankingCohortFactsRequest =>
      RankingCohortFactsRequestSchema.parse({
        purpose: 'ranking_cohort_facts_v1',
        operationId: randomUUID(),
        targets: [...targets].sort((a, b) =>
          subjectFinancialFactsKey(a).localeCompare(subjectFinancialFactsKey(b)),
        ),
        window: {
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + ttl).toISOString(),
        },
      })
    const failure = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
    const adult = (accountId: string): SubjectFinancialFactsTarget => ({
      identity: { kind: 'adult_account', accountId },
      generationCreatedAt: birth,
    })
    async function account() {
      const id = randomUUID(),
        at = new Date()
      await current()
        .db.insert(users)
        .values({
          id,
          email: `${id}@example.invalid`,
          passwordHash: 'fixture-sem-credencial',
          firstName: 'Pessoa',
          lastName: 'Sintética',
          status: 'active',
          createdAt: at,
          updatedAt: at,
        })
      await current().db.execute(
        sql`update ${users} set created_at=${birth}::timestamptz where id=${id}::uuid`,
      )
      return id
    }
    async function child(shared = false) {
      const creator = await account(),
        guardian = await account(),
        payer = await account(),
        profileId = shared ? creator : randomUUID(),
        familyId = randomUUID()
      await current().db.insert(familyAccounts).values({
        id: familyId,
        state: 'active',
        principalUserId: guardian,
        legacyOwnerUserId: payer,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      await current().db.insert(profiles).values({
        id: profileId,
        accountUserId: creator,
        name: 'CANARIO PRIVADO',
        familyId,
        custodyKind: 'family_account',
        status: 'active',
        admissionState: 'ready',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      await current().db.execute(
        sql`update ${profiles} set created_at=${birth}::timestamptz where id=${profileId}::uuid`,
      )
      const target: SubjectFinancialFactsTarget = {
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        generationCreatedAt: birth,
      }
      return { creator, guardian, payer, profileId, familyId, target }
    }
    async function witnessRelationWait() {
      const end = Date.now() + 1000
      while (Date.now() < end) {
        const rows = await current().db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and wait_event='relation' and query like '%with wanted as%'`,
        )
        if (rows.length) return true
        await Bun.sleep(5)
      }
      return false
    }
    test('origem institucional publica alocação factual sem herdar C do responsável', async () => {
      const f = await child(),
        institutionId = randomUUID(),
        registrationId = randomUUID(),
        at = new Date()
      await current()
        .db.insert(institutionLearnerProfiles)
        .values({
          institutionId,
          registrationId,
          profileId: f.profileId,
          provisionalProfileId: f.profileId,
          requestHash: 'a'.repeat(64),
          createdAt: at,
          updatedAt: at,
        })
      const target: SubjectFinancialFactsTarget = {
        identity: {
          kind: 'learner_profile',
          profileId: f.profileId,
          creatorAccountSnapshotId: null,
          provenance: { kind: 'institution', institutionId, registrationId },
        },
        generationCreatedAt: birth,
      }
      const answer = await repository().read(request([target]))
      expect(answer.records[0]?.result).toMatchObject({
        state: 'observed',
        financialOrigin: {
          state: 'known',
          kind: 'profile_allocation',
          accountId: null,
          familyId: f.familyId,
        },
      })
      expect(JSON.stringify(answer)).not.toContain(f.payer)
      expect(JSON.stringify(answer)).not.toContain(f.creator)
    })
    test('A/P/B/C distintos, A/C removidos, Cnull e terminal permanecem fatos sem contatos ou licença', async () => {
      const f = await child()
      await current()
        .db.delete(users)
        .where(inArray(users.id, [f.creator, f.payer]))
      const input = request([f.target]),
        answer = await repository().read(input)
      expect(answer.records).toMatchObject([
        {
          target: f.target,
          result: {
            state: 'observed',
            lifecycle: {
              profile: { creatorAccountSnapshotId: f.creator, registrationKind: 'custody' },
            },
            financialOrigin: {
              state: 'known',
              kind: 'family_legacy',
              accountId: f.payer,
              familyId: f.familyId,
            },
          },
        },
      ])
      expect(answer.request).toEqual(input)
      expect(answer.snapshotHash).toBe(sha256Hex(canonicalRankingCohortFacts(answer)))
      expect(JSON.stringify(answer)).not.toMatch(/CANARIO|email|sessionId|license|grantId|role/)
      await current()
        .db.update(familyAccounts)
        .set({ legacyOwnerUserId: null, principalUserId: null, state: 'closed' })
        .where(eq(familyAccounts.id, f.familyId))
      await current()
        .db.update(profiles)
        .set({ status: 'archived' })
        .where(eq(profiles.id, f.profileId))
      expect((await repository().read(request([f.target]))).records).toMatchObject([
        {
          result: {
            state: 'observed',
            lifecycle: { profile: { status: 'archived' } },
            financialOrigin: { state: 'known', accountId: null, familyState: 'closed' },
          },
        },
      ])
    })
    test('mesma UUID mantém adulto e criança separados; origem e UTC6 divergentes não são readotados', async () => {
      const f = await child(true),
        target = adult(f.creator)
      const answer = await repository().read(request([f.target, target]))
      expect(answer.records).toMatchObject([
        { result: { financialOrigin: { kind: 'adult_self' } } },
        { result: { financialOrigin: { kind: 'family_legacy', accountId: f.payer } } },
      ])
      await current().db.delete(users).where(eq(users.id, f.creator))
      expect((await repository().read(request([target, f.target]))).records).toMatchObject([
        { result: { state: 'not_current', reason: 'absent' } },
        { result: { state: 'observed' } },
      ])
      const changedOrigin: SubjectFinancialFactsTarget = {
        ...f.target,
        identity: {
          kind: 'learner_profile',
          profileId: f.profileId,
          creatorAccountSnapshotId: f.guardian,
        },
      }
      expect((await repository().read(request([changedOrigin]))).records).toMatchObject([
        { result: { state: 'not_current', reason: 'origin_changed' } },
      ])
      expect(
        (
          await repository().read(
            request([{ ...f.target, generationCreatedAt: '2026-01-01T00:00:00.123457Z' }]),
          )
        ).records,
      ).toMatchObject([{ result: { state: 'not_current', reason: 'generation_changed' } }])
    })
    test('custódia sem fonte financeira é unqualified, nunca known/null; batch continua completo', async () => {
      const f = await child()
      await current()
        .db.update(profiles)
        .set({ familyId: null, custodyKind: 'recovery_pending', recoveryCaseId: randomUUID() })
        .where(eq(profiles.id, f.profileId))
      const answer = await repository().read(request([adult(randomUUID()), f.target]))
      expect(answer.records.length).toBe(2)
      expect(answer.records).toMatchObject([
        { result: { state: 'not_current', reason: 'absent' } },
        {
          result: {
            state: 'observed',
            financialOrigin: { state: 'unqualified', reason: 'financial_source_unproven' },
          },
        },
      ])
      expect(answer.records[1]?.result).not.toHaveProperty('financialOrigin.accountId')
    })
    test('limite50 é batch completo, incluindo adulto terminal e ausente, não inventário parcial', async () => {
      const id = await account()
      await current().db.update(users).set({ status: 'suspended' }).where(eq(users.id, id))
      const targets = [adult(id), ...Array.from({ length: 49 }, () => adult(randomUUID()))],
        answer = await repository().read(request(targets))
      expect(answer.records.length).toBe(50)
      expect(
        answer.records.find((r) => subjectFinancialFactsKey(r.target) === `adult_account:${id}`)
          ?.result,
      ).toMatchObject({
        state: 'observed',
        lifecycle: { account: { active: false } },
        financialOrigin: { state: 'known', kind: 'adult_self' },
      })
      expect(answer.records.filter((r) => r.result.state === 'not_current').length).toBe(49)
    })
    test('lê os perfis em três consultas e mantém a origem de cada um na ordem do pedido', async () => {
      const families = await Promise.all(Array.from({ length: 7 }, () => child()))
      const input = request(families.map((f) => f.target))
      let reads = 0
      await current().db.transaction(async (tx) => {
        await readCohortSources(tx, input.targets, async () => {
          reads++
        })
      })
      expect(reads).toBe(3)
      const response = await repository().read(input)
      expect(response.records.map((row) => row.target)).toEqual([...input.targets])
      for (const f of families) {
        const record = response.records.find(
          ({ target }) =>
            target.identity.kind === 'learner_profile' && target.identity.profileId === f.profileId,
        )
        expect(record?.result).toMatchObject({
          state: 'observed',
          financialOrigin: { kind: 'family_legacy', accountId: f.payer, familyId: f.familyId },
        })
      }
    })
    test('todos os alvos compartilham RR, mesmo quando família muda durante espera testemunhada', async () => {
      const f = await child(),
        id = await account(),
        newPayer = await account(),
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
      await locked.promise
      const pending = repository().read(request([adult(id), f.target]))
      try {
        expect(await witnessRelationWait()).toBe(true)
        await current()
          .db.update(familyAccounts)
          .set({ legacyOwnerUserId: newPayer })
          .where(eq(familyAccounts.id, f.familyId))
        release.resolve()
        const answer = await pending
        expect(answer.records[1]?.result).toMatchObject({
          financialOrigin: { state: 'known', accountId: f.payer },
        })
      } finally {
        release.resolve()
        await holder
        await pending.catch(() => {})
      }
      expect((await repository().read(request([f.target]))).records[0]?.result).toMatchObject({
        financialOrigin: { accountId: newPayer },
      })
    })
    test('janela física inclui espera antes do SQL mesmo com relógio civil parado', async () => {
      const target = adult(await account()),
        at = Date.now()
      let paused = false
      const observed = drizzle(current().sql, {
        schema,
        casing: 'snake_case',
        logger: {
          logQuery(query) {
            if (!paused && query.includes('set_config')) {
              paused = true
              // Pausa local antes do envio: statement_timeout ainda não mede este intervalo.
              Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2100)
            }
          },
        },
      })
      const error = await failure(
        new DrizzleRankingCohortFactsRepository(observed, () => new Date(at)).read(
          request([target], at),
        ),
      )
      expect(paused).toBe(true)
      expect(error).toMatchObject({ code: 'RANKING_COHORT_FACTS_UNAVAILABLE' })
      expect(error).not.toHaveProperty('records')
    })
    test('janela acumulada não renova por alvo; futuro, regressão e NaN falham fechados', async () => {
      const f = await child(),
        g = await child(),
        at = Date.now()
      let calls = 0
      const answer = await failure(
        repository(() => new Date(at + (calls++ >= 5 ? 2000 : 0))).read(
          request([f.target, g.target], at),
        ),
      )
      expect(answer).toMatchObject({ code: 'RANKING_COHORT_FACTS_UNAVAILABLE' })
      for (const clock of [
        () => new Date(Number.NaN),
        () => new Date(at - 1),
        () => new Date(at + 2000),
      ])
        expect(await failure(repository(clock).read(request([f.target], at)))).toMatchObject({
          code: 'RANKING_COHORT_FACTS_UNAVAILABLE',
        })
      let reads = 0
      expect(
        await failure(
          repository(() => new Date(at + (++reads > 3 ? -1 : 0))).read(request([f.target], at)),
        ),
      ).toMatchObject({ code: 'RANKING_COHORT_FACTS_UNAVAILABLE' })
    })
    test('lock em alvo posterior encerra batch na janela original sem dados parciais ou SQL privado', async () => {
      const f = await child(),
        id = await account(),
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
      await locked.promise
      const pending = failure(repository().read(request([adult(id), f.target])))
      try {
        expect(await witnessRelationWait()).toBe(true)
        const error = await pending
        expect(error).toMatchObject({ code: 'RANKING_COHORT_FACTS_UNAVAILABLE' })
        expect(error).not.toHaveProperty('cause')
        expect(error).not.toHaveProperty('records')
        expect(JSON.stringify(error)).not.toMatch(/query|params|select|CANARIO/)
      } finally {
        release.resolve()
        await holder
        await pending
      }
      expect((await repository().read(request([f.target]))).records.length).toBe(1)
    }, 10_000)
  },
)
