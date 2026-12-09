import { readFileSync } from 'node:fs'
import path from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'

export type MembersTestUpgrade = {
  beforeTag: string
  run: (connection: DbConnection) => Promise<void>
}

/**
 * O chamador valida a URL do banco descartável. O histórico anterior às concessões exige
 * commits entre migrations que acrescentam e usam enums; cada arquivo mantém sua transação.
 * O restante usa o migrador oficial duas vezes, incluindo a prova da repetição sem efeitos.
 */
export async function migrateMembersTestDatabase(
  connection: DbConnection,
  upgrade?: MembersTestUpgrade,
) {
  const options = {
    migrationsFolder: path.join(
      import.meta.dir,
      '../../src/infrastructure/persistence/drizzle/migrations',
    ),
    migrationsTable: 'members_migrations',
    migrationsSchema: 'drizzle',
  }
  await connection.sql`create schema if not exists drizzle`
  await connection.sql`create table if not exists drizzle.members_migrations (id serial primary key, hash text not null, created_at bigint)`
  const history = readMigrationFiles(options)
  const rows = await connection.sql<
    { hash: string; created_at: string }[]
  >`select hash, created_at from drizzle.members_migrations`
  const applied = new Map(rows.map((row) => [Number(row.created_at), row.hash]))
  const apply = async (migrations: typeof history) => {
    for (const migration of migrations) {
      if (applied.has(migration.folderMillis)) {
        if (applied.get(migration.folderMillis) !== migration.hash)
          throw new Error('O histórico do banco de teste diverge das migrations versionadas.')
        continue
      }
      await connection.sql.begin(async (tx) => {
        for (const statement of migration.sql) if (statement.trim()) await tx.unsafe(statement)
        await tx`insert into drizzle.members_migrations (hash, created_at) values (${migration.hash}, ${migration.folderMillis})`
      })
      applied.set(migration.folderMillis, migration.hash)
    }
  }
  const boundary = history.findIndex((migration) =>
    migration.sql.some((statement) => statement.includes('CREATE TABLE "members"."access_grants"')),
  )
  if (boundary < 0) throw new Error('Migration de concessões não encontrada.')
  await apply(history.slice(0, boundary))
  if (upgrade) {
    // O índice da tag no journal é o mesmo da migration devolvida por readMigrationFiles.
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
}
