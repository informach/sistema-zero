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
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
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

    test('perfil assumido de uma escola (linha canônica sem criador): só a lista de perfis do Auth o mostra, e a conferência recusa como a purga', async () => {
      const account = randomUUID(),
        taken = randomUUID()
      const provenance = {
        kind: 'institution' as const,
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      }
      const origin = institutionalProfileProvenance(
        { kind: 'learner_profile', profileId: taken, creatorAccountSnapshotId: null, provenance },
        '2026-11-01T12:00:00.123456Z',
      )
      await q()`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,origin_institution_id,origin_registration_id,origin_auth_created_at,institution_origin_sha256,created_at)
        values (${taken},null,${origin.originInstitutionId},${origin.originRegistrationId},${origin.originAuthCreatedAt},${origin.institutionOriginSha256},now())`
      await v1(randomUUID(), account)
      const before = await counts()
      // Só pela conta, nada aparece: o perfil não tem a conta como criador nem linha V1.
      expect(await failure(preflight(account))).toBeNull()
      // Com a lista do Auth (como o `prepare` capturaria), a recusa aparece antes de qualquer efeito.
      expect(await failure(preflight(account, [taken]))).toBeInstanceOf(
        CanonicalAccountRemovalRequiredError,
      )
      expect(await counts()).toEqual(before)
      expect(await failure(purge(account, [taken]))).toBeInstanceOf(
        CanonicalAccountRemovalRequiredError,
      )
      expect(await counts()).toEqual(before)
    })

    test('donos demais só com os perfis do Auth: sem a lista passaria, com a lista recusa como a purga', async () => {
      const account = randomUUID()
      for (let index = 0; index < 60; index++) await v1(randomUUID(), account)
      const authOnly = Array.from({ length: 5 }, () => randomUUID())
      expect(await failure(preflight(account))).toBeNull()
      const refused = await failure(preflight(account, authOnly))
      expect((refused as Error)?.message).toBe('Perfis demais na purga das criações.')
      expect(((await failure(purge(account, authOnly))) as Error)?.message).toBe(
        'Perfis demais na purga das criações.',
      )
    })

    // A regra da fonte de recados espelha o gatilho `guard_legacy_conversation_source`: a paridade
    // com a purga de verdade em `frozen`, `canonical` e sem a linha. Simulado neste banco
    // descartável (a chave estrangeira da operação sai); fica por último.
    for (const mode of ['frozen', 'canonical', 'missing'] as const)
      test(`fonte de recados ${mode}: a conferência e a purga recusam com o mesmo 503`, async () => {
        const account = randomUUID()
        await v1(randomUUID(), account)
        await q().unsafe(
          'alter table members.conversation_source_controls drop constraint if exists conversation_source_controls_operation_fk',
        )
        if (mode === 'missing') await q()`delete from members.conversation_source_controls`
        else
          await q()`update members.conversation_source_controls
            set mode=${mode}, version=${mode === 'frozen' ? 1 : 2}, operation_id=${randomUUID()}`
        const before = await counts()
        expect(await failure(preflight(account))).toBeInstanceOf(ConversationSourceUnavailableError)
        expect(await failure(purge(account))).toBeInstanceOf(ConversationSourceUnavailableError)
        expect(await counts()).toEqual(before)
      })
  },
)
