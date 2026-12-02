import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join, resolve, sep } from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import { readMemberJournalSnapshot } from '../../scripts/journal-historical-facts'
import {
  readHistoricalArchiveProofs,
  reconcileHistoricalJournal,
} from '../../scripts/journal-historical-lineage'
import { readJournal } from '../../scripts/journal-preflight'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { accessRightsDatabaseUrl } from './access-rights-database'

const databaseName = `journal_history_members_${randomUUID().replaceAll('-', '')}`
const roleName = `journal_history_reader_${randomUUID().replaceAll('-', '')}`
const folder = resolve(import.meta.dir, '../../../../.tmp', databaseName)
const sourceFolder = resolve(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
const entries = readJournal(sourceFolder),
  old59 = 'f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519',
  old91 = '5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9'
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  databaseCreated = false,
  folderCreated = false,
  roleCreated = false,
  databaseUrl = ''
const sourceId = randomUUID(),
  chunkId = randomUUID()
function current() {
  if (!connection) throw new Error('Banco histórico não preparado.')
  return connection
}
async function reconcile() {
  return reconcileHistoricalJournal({
    entries,
    archives: readHistoricalArchiveProofs(),
    ...(await readMemberJournalSnapshot(current().sql)),
  })
}
async function journal() {
  return current()
    .sql`select hash,created_at::text as created_at from drizzle.members_migrations order by created_at,hash`
}
async function sentinel() {
  return current()
    .sql`select s.status,s.block_revision,c.content from members.zappy_knowledge_sources s join members.zappy_knowledge_chunks c on c.source_id=s.id where s.id=${sourceId}::uuid and c.id=${chunkId}::uuid`
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'linhagem histórica e cadeia pendente no PostgreSQL real',
  () => {
    beforeAll(async () => {
      if (!accessRightsDatabaseUrl) throw new Error('URL local ausente.')
      if (
        !/^journal_history_members_[a-f0-9]{32}$/.test(databaseName) ||
        !/^journal_history_reader_[a-f0-9]{32}$/.test(roleName)
      )
        throw new Error('Identificador de fixture inválido.')
      const root = resolve(import.meta.dir, '../../../../.tmp') + sep
      if (!folder.startsWith(root) || basename(folder) !== databaseName)
        throw new Error('Fixture fora do checkout próprio.')
      const target = new URL(accessRightsDatabaseUrl)
      target.pathname = '/postgres'
      admin = postgres(target.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
      await admin.unsafe(`create database "${databaseName}"`)
      databaseCreated = true
      target.pathname = `/${databaseName}`
      databaseUrl = target.toString()
      connection = createDbConnection(databaseUrl, { max: 5 })
      mkdirSync(join(folder, 'meta'), { recursive: true })
      folderCreated = true
      // A subset of the unchanged official chain, exclusively in this disposable fixture folder.
      const original = z
        .object({
          version: z.string(),
          dialect: z.string(),
          entries: z.array(
            z.looseObject({ idx: z.number().int(), tag: z.string(), when: z.number() }),
          ),
        })
        .parse(JSON.parse(readFileSync(join(sourceFolder, 'meta/_journal.json'), 'utf8')))
      const baseline = original.entries.filter((row) => row.idx <= 194)
      writeFileSync(
        join(folder, 'meta/_journal.json'),
        JSON.stringify({ ...original, entries: baseline }),
      )
      for (const row of baseline)
        copyFileSync(join(sourceFolder, `${row.tag}.sql`), join(folder, `${row.tag}.sql`))
      const options = {
        migrationsFolder: folder,
        migrationsTable: 'members_migrations',
        migrationsSchema: 'drizzle',
      }
      await connection.sql`create schema drizzle`
      await connection.sql`create table drizzle.members_migrations (id serial primary key,hash text not null,created_at bigint)`
      const history = readMigrationFiles(options),
        boundary = history.findIndex((migration) =>
          migration.sql.some((statement) =>
            statement.includes('CREATE TABLE "members"."access_grants"'),
          ),
        )
      if (boundary < 0) throw new Error('Limite da cadeia real não encontrado.')
      // Same historical setup as access-rights-database; remaining baseline uses the official migrator.
      for (const migration of history.slice(0, boundary)) {
        for (const statement of migration.sql)
          if (statement.trim()) await connection.sql.unsafe(statement)
        await connection.sql`insert into drizzle.members_migrations(hash,created_at)values(${migration.hash},${migration.folderMillis})`
      }
      await migrate(connection.db, options)
      const anchor59 = entries.find((row) => row.idx === 59)
      if (!anchor59) throw new Error('0059 ausente.')
      // Reproduce observed metadata locally; this is NOT an operational repair recipe.
      await connection.sql`update drizzle.members_migrations set hash=${old59} where hash=${anchor59.hash} and created_at=${anchor59.when}`
      await connection.sql`insert into drizzle.members_migrations(hash,created_at)values(${old91},1789814273530)`
      const courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID(),
        blockId = randomUUID(),
        at = new Date('2026-12-02T12:00:00Z').toISOString()
      await connection.sql`insert into members.courses(id,slug,title,created_at,updated_at)values(${courseId}::uuid,${courseId},'Fixture de histórico',${at}::timestamptz,${at}::timestamptz)`
      await connection.sql`insert into members.modules(id,course_id,title,created_at,updated_at)values(${moduleId}::uuid,${courseId}::uuid,'Módulo sintético',${at}::timestamptz,${at}::timestamptz)`
      await connection.sql`insert into members.lessons(id,module_id,course_id,slug,title,created_at,updated_at)values(${lessonId}::uuid,${moduleId}::uuid,${courseId}::uuid,${lessonId},'Aula sintética',${at}::timestamptz,${at}::timestamptz)`
      await connection.sql`insert into members.lesson_blocks(id,lesson_id,kind,content)values(${blockId}::uuid,${lessonId}::uuid,'rich_text',${JSON.stringify({ html: '<p>Sentinela de reindexação.</p>' })}::jsonb)`
      await connection.sql`insert into members.zappy_knowledge_sources(id,course_id,lesson_id,block_id,block_revision,source_type,source_ref,content_hash,status,created_at,updated_at)
      select ${sourceId}::uuid,${courseId}::uuid,${lessonId}::uuid,id,content_revision,'lesson_block',${blockId},${'a'.repeat(64)},'ready',${at}::timestamptz,${at}::timestamptz from members.lesson_blocks where id=${blockId}::uuid`
      await connection.sql`insert into members.zappy_knowledge_chunks(id,source_id,position,content,normalized_text)values(${chunkId}::uuid,${sourceId}::uuid,0,'Sentinela que0059 apagaria','sentinela que0059 apagaria')`
    }, 120_000)
    afterAll(async () => {
      await connection?.close()
      if (admin)
        try {
          if (databaseCreated) await admin.unsafe(`drop database "${databaseName}"`)
          if (roleCreated) await admin.unsafe(`drop role "${roleName}"`)
        } finally {
          await admin.end({ timeout: 2 })
        }
      if (folderCreated) {
        const resolved = realpathSync(folder),
          root = realpathSync(resolve(import.meta.dir, '../../../../.tmp')) + sep
        if (!resolved.startsWith(root) || basename(resolved) !== databaseName)
          throw new Error('Limpeza fora do diretório da fixture.')
        rmSync(resolved, { recursive: true })
      }
    })

    test('CLI real reconhece linhagem com snapshot readonly sem reexecutar0059 ou alterar journal', async () => {
      const before = await journal(),
        content = await sentinel(),
        result = await reconcile()
      expect(result.ok).toBe(true)
      expect(result.strict.ok).toBe(false)
      expect(result.recognized).toHaveLength(2)
      // Pendente = toda a cadeia oficial depois do 194 da fixture (195–202 e as migrations novas,
      // como a 0203 das bolsas): a lista não fica presa ao último número publicado.
      const pending = entries.filter((row) => row.idx > 194).map((row) => row.idx)
      expect(pending.slice(0, 8)).toEqual([195, 196, 197, 198, 199, 200, 201, 202])
      expect(result.pending.map((row) => row.idx)).toEqual(pending)
      const child = Bun.spawn(
        [process.execPath, 'scripts/journal-preflight.ts', '--environment', 'local'],
        {
          cwd: resolve(import.meta.dir, '../..'),
          stdout: 'pipe',
          stderr: 'pipe',
          windowsHide: true,
          env: { ...Bun.env, DATABASE_URL: databaseUrl, RAILWAY_ENVIRONMENT_NAME: '' },
        },
      )
      const [code, out, errors] = await Promise.all([
        child.exited,
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
      ])
      if (code !== 0) throw new Error(`Preflight local não aprovado: ${out}\n${errors}`)
      const report = z
        .object({
          ok: z.literal(true),
          noMutation: z.literal(true),
          strict: z.object({ ok: z.literal(false) }),
          recognized: z.array(z.unknown()).length(2),
        })
        .parse(JSON.parse(out))
      expect(report.ok).toBe(true)
      expect(await journal()).toEqual(before)
      expect(await sentinel()).toEqual(content)
      expect(content).toHaveLength(1)
    }, 20_000)

    test('default com concatenação fora do md5 é recusado no catálogo real', async () => {
      const sql = current().sql
      try {
        await sql`alter table members.lesson_blocks alter column content_revision set default md5((random())::text) || (clock_timestamp())::text`
        expect((await reconcile()).ok).toBe(false)
      } finally {
        await sql`alter table members.lesson_blocks alter column content_revision set default md5(random()::text || clock_timestamp()::text)`
      }
      expect((await reconcile()).ok).toBe(true)
    })

    test('coluna de apoio existente não fica invisível à prova por faltar privilégio na tabela', async () => {
      const sql = current().sql
      let restricted: ReturnType<typeof postgres> | null = null
      try {
        await sql`alter table members.lesson_structures add column support_block_ids jsonb not null default '[]'::jsonb`
        if (!admin) throw new Error('Admin local ausente.')
        await admin.unsafe(`create role "${roleName}" nologin`)
        roleCreated = true
        await sql.unsafe(`grant usage on schema members,drizzle to "${roleName}"`)
        await sql.unsafe(
          `grant select on drizzle.members_migrations,members.lesson_blocks,members.lesson_attachments to "${roleName}"`,
        )
        restricted = postgres(databaseUrl, { max: 1, onnotice: () => {} })
        await restricted.unsafe(`set role "${roleName}"`)
        const [privilege] =
          await restricted`select current_user as actor,has_table_privilege(current_user,'members.lesson_structures','SELECT') as allowed`
        expect(privilege?.actor).toBe(roleName)
        expect(privilege?.allowed).toBe(false)
        expect(
          await restricted`select column_name from information_schema.columns where table_schema='members' and table_name='lesson_structures' and column_name='support_block_ids'`,
        ).toHaveLength(0)
        const facts = await readMemberJournalSnapshot(restricted)
        expect(facts.schema.columns.some((row) => row.columnName === 'support_block_ids')).toBe(
          true,
        )
        expect(
          reconcileHistoricalJournal({ entries, archives: readHistoricalArchiveProofs(), ...facts })
            .ok,
        ).toBe(false)
      } finally {
        await restricted?.end({ timeout: 2 })
        await sql`alter table members.lesson_structures drop column support_block_ids`
      }
      expect((await reconcile()).ok).toBe(true)
    })

    test('0091 retirada não substitui o registro independente da0091 atual', async () => {
      const anchor = entries.find((row) => row.idx === 91),
        sql = current().sql
      if (!anchor) throw new Error('Âncora0091 ausente.')
      try {
        await sql`delete from drizzle.members_migrations where hash=${anchor.hash}`
        const result = await reconcile()
        expect(result.ok).toBe(false)
        expect(result.unknownApplied).toContainEqual({ hash: old91, createdAt: 1789814273530 })
      } finally {
        await sql`insert into drizzle.members_migrations(hash,created_at)values(${anchor.hash},${anchor.when})`
      }
    })

    test('migrador oficial aplica195–202 e retoma sem apagar sentinela nem corrigir hashes históricos', async () => {
      const content = await sentinel(),
        options = {
          migrationsFolder: sourceFolder,
          migrationsTable: 'members_migrations',
          migrationsSchema: 'drizzle',
        }
      await migrate(current().db, options)
      const first = await journal(),
        result = await reconcile()
      expect(result.ok).toBe(true)
      expect(result.pending).toHaveLength(0)
      expect(result.recognized).toHaveLength(2)
      expect(first.some((row) => row.hash === old59 && row.created_at === '1785800400000')).toBe(
        true,
      )
      expect(first.some((row) => row.hash === old91 && row.created_at === '1789814273530')).toBe(
        true,
      )
      const [table] = await current()
        .sql`select to_regclass('members.adult_removal_peer_receipts') is not null as present`
      expect(table?.present).toBe(true)
      await migrate(current().db, options)
      expect(await journal()).toEqual(first)
      expect(await sentinel()).toEqual(content)
    }, 30_000)
  },
)
