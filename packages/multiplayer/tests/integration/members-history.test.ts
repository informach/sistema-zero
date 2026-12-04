import { afterAll, beforeAll, expect, test } from 'bun:test'
import postgres from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import {
  applyMembersHistory,
  REVIEWED_MEMBERS_HISTORY_STAGES,
  REVIEWED_MEMBERS_MIGRATION_COUNT,
} from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  observed: ReturnType<typeof postgres>,
  statements = 0
beforeAll(async () => {
  rig = await createMultiplayerRig()
  observed = postgres(assertDisposableEnvironment(process.env).databaseUrl, {
    max: 2,
    onnotice() {},
    debug() {
      statements++
    },
    connection: { statement_timeout: 5000, lock_timeout: 1500 },
  })
  await applyMembersHistory(rig.db.sql, true)
  const [prefix] = await rig.db.sql`select count(*)::int as count from drizzle.members_migrations`
  // Other files may have applied the complete shared history first. Both starting states are valid.
  expect([
    REVIEWED_MEMBERS_HISTORY_STAGES['before-hosting'],
    REVIEWED_MEMBERS_MIGRATION_COUNT,
  ]).toContain(prefix!.count)
  const replays = await Promise.allSettled([
    applyMembersHistory(rig.db.sql),
    applyMembersHistory(observed),
  ])
  for (const replay of replays) if (replay.status === 'rejected') throw replay.reason
}, 60_000)

afterAll(async () => {
  try {
    await observed?.end({ timeout: 5 })
  } finally {
    await rig?.dispose()
  }
})

async function failure(work: Promise<unknown>) {
  try {
    await work
  } catch (error) {
    return error
  }
  throw new Error('The altered migration journal must be rejected')
}

test('replaying a current database verifies every stored hash with one bounded transaction and no schema changes', async () => {
  const before = await rig.db
    .sql`select id,hash,created_at from drizzle.members_migrations order by id`
  statements = 0
  const started = performance.now()
  await applyMembersHistory(observed)
  const queryCount = statements
  expect(queryCount).toBeLessThanOrEqual(12)
  expect(before).toHaveLength(REVIEWED_MEMBERS_MIGRATION_COUNT)
  expect(
    await rig.db.sql`select id,hash,created_at from drizzle.members_migrations order by id`,
  ).toEqual(before)
  console.info(
    `members-history: current ${before.length}-migration history verified in ${Math.round(performance.now() - started)}ms and ${queryCount} SQL commands`,
  )
})

test('the fast current path still refuses an altered early migration hash', async () => {
  const [original] = await rig.db
    .sql`select id,hash from drizzle.members_migrations order by id limit 1`
  if (!original) throw new Error('The actual migration history is missing')
  try {
    await rig.db
      .sql`update drizzle.members_migrations set hash=${'0'.repeat(64)} where id=${original.id}`
    expect(await failure(applyMembersHistory(observed))).toMatchObject({
      message: 'Journal de ensaio Members divergente.',
    })
  } finally {
    await rig.db
      .sql`update drizzle.members_migrations set hash=${original.hash} where id=${original.id}`
  }
})

test('a partial-history request validates later stored migrations instead of skipping timestamp divergence', async () => {
  const [original] = await rig.db
    .sql`select id,created_at from drizzle.members_migrations order by id desc limit 1`
  if (!original) throw new Error('The actual migration history is missing')
  try {
    await rig.db
      .sql`update drizzle.members_migrations set created_at=created_at+1 where id=${original.id}`
    expect(await failure(applyMembersHistory(observed, true))).toMatchObject({
      message: 'Journal de ensaio Members divergente.',
    })
  } finally {
    await rig.db
      .sql`update drizzle.members_migrations set created_at=${original.created_at} where id=${original.id}`
  }
})

test('an unexpected journal suffix cannot make a current database appear safely applied', async () => {
  const [extra] = await rig.db
    .sql`insert into drizzle.members_migrations(hash,created_at) values(${'f'.repeat(64)},1) returning id`
  if (!extra) throw new Error('The controlled divergent journal entry is missing')
  try {
    expect(await failure(applyMembersHistory(observed))).toMatchObject({
      message: 'Journal de ensaio Members divergente.',
    })
  } finally {
    await rig.db.sql`delete from drizzle.members_migrations where id=${extra.id}`
  }
})
