import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import { migrateAuthDatabase } from '../../scripts/migrate'
import {
  ensureLearnerRemovalConsensusIndex,
  ensureProfileMergeHistoryIndex,
  ensureProfileRequestIndexes,
  LEARNER_REMOVAL_CONSENSUS_INDEX,
  PROFILE_MERGE_HISTORY_INDEX,
  PROFILE_REQUEST_INDEXES,
  SUPERSEDED_AUTH_MIGRATIONS,
  SUPERSEDED_FAMILY_GOVERNANCE_MIGRATIONS,
  SUPERSEDED_OPERATIONAL_INDEX_MIGRATIONS,
} from '../../scripts/migration-operations'

const configuredUrl = Bun.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (Bun.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória nesta bateria SQL.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('A prova de migração exige PostgreSQL local descartável identificado.')
}

type Sql = ReturnType<typeof postgres>
const migrationsFolder = fileURLToPath(
  new URL('../../src/infrastructure/persistence/drizzle/migrations', import.meta.url),
)
const currentMigrationCount = readMigrationFiles({ migrationsFolder }).length
const originalFolder = fileURLToPath(
  new URL(
    '../../../../docs/implantacao/fase-1/evidencias/p1-02/auth-0049-0050-original',
    import.meta.url,
  ),
)

async function withDatabase(run: (sql: Sql, url: string) => Promise<void>) {
  if (!configuredUrl) throw new Error('URL ausente.')
  const base = new URL(configuredUrl)
  base.pathname = '/postgres'
  const admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
  const name = `auth_migration_qa_${randomUUID().replaceAll('-', '')}`
  if (!/^auth_migration_qa_[a-f0-9]{32}$/.test(name)) throw new Error('Nome inválido.')
  let created = false
  let sql: Sql | null = null
  try {
    await admin.unsafe(`create database "${name}"`)
    created = true
    base.pathname = `/${name}`
    sql = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    await run(sql, base.toString())
  } finally {
    try {
      if (sql) await sql.end({ timeout: 3 })
      if (created) await admin.unsafe(`drop database "${name}"`)
    } finally {
      await admin.end({ timeout: 3 })
    }
  }
}

async function failure(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}

async function journal(sql: Sql) {
  return sql<{ hash: string; created_at: string }[]>`
    select hash, created_at::text from drizzle.auth_migrations order by created_at, id`
}

async function removeTemporaryFixture(directory: string, namePrefix: string) {
  const target = resolve(directory)
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith(namePrefix))
    throw new Error('Diretório temporário inválido.')
  await rm(target, { recursive: true, force: true })
}

function databaseCode(error: unknown): string | null {
  let item = error
  const visited = new Set<unknown>()
  while (typeof item === 'object' && item !== null && !visited.has(item)) {
    visited.add(item)
    if ('code' in item && typeof item.code === 'string') return item.code
    item = 'cause' in item ? item.cause : null
  }
  return null
}

describe.skipIf(!configuredUrl)('migração operacional Auth no PostgreSQL real', () => {
  test('perder a conexão entre statements encerra o runner sem reconectar nem migrar', async () => {
    await withDatabase(async (sql, url) => {
      const holder = postgres(url, { max: 1, connect_timeout: 3, onnotice: () => {} })
      let pending: Promise<unknown> | null = null
      try {
        await holder`select pg_advisory_lock(hashtextextended('auth-deployment-migrations-v1',0))`
        pending = migrateAuthDatabase(url).then(
          () => ({ accepted: true }),
          (error: unknown) => ({ error }),
        )
        let killed = false
        const deadline = performance.now() + 5_000
        while (!killed && performance.now() < deadline) {
          const [idle] = await sql<{ pid: number }[]>`
            select pid from pg_stat_activity where datname=current_database()
              and application_name='sistema-zero-auth-migrator' and state='idle'
              and query like '%pg_try_advisory_lock%' limit 1`
          if (idle) {
            const [result] = await sql<{ killed: boolean }[]>`
              select pg_terminate_backend(${idle.pid}) as killed`
            killed = result?.killed === true
          } else await setTimeout(5)
        }
        expect(killed).toBe(true)
        // Release lets an incorrectly reconnecting runner proceed, so the negative is observable.
        await holder`select pg_advisory_unlock(hashtextextended('auth-deployment-migrations-v1',0))`
        const outcome = await pending
        expect(typeof outcome === 'object' && outcome !== null && 'error' in outcome).toBe(true)
        const [state] = await sql<{ journal: string | null }[]>`
          select to_regclass('drizzle.auth_migrations')::text as journal`
        expect(state?.journal).toBe(null)
        await migrateAuthDatabase(url)
        expect(await journal(sql)).toHaveLength(currentMigrationCount)
      } finally {
        await holder`select pg_advisory_unlock_all()`
        await holder.end({ timeout: 3 })
        if (pending) await pending
      }
    })
  }, 45_000)

  test('índice vivo de exclusão é válido, único e repetível; definição alheia não é substituída', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const before = await journal(sql)
      const [index] = await sql<{ oid: string; valid: boolean; ready: boolean; unique: boolean }[]>`
        select i.indexrelid::text as oid, i.indisvalid as valid, i.indisready as ready, i.indisunique as "unique"
        from pg_index i join pg_class c on c.oid=i.indexrelid
        join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='auth' and c.relname=${LEARNER_REMOVAL_CONSENSUS_INDEX.name}`
      expect(index).toMatchObject({ valid: true, ready: true, unique: true })
      await ensureLearnerRemovalConsensusIndex(sql)
      expect(await journal(sql)).toEqual(before)
      const [same] = await sql<{ oid: string }[]>`
        select 'auth.learner_removal_operations_consensus_live_uq'::regclass::oid::text as oid`
      expect(same?.oid).toBe(index?.oid)
      await sql`drop index concurrently auth.learner_removal_operations_consensus_live_uq`
      await sql`create index learner_removal_operations_consensus_live_uq
        on auth.learner_removal_operations(profile_id)`
      const [foreign] = await sql<{ oid: string }[]>`
        select 'auth.learner_removal_operations_consensus_live_uq'::regclass::oid::text as oid`
      const rejected = await failure(() => ensureLearnerRemovalConsensusIndex(sql))
      expect(rejected instanceof Error && rejected.message.includes('definição inesperada')).toBe(
        true,
      )
      const [retained] = await sql<{ oid: string }[]>`
        select 'auth.learner_removal_operations_consensus_live_uq'::regclass::oid::text as oid`
      expect(retained).toEqual(foreign)
      expect(await journal(sql)).toEqual(before)
    })
  }, 45_000)

  test('upgrade instala unicidade concorrente antes do DDL e preserva a exclusão histórica', async () => {
    const prefix = await mkdtemp(join(tmpdir(), 'auth-migration-consensus-'))
    try {
      await cp(migrationsFolder, prefix, { recursive: true })
      const source = z
        .object({ entries: z.array(z.object({ idx: z.number() }).passthrough()) })
        .passthrough()
        .parse(JSON.parse(await readFile(join(prefix, 'meta/_journal.json'), 'utf8')))
      await writeFile(
        join(prefix, 'meta/_journal.json'),
        JSON.stringify({
          ...source,
          entries: source.entries.filter((entry) => entry.idx <= 67),
        }),
      )
      await withDatabase(async (sql, url) => {
        await migrate(drizzle(sql), {
          migrationsFolder: prefix,
          migrationsTable: 'auth_migrations',
          migrationsSchema: 'drizzle',
        })
        const profileId = randomUUID(),
          id = randomUUID(),
          requestedBy = randomUUID()
        // Structural historical row in this GUID database only; no operational or parental approval.
        await sql`insert into auth.learner_removal_operations
          (id,profile_id,requested_by,state,requested_at,erase_after,purpose_hash,confirmation_record)
          values (${id},${profileId},${requestedBy},'scheduled',now(),now()+interval '7 days',${'a'.repeat(64)},'{}'::jsonb)`
        const oldRows =
          await sql`select id,profile_id,state,purpose_hash,confirmation_record,receipts
          from auth.learner_removal_operations`
        const holder = postgres(url, { max: 1, connect_timeout: 3, onnotice: () => {} })
        let pending: Promise<void> | undefined
        try {
          await holder`begin`
          await holder`lock table auth.learner_removal_operations in row exclusive mode`
          pending = migrateAuthDatabase(url)
          let waiting = false
          const deadline = performance.now() + 5_000
          while (!waiting && performance.now() < deadline) {
            const [state] = await sql<{ waiting: boolean }[]>`
              select exists(select 1 from pg_stat_activity where datname=current_database()
                and application_name='sistema-zero-auth-migrator' and state='active'
                and query ilike '%create unique index concurrently%learner_removal_operations_consensus_live_uq%'
                and wait_event_type='Lock') as waiting`
            waiting = state?.waiting === true
            if (!waiting) await setTimeout(5)
          }
          expect(waiting).toBe(true)
          // Another writer is compatible while the concurrent build waits for the first writer.
          await sql.begin(async (tx) => {
            await tx`lock table auth.learner_removal_operations in row exclusive mode nowait`
          })
        } finally {
          await holder`rollback`
          await holder.end({ timeout: 3 })
          if (pending) await pending
        }
        expect(
          await sql`select id,profile_id,state,purpose_hash,confirmation_record,receipts
          from auth.learner_removal_operations`,
        ).toEqual(oldRows)
        const [indexes] = await sql<{ legacy: string | null; valid: boolean }[]>`
          select to_regclass('auth.learner_removal_operations_live_uq')::text as legacy,
            (select indisvalid and indisready and indisunique from pg_index
              where indexrelid='auth.learner_removal_operations_consensus_live_uq'::regclass) as valid`
        expect(indexes).toEqual({ legacy: null, valid: true })
        const duplicate = await failure(
          () => sql`insert into auth.learner_removal_operations
          (id,profile_id,requested_by,state,requested_at,erase_after,purpose_hash,confirmation_record)
          values (${randomUUID()},${profileId},${requestedBy},'review',now(),now()+interval '7 days',${'b'.repeat(64)},'{}'::jsonb)`,
        )
        expect(databaseCode(duplicate)).toBe('23505')
      })
    } finally {
      await removeTemporaryFixture(prefix, 'auth-migration-consensus-')
    }
  }, 45_000)

  test('retoma somente a construção concorrente própria interrompida antes de liberar o deploy', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const before = await journal(sql)
      await sql`drop index concurrently auth.learner_removal_operations_consensus_live_uq`
      const holder = postgres(url, { max: 1, connect_timeout: 3, onnotice: () => {} })
      try {
        await holder`begin`
        await holder`lock table auth.learner_removal_operations in row exclusive mode`
        await sql`set statement_timeout='300ms'`
        const interrupted = await failure(
          () => sql`create unique index concurrently
          learner_removal_operations_consensus_live_uq on auth.learner_removal_operations
          using btree(profile_id) where state in ('awaiting_consents','scheduled','erasing','review')`,
        )
        expect(databaseCode(interrupted)).toBe('57014')
        const [index] = await sql<{ valid: boolean }[]>`
          select indisvalid as valid from pg_index
          where indexrelid='auth.learner_removal_operations_consensus_live_uq'::regclass`
        expect(index?.valid).toBe(false)
      } finally {
        await holder`rollback`
        await holder.end({ timeout: 3 })
        await sql`set statement_timeout='5000ms'`
      }
      await ensureLearnerRemovalConsensusIndex(sql)
      const [index] = await sql<{ valid: boolean; ready: boolean }[]>`
        select indisvalid as valid, indisready as ready from pg_index
        where indexrelid='auth.learner_removal_operations_consensus_live_uq'::regclass`
      expect(index).toEqual({ valid: true, ready: true })
      expect(await journal(sql)).toEqual(before)
    })
  }, 45_000)

  test('cauda privada substituída nunca é tratada como upgrade automático ou reescrita do journal', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const before = await journal(sql)
      for (const migration of [
        ...SUPERSEDED_FAMILY_GOVERNANCE_MIGRATIONS,
        ...SUPERSEDED_OPERATIONAL_INDEX_MIGRATIONS,
      ]) {
        // Explicit incompatible-history simulation in this disposable database only.
        await sql`insert into drizzle.auth_migrations(hash,created_at) values (${migration.hash},1)`
        const incompatible = await journal(sql)
        const rejected = await failure(() => migrateAuthDatabase(url))
        expect(rejected instanceof Error && rejected.message.includes(migration.tag)).toBe(true)
        expect(await journal(sql)).toEqual(incompatible)
        await sql`delete from drizzle.auth_migrations where hash=${migration.hash}`
      }
      expect(await journal(sql)).toEqual(before)
    })
  }, 45_000)

  test('serializa dois migradores completos concorrentes sem duplicar o histórico', async () => {
    await withDatabase(async (sql, url) => {
      await Promise.all([migrateAuthDatabase(url), migrateAuthDatabase(url)])
      const entries = await journal(sql)
      expect(entries).toHaveLength(currentMigrationCount)
      expect(new Set(entries.map((entry) => entry.hash)).size).toBe(currentMigrationCount)
      await ensureProfileRequestIndexes(sql)
    })
  }, 45_000)

  test('histórico do par é criado online na ordem exata, repetível e sem substituir definição alheia', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const before = await journal(sql)
      await ensureProfileMergeHistoryIndex(sql)
      const [ready] = await sql<{ valid: boolean; ready: boolean; options: string }[]>`
        select indisvalid as valid, indisready as ready, indoption::text as options
        from pg_index where indexrelid='auth.profile_merge_runs_pair_history_idx'::regclass`
      expect(ready).toEqual({ valid: true, ready: true, options: '0 0 3' })
      expect(await journal(sql)).toEqual(before)
      for (const tail of [
        '(source_profile_id,target_profile_id,created_at asc)',
        '(source_profile_id,target_profile_id,created_at desc nulls last)',
        '(source_profile_id,target_profile_id,created_at desc) include(started_by)',
        "(source_profile_id,target_profile_id,created_at desc) where state='done'",
      ]) {
        await sql`drop index auth.profile_merge_runs_pair_history_idx`
        await sql.unsafe(
          `create index "${PROFILE_MERGE_HISTORY_INDEX.name}" on auth.profile_merge_runs ${tail}`,
        )
        const [original] = await sql<{ definition: string }[]>`
          select pg_get_indexdef('auth.profile_merge_runs_pair_history_idx'::regclass) as definition`
        const rejected = await failure(() => ensureProfileMergeHistoryIndex(sql))
        expect(rejected instanceof Error && rejected.message.includes('definição inesperada')).toBe(
          true,
        )
        const [unchanged] = await sql<{ definition: string }[]>`
          select pg_get_indexdef('auth.profile_merge_runs_pair_history_idx'::regclass) as definition`
        expect(unchanged).toEqual(original)
      }
      expect(await journal(sql)).toEqual(before)
    })
  }, 45_000)

  test('o índice ordenado próprio interrompido é reconstruído concorrente sem mexer no journal', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const before = await journal(sql),
        holder = postgres(url, { max: 1 })
      await sql`drop index auth.profile_merge_runs_pair_history_idx`
      try {
        await holder`begin`
        await holder`lock table auth.profile_merge_runs in row exclusive mode`
        await sql`set statement_timeout='300ms'`
        const interrupted = await failure(() => ensureProfileMergeHistoryIndex(sql))
        expect(databaseCode(interrupted)).toBe('57014')
        const [invalid] = await sql<{ valid: boolean }[]>`
          select indisvalid as valid from pg_index
          where indexrelid='auth.profile_merge_runs_pair_history_idx'::regclass`
        expect(invalid?.valid).toBe(false)
      } finally {
        await holder`rollback`
        await holder.end({ timeout: 3 })
        await sql`set statement_timeout='5000ms'`
      }
      await ensureProfileMergeHistoryIndex(sql)
      const [ready] = await sql<{ valid: boolean; ready: boolean }[]>`
        select indisvalid as valid, indisready as ready from pg_index
        where indexrelid='auth.profile_merge_runs_pair_history_idx'::regclass`
      expect(ready).toEqual({ valid: true, ready: true })
      expect(await journal(sql)).toEqual(before)
    })
  }, 45_000)

  test('expande consentimentos com histórico parental sem converter seu autor ou perder a referência', async () => {
    const prefix = await mkdtemp(join(tmpdir(), 'auth-migration-consents-'))
    try {
      await cp(migrationsFolder, prefix, { recursive: true })
      const source = z
        .object({ entries: z.array(z.object({ idx: z.number() }).passthrough()) })
        .passthrough()
        .parse(JSON.parse(await readFile(join(prefix, 'meta/_journal.json'), 'utf8')))
      await writeFile(
        join(prefix, 'meta/_journal.json'),
        JSON.stringify({
          ...source,
          entries: source.entries.filter((entry) => entry.idx <= 61),
        }),
      )
      await withDatabase(async (sql, url) => {
        await migrate(drizzle(sql), {
          migrationsFolder: prefix,
          migrationsTable: 'auth_migrations',
          migrationsSchema: 'drizzle',
        })
        const profile = randomUUID(),
          parent = randomUUID(),
          policy = randomUUID(),
          authority = randomUUID(),
          decision = randomUUID()
        const digest = 'a'.repeat(64)
        await sql`insert into auth.profiles(id,account_user_id,name,created_at,updated_at)
          values(${profile},${parent},'Perfil sintético de migração',now(),now())`
        await sql`insert into auth.guardian_authorities(id,profile_id,user_id,method,purpose,state,policy_version,evidence_ref,assessed_at)
          values(${authority},${profile},${parent},'legacy_owner_record','guardian','confirmed','fixture-v1',${randomUUID()},now())`
        await sql`insert into auth.consent_policies(id,purpose,context_kind,policy_version,text_version,text_sha256,text_body,created_by,created_at)
          values(${policy},'conversational_ai','platform','fixture-v1','fixture-v1',${digest},'Texto sintético sem publicação',${parent},now())`
        await sql`insert into auth.profile_consent_decisions(id,profile_id,policy_id,purpose,context_key,user_id,decision,sequence,guardian_authorization_version,authority_decision_ref,policy_version,text_version,text_sha256,request_id,request_hash,created_at)
          values(${decision},${profile},${policy},'conversational_ai','platform',${parent},'deny',1,1,${authority},'fixture-v1','fixture-v1',${digest},${randomUUID()},${digest},now())`
        await migrateAuthDatabase(url)
        expect([
          ...(await sql`select id,author_kind,guardian_authorization_version,authority_decision_ref,owner_authorization_version
          from auth.profile_consent_decisions where id=${decision}`),
        ]).toEqual([
          {
            id: decision,
            author_kind: 'guardian',
            guardian_authorization_version: 1,
            authority_decision_ref: authority,
            owner_authorization_version: null,
          },
        ])
        expect([
          ...(await sql`select id,author_kind,publication_slot from auth.consent_policies where id=${policy}`),
        ]).toEqual([{ id: policy, author_kind: 'guardian', publication_slot: null }])
        const before = await journal(sql)
        await migrateAuthDatabase(url)
        expect(await journal(sql)).toEqual(before)
        expect(before).toHaveLength(currentMigrationCount)
      })
    } finally {
      await removeTemporaryFixture(prefix, 'auth-migration-consents-')
    }
  }, 45_000)

  test('limita espera por ALTER TABLE, reverte o DDL e permite nova tentativa após liberar a tabela', async () => {
    const prefix = await mkdtemp(join(tmpdir(), 'auth-migration-prefix-'))
    try {
      await cp(migrationsFolder, prefix, { recursive: true })
      const originalJournal = z
        .object({
          entries: z.array(z.object({ idx: z.number() }).passthrough()),
        })
        .passthrough()
        .parse(JSON.parse(await readFile(join(originalFolder, '_journal.json.raw'), 'utf8')))
      // Owned disposable fixture only; no repository migration/journal is edited.
      await writeFile(
        join(prefix, 'meta/_journal.json'),
        JSON.stringify({
          ...originalJournal,
          entries: originalJournal.entries.filter((e) => e.idx <= 48),
        }),
      )
      await withDatabase(async (sql, url) => {
        await migrate(drizzle(sql), {
          migrationsFolder: prefix,
          migrationsTable: 'auth_migrations',
          migrationsSchema: 'drizzle',
        })
        const before = await journal(sql)
        expect(before).toHaveLength(49)
        const holder = postgres(url, { max: 1, connect_timeout: 3, onnotice: () => {} })
        try {
          await holder`begin`
          await holder`lock table auth.profile_admission_changes in access share mode`
          const started = performance.now()
          const rejected = await failure(() => migrateAuthDatabase(url))
          expect(databaseCode(rejected)).toBe('55P03')
          expect(performance.now() - started < 12_000).toBe(true)
          expect(await journal(sql)).toEqual(before)
          const [state] = await sql<
            { execution: string | null; closed: string | null; ack: number }[]
          >`
            select to_regclass('auth.adult_removal_execution')::text as execution,
              to_regclass('auth.closed_profile_requests')::text as closed,
              (select count(*)::int from information_schema.columns where table_schema='auth'
                and table_name='profile_admission_changes' and column_name='acknowledged_at') as ack`
          expect(state).toEqual({ execution: null, closed: null, ack: 0 })
        } finally {
          await holder`rollback`
          await holder.end({ timeout: 3 })
        }
        await migrateAuthDatabase(url)
        expect(await journal(sql)).toHaveLength(currentMigrationCount)
      })
    } finally {
      await removeTemporaryFixture(prefix, 'auth-migration-prefix-')
    }
  }, 45_000)

  test('migra oficialmente, valida índices concorrentes e repete sem mudar o journal', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const first = await journal(sql)
      expect(first).toHaveLength(currentMigrationCount)
      const indices = await sql<{ name: string; valid: boolean; ready: boolean }[]>`
        select c.relname as name, i.indisvalid as valid, i.indisready as ready
        from pg_index i join pg_class c on c.oid=i.indexrelid
        join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='auth' and c.relname in ${sql(PROFILE_REQUEST_INDEXES.map((s) => s.name))}
        order by c.relname`
      expect([...indices]).toEqual(
        PROFILE_REQUEST_INDEXES.map((s) => ({ name: s.name, valid: true, ready: true })).sort(
          (a, b) => a.name.localeCompare(b.name),
        ),
      )
      await migrateAuthDatabase(url)
      expect(await journal(sql)).toEqual(first)
      // A definition with the same keys but reversed sort order is not silently adopted.
      await sql`drop index concurrently auth.profile_creation_intents_unacknowledged_idx`
      await sql`create index concurrently profile_creation_intents_unacknowledged_idx
        on auth.profile_creation_intents(user_id desc,request_id) where acknowledged_at is null`
      const [before] = await sql<{ oid: string }[]>`
        select 'auth.profile_creation_intents_unacknowledged_idx'::regclass::oid::text as oid`
      const rejected = await failure(() => ensureProfileRequestIndexes(sql))
      expect(rejected instanceof Error && rejected.message.includes('definição inesperada')).toBe(
        true,
      )
      const [after] = await sql<{ oid: string }[]>`
        select 'auth.profile_creation_intents_unacknowledged_idx'::regclass::oid::text as oid`
      expect(after).toEqual(before)
      expect(await journal(sql)).toEqual(first)
    })
  }, 45_000)

  test('recupera somente o índice próprio inválido deixado por CREATE CONCURRENTLY interrompido', async () => {
    await withDatabase(async (sql, url) => {
      await migrateAuthDatabase(url)
      const before = await journal(sql)
      await sql`drop index concurrently auth.profile_creation_intents_unacknowledged_idx`
      const holder = postgres(url, { max: 1, connect_timeout: 3, onnotice: () => {} })
      try {
        await holder`begin`
        await holder`lock table auth.profile_creation_intents in row exclusive mode`
        await sql`set statement_timeout='300ms'`
        const interrupted = await failure(
          () =>
            sql`create index concurrently profile_creation_intents_unacknowledged_idx
            on auth.profile_creation_intents using btree(user_id,request_id)
            where acknowledged_at is null`,
        )
        expect(interrupted instanceof postgres.PostgresError && interrupted.code).toBe('57014')
        const [invalid] = await sql<{ valid: boolean }[]>`
          select indisvalid as valid from pg_index
          where indexrelid='auth.profile_creation_intents_unacknowledged_idx'::regclass`
        expect(invalid?.valid).toBe(false)
      } finally {
        await holder`rollback`
        await holder.end({ timeout: 3 })
        await sql`set statement_timeout='5000ms'`
      }
      await ensureProfileRequestIndexes(sql)
      const [repaired] = await sql<{ valid: boolean; ready: boolean }[]>`
        select indisvalid as valid, indisready as ready from pg_index
        where indexrelid='auth.profile_creation_intents_unacknowledged_idx'::regclass`
      expect(repaired).toEqual({ valid: true, ready: true })
      expect(await journal(sql)).toEqual(before)
    })
  }, 45_000)

  test('recusa banco com a cadeia original aplicada de verdade, preservando journal e dados', async () => {
    const historical = await mkdtemp(join(tmpdir(), 'auth-migration-original-'))
    try {
      await cp(migrationsFolder, historical, { recursive: true })
      await rm(join(historical, '0049_family_requests_and_removal_schedule.sql'))
      await cp(join(originalFolder, '_journal.json.raw'), join(historical, 'meta/_journal.json'))
      for (const entry of SUPERSEDED_AUTH_MIGRATIONS) {
        const filename = `${entry.tag}.sql`
        const original = await readFile(join(originalFolder, filename))
        expect(createHash('sha256').update(original).digest('hex')).toBe(entry.hash)
        await cp(join(originalFolder, filename), join(historical, filename))
      }
      await withDatabase(async (sql, url) => {
        // Official ORM migrator, original bytes/journal and untouched 0000–0048.
        await migrate(drizzle(sql), {
          migrationsFolder: historical,
          migrationsTable: 'auth_migrations',
          migrationsSchema: 'drizzle',
        })
        const before = await journal(sql)
        expect(before).toHaveLength(51)
        for (const entry of SUPERSEDED_AUTH_MIGRATIONS)
          expect(before.some((row) => row.hash === entry.hash)).toBe(true)
        const id = randomUUID()
        await sql`insert into auth.closed_profile_requests(user_id,kind,request_id,closed_at)
          values (${id},'create',${randomUUID()},now())`
        const rejected = await failure(() => migrateAuthDatabase(url))
        expect(
          rejected instanceof Error && rejected.message.includes('não pode ser aplicada'),
        ).toBe(true)
        expect(await journal(sql)).toEqual(before)
        const [retained] = await sql<{ count: number }[]>`
          select count(*)::int as count from auth.closed_profile_requests where user_id=${id}`
        expect(retained?.count).toBe(1)
      })
    } finally {
      await removeTemporaryFixture(historical, 'auth-migration-original-')
    }
  }, 45_000)
})
