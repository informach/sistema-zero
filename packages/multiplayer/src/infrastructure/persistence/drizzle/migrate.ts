import { resolve } from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import type { Sql } from 'postgres'

/** Generated Drizzle SQL, coordinated on one real transaction with a verified journal prefix. */
export async function migrateMultiplayer(client: Sql): Promise<void> {
  const files = readMigrationFiles({
    migrationsFolder: resolve(import.meta.dir, '../../../../migrations'),
  })
  for (let i = 0; i < files.length; i++) {
    const current = files[i]!
    if (
      !Number.isSafeInteger(current.folderMillis) ||
      current.folderMillis <= (files[i - 1]?.folderMillis ?? 0)
    )
      throw new Error('A ordem do journal Multiplayer não é válida.')
  }
  await client.begin(async (transaction) => {
    await transaction`set local lock_timeout = '1500ms'`
    await transaction`set local statement_timeout = '5000ms'`
    await transaction`select pg_advisory_xact_lock(hashtextextended('multiplayer.schema-migrations.v1',0))`
    await transaction`create schema if not exists drizzle`
    await transaction`create table if not exists drizzle.multiplayer_migrations (
      id serial primary key, hash text not null, created_at bigint not null unique
    )`
    const applied = await transaction<{ hash: string; created_at: string }[]>`
      select hash,created_at from drizzle.multiplayer_migrations order by created_at for update
    `
    for (let i = 0; i < applied.length; i++) {
      const row = applied[i]!,
        file = files[i]
      if (!file || Number(row.created_at) !== file.folderMillis || row.hash !== file.hash)
        throw new Error(
          'O histórico Multiplayer não confere com os arquivos gerados. Nenhuma migração foi aplicada.',
        )
    }
    for (const file of files.slice(applied.length)) {
      for (const statement of file.sql) if (statement.trim()) await transaction.unsafe(statement)
      await transaction`insert into drizzle.multiplayer_migrations(hash,created_at) values (${file.hash},${file.folderMillis})`
    }
  })
}
