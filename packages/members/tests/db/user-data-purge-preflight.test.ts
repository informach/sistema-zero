/**
 * Virada, lote V3b ("exclusão sem trava"), no Postgres real com todas as migrations: a conferência
 * prévia da purga recusa o mesmo que a purga recusaria, pelas mesmas funções, sem gravar nada e sem
 * esperar as travas da purga.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PreflightUserDataPurgeService } from '../../src/application/admin/purge-user-data/preflight-user-data-purge.service'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { ConversationSourceUnavailableError } from '../../src/domain/conversations/conversation-source-control'
import { CanonicalAccountRemovalRequiredError } from '../../src/domain/learning/learner-profile.errors'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const COUNTED = [
  'creations',
  'canonical_learner_profiles',
  'account_deletion_fences',
  'learner_profile_erasure_fences',
  'legacy_creation_erasure_intents',
  'creation_subject_erasures',
  'creation_cleanup_jobs',
] as const

async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'conferência prévia da purga (lote V3b), PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 20000)

    const q = () => database.connection.sql
    const repository = () => new DrizzleUserDataPurgeRepository(database.connection.db)
    const preflight = (userId: string, profileIds: string[] = []) =>
      new PreflightUserDataPurgeService(repository()).execute({ userId, profileIds })
    const purge = (userId: string, profileIds: string[] = []) =>
      new PurgeUserDataService(repository()).execute({ userId, profileIds })
    async function v1(user: string, account: string) {
      const at = new Date().toISOString()
      await q()`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes)
      values (${randomUUID()},'kids',${user},${account},'studio',${randomUUID()},'Obra','pro',${at},${at},${at},1,${`creations/${user}/studio/x/1.json.gz`},1,20)`
    }
    async function counts() {
      const result: Record<string, number> = {}
      for (const table of COUNTED) {
        const [row] = await q().unsafe(`select count(*)::int as n from members.${table}`)
        result[table] = Number(row?.n ?? 0)
      }
      return result
    }

    test('família legada sem linha canônica: pode seguir, nada muda, e a purga segue', async () => {
      const account = randomUUID(),
        kid = randomUUID()
      await v1(kid, account)
      const before = await counts()
      expect(await failure(preflight(account))).toBeNull()
      expect(await counts()).toEqual(before)
      expect(await failure(purge(account, [kid]))).toBeNull()
    })

    test('criança com linha canônica: recusa ACCOUNT_REMOVAL_REQUIRED só pela conta, sem gravar; a purga recusa igual', async () => {
      const account = randomUUID(),
        kid = randomUUID(),
        sibling = randomUUID()
      await v1(kid, account)
      await v1(sibling, account)
      await q()`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,created_at)
      values (${kid},${account},now())`
      const before = await counts()
      // Sem os perfis do Auth: a régua da purga acha a criança pelo criador da linha canônica.
      expect(await failure(preflight(account))).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
      expect(await failure(preflight(account, [sibling]))).toBeInstanceOf(
        CanonicalAccountRemovalRequiredError,
      )
      expect(await counts()).toEqual(before)
      expect(await failure(purge(account, [kid, sibling]))).toBeInstanceOf(
        CanonicalAccountRemovalRequiredError,
      )
      expect(await counts()).toEqual(before)
    })

    test('não espera as travas da purga: responde com a conta travada por outra transação', async () => {
      const account = randomUUID()
      await v1(randomUUID(), account)
      let release = () => {}
      let locked = () => {}
      const holding = new Promise<void>((resolve) => {
        release = resolve
      })
      const ready = new Promise<void>((resolve) => {
        locked = resolve
      })
      const holder = q().begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${account}`},0))`
        await tx`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${account}`},0))`
        locked()
        await holding
      })
      await ready
      const started = performance.now()
      const outcome = await failure(preflight(account))
      const elapsed = performance.now() - started
      release()
      await holder
      expect(outcome).toBeNull()
      expect(elapsed).toBeLessThan(2000)
    })

    test('donos demais para a intenção das criações: a mesma recusa na conferência e na purga', async () => {
      const account = randomUUID()
      for (let index = 0; index < 64; index++) await v1(randomUUID(), account)
      const before = await counts()
      const early = await failure(preflight(account))
      expect(early).toBeInstanceOf(Error)
      expect((early as Error).message).toBe('Perfis demais na purga das criações.')
      expect(await counts()).toEqual(before)
      const late = await failure(purge(account))
      expect((late as Error)?.message).toBe('Perfis demais na purga das criações.')
      expect(await counts()).toEqual(before)
    })

    test('fonte de recados sem a linha de controle (simulado; fica por último): as duas recusam com 503', async () => {
      const account = randomUUID()
      await v1(randomUUID(), account)
      await q()`delete from members.conversation_source_controls`
      const before = await counts()
      expect(await failure(preflight(account))).toBeInstanceOf(ConversationSourceUnavailableError)
      expect(await failure(purge(account))).toBeInstanceOf(ConversationSourceUnavailableError)
      expect(await counts()).toEqual(before)
    })
  },
)
