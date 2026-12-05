import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'

/**
 * Banco descartável para as provas de direitos (P1-03): conexão local identificada, banco novo
 * por bateria e as migrations reais do Members (o histórico anterior às concessões comando a
 * comando, como na bateria dos direitos; o resto pelo migrador oficial, duas vezes).
 */
export const accessRightsDatabaseUrl = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env).databaseUrl
  : process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !accessRightsDatabaseUrl)
  throw new Error('ACCESS_RIGHTS_TEST_DATABASE_URL obrigatória nesta bateria.')
function identifiedDatabaseUrl(raw: string) {
  const url = new URL(raw)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    (!['/fase1_auth', '/sistemazero'].includes(url.pathname) &&
      (!process.env.MP_TEST_DATABASE_URL ||
        raw !== assertDisposableEnvironment(process.env).databaseUrl))
  )
    throw new Error('A prova exige uma conexão PostgreSQL local descartável identificada.')
  return url
}
if (accessRightsDatabaseUrl) identifiedDatabaseUrl(accessRightsDatabaseUrl)

export async function openAccessRightsDatabase(
  baseDatabaseUrl = accessRightsDatabaseUrl,
  beforeLatest?: (connection: DbConnection) => Promise<void>,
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
    const boundary = history.findIndex((migration) =>
      migration.sql.some((statement) =>
        statement.includes('CREATE TABLE "members"."access_grants"'),
      ),
    )
    if (boundary < 0) throw new Error('Migration de concessões não encontrada.')
    for (const migration of history.slice(0, boundary)) {
      for (const statement of migration.sql)
        if (statement.trim()) await connection.sql.unsafe(statement)
      await connection.sql`insert into drizzle.members_migrations (hash, created_at) values (${migration.hash}, ${migration.folderMillis})`
    }
    if (beforeLatest) {
      // Upgrade proof only: same published SQL, with a fixture inserted before the last expansion.
      for (const migration of history.slice(boundary, -1)) {
        for (const statement of migration.sql)
          if (statement.trim()) await connection.sql.unsafe(statement)
        await connection.sql`insert into drizzle.members_migrations (hash, created_at) values (${migration.hash}, ${migration.folderMillis})`
      }
      await beforeLatest(connection)
    }
    await migrate(connection.db, options)
    await migrate(connection.db, options)
  } catch (error) {
    await close()
    throw error
  }
  return { connection, url: url.toString(), close }
}
