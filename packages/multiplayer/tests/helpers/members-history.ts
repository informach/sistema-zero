import { resolve } from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import type { Sql } from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'

/** Explicitly reviewed owner history; unexpected additions still fail before replay. */
export const REVIEWED_MEMBERS_MIGRATION_COUNT = 255
export const REVIEWED_MEMBERS_HISTORY_STAGES = Object.freeze({
  'before-hosting': 238,
  'before-access-point': 253,
  'before-financial-worker': 254,
  'before-financial-notifications': 254,
})

/** Replays the real owner history in disposable SQL. Historical enum additions need commits. */
export async function applyMembersHistory(
  client: Sql,
  beforeHosting:
    | boolean
    | 'before-access-point'
    | 'before-financial-notifications'
    | 'before-financial-worker' = false,
) {
  assertDisposableEnvironment(process.env)
  const files = readMigrationFiles({
    migrationsFolder: resolve(
      import.meta.dir,
      '../../../members/src/infrastructure/persistence/drizzle/migrations',
    ),
  })
  if (files.length !== REVIEWED_MEMBERS_MIGRATION_COUNT)
    throw new Error('Revisar a base de migrações Members antes de atualizar o ensaio MP-09.')
  const verifyPrefix = (applied: { hash: string; created_at: string }[]) => {
    for (let i = 0; i < applied.length; i++)
      if (
        applied[i]!.hash !== files[i]?.hash ||
        Number(applied[i]!.created_at) !== files[i]?.folderMillis
      )
        throw new Error('Journal de ensaio Members divergente.')
    return applied.length
  }
  // Every file used to open one transaction per historical migration even when the database
  // was already current. Verify the complete prefix once; only missing migrations need replay.
  const appliedCount = await client.begin(async (tx) => {
    await tx`set local lock_timeout='1500ms'`
    await tx`set local statement_timeout='5000ms'`
    await tx`select pg_advisory_xact_lock(hashtextextended('mp.test.members-history.v1',0))`
    await tx`create schema if not exists drizzle`
    await tx`create table if not exists drizzle.members_migrations(id serial primary key,hash text not null,created_at bigint not null)`
    return verifyPrefix(
      await tx<
        { hash: string; created_at: string }[]
      >`select hash,created_at from drizzle.members_migrations order by id limit ${files.length + 1}`,
    )
  })
  const targetCount = beforeHosting
    ? REVIEWED_MEMBERS_HISTORY_STAGES[
        beforeHosting === true ? 'before-hosting' : beforeHosting
      ]
    : files.length
  for (let position = appliedCount; position < targetCount; position++) {
    const file = files[position]!
    await client.begin(async (tx) => {
      await tx`set local lock_timeout='1500ms'`
      await tx`set local statement_timeout='5000ms'`
      await tx`select pg_advisory_xact_lock(hashtextextended('mp.test.members-history.v1',0))`
      const applied = await tx<
        { hash: string; created_at: string }[]
      >`select hash,created_at from drizzle.members_migrations order by id limit ${files.length + 1}`
      // A concurrent caller may have advanced the journal after the initial verification.
      // Recheck its exact prefix under the same transaction lock before applying a missing entry.
      verifyPrefix(applied)
      if (position < applied.length) return
      if (position !== applied.length) throw new Error('Lacuna no journal de ensaio Members.')
      for (const statement of file.sql) if (statement.trim()) await tx.unsafe(statement)
      await tx`insert into drizzle.members_migrations(hash,created_at) values (${file.hash},${file.folderMillis})`
    })
  }
}
