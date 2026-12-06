import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'

/**
 * Banco descartável para as provas de direitos (P1-03): conexão local identificada, banco novo
 * por bateria e as migrations reais do Members (o histórico anterior às concessões comando a
 * comando, como na bateria dos direitos; o resto pelo migrador oficial, duas vezes).
 * Cada migration aplicada à mão roda numa transação, como no migrador oficial: a 0285 usa
 * `LOCK TABLE`, que o Postgres só aceita dentro de uma.
 */
export const accessRightsDatabaseUrl = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !accessRightsDatabaseUrl)
  throw new Error('ACCESS_RIGHTS_TEST_DATABASE_URL obrigatória nesta bateria.')
function identifiedDatabaseUrl(raw: string) {
  const url = new URL(raw)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(url.pathname)
  )
    throw new Error('A prova exige uma conexão PostgreSQL local descartável identificada.')
  return url
}
if (accessRightsDatabaseUrl) identifiedDatabaseUrl(accessRightsDatabaseUrl)

export async function openAccessRightsDatabase(
  baseDatabaseUrl = accessRightsDatabaseUrl,
  /**
   * Prova de upgrade: o SQL publicado até antes da migration `beforeTag` (a tag do journal), a
   * preparação `run` e depois o resto pelo migrador oficial. A tag fixa a migration que a prova
   * cobre: uma migration nova no fim do journal não muda o ponto da preparação.
   */
  upgrade?: { beforeTag: string; run: (connection: DbConnection) => Promise<void> },
): Promise<{
  connection: DbConnection
  /** URL do banco novo (o probe da P1-05 sobe o Members completo apontando para ele). */
  url: string
  close(): Promise<void>
}> {
  if (!baseDatabaseUrl) throw new Error('URL ausente.')
  const databaseName = `access_rights_members_${randomUUID().replaceAll('-', '')}`
  const url = identifiedDatabaseUrl(baseDatabaseUrl)
  url.pathname = '/postgres'
  const admin = postgres(url.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
  await admin.unsafe(`create database "${databaseName}"`)
  url.pathname = `/${databaseName}`
  const connection = createDbConnection(url.toString(), { max: 5 })
  const close = async () => {
    try {
      await connection.close()
      await admin.unsafe(`drop database "${databaseName}"`)
    } finally {
      await admin.end({ timeout: 2 })
    }
  }
  try {
    const options = {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'members_migrations',
      migrationsSchema: 'drizzle',
    }
    await connection.sql`create schema drizzle`
    await connection.sql`create table drizzle.members_migrations (id serial primary key, hash text not null, created_at bigint)`
    const history = readMigrationFiles(options)
    const apply = async (migrations: typeof history) => {
      for (const migration of migrations)
        await connection.sql.begin(async (tx) => {
          for (const statement of migration.sql) if (statement.trim()) await tx.unsafe(statement)
          await tx`insert into drizzle.members_migrations (hash, created_at) values (${migration.hash}, ${migration.folderMillis})`
        })
    }
    const boundary = history.findIndex((migration) =>
      migration.sql.some((statement) =>
        statement.includes('CREATE TABLE "members"."access_grants"'),
      ),
    )
    if (boundary < 0) throw new Error('Migration de concessões não encontrada.')
    await apply(history.slice(0, boundary))
    if (upgrade) {
      // readMigrationFiles segue a ordem do journal: o índice da tag é o da migration no histórico.
      const journal = JSON.parse(
        readFileSync(path.join(options.migrationsFolder, 'meta/_journal.json'), 'utf8'),
      ) as { entries: { tag: string }[] }
      const target = journal.entries.findIndex((entry) => entry.tag === upgrade.beforeTag)
      if (target < boundary || journal.entries.length !== history.length)
        throw new Error(`Migration ${upgrade.beforeTag} fora do histórico da prova de upgrade.`)
      await apply(history.slice(boundary, target))
      await upgrade.run(connection)
    }
    await migrate(connection.db, options)
    await migrate(connection.db, options)
  } catch (error) {
    await close()
    throw error
  }
  return { connection, url: url.toString(), close }
}
