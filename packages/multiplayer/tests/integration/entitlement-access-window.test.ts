import { afterAll, beforeAll, expect, test } from 'bun:test'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementAccessDefinitionStore } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access-definition.store'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
      max: 1,
      statementTimeoutMs: 5000,
    })
  } catch (error) {
    await connection?.close()
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
})

type Interval = { startsAt: string; endsAt: string | null }
const time = (seconds: number) => new Date(Date.UTC(2026, 10, 1) + seconds * 1000).toISOString(),
  interval = (start: number, end: number | null): Interval => ({
    startsAt: time(start),
    endsAt: end === null ? null : time(end),
  })
async function seal(definitions: readonly unknown[]) {
  const saved = await connection.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll(definitions, new Date()),
  )
  return saved.map((entry) => entry.definitionHash)
}
const resolved = (intervals: Interval[]) => ({ version: 1, status: 'resolved', intervals })
async function component(hashes: readonly (string | null)[], at: string) {
  if (hashes.length >= 128 || hashes.length === 2) {
    console.info('ACCESS_PROFILE', JSON.stringify({ keys: hashes.length, at, stats: await connection.sql`select relname,n_live_tup,n_dead_tup,last_analyze,last_autoanalyze from pg_stat_user_tables where relname in ('entitlement_access_intervals','entitlement_access_definitions')` }))
    await connection.sql.begin(async tx => {
      await tx`set local plan_cache_mode='force_generic_plan'`
      await tx.unsafe('prepare access_profile(text,timestamptz) as select i.starts_at,i.ends_at from members.entitlement_access_intervals i where i.definition_hash=$1 and i.starts_at<=$2 order by i.starts_at desc limit 1')
      console.info('ACCESS_PLAN',JSON.stringify(await tx.unsafe("explain (analyze,buffers) execute access_profile('"+hashes[0]+"','"+at+"')")))
      await tx.unsafe('deallocate access_profile')
    })
  }
  if (hashes.length === 2 && at === '2026-11-01T01:08:16.500Z') await connection.sql`set auto_explain.log_min_duration=0`
  const [row] = await connection.sql`select * from members.entitlement_access_definition_component(
    array(select jsonb_array_elements_text(${JSON.stringify(hashes)}::jsonb)),${at}::timestamptz)`.finally(async () => { await connection.sql`set auto_explain.log_min_duration=100` })
  await connection.sql`set auto_explain.log_min_duration=100`
  if (!row) throw new Error('The component function must return exactly one bounded result')
  return {
    complete: row.complete,
    startsAt: row.starts_at === null ? null : new Date(String(row.starts_at)).toISOString(),
    endsAt: row.ends_at === null ? null : new Date(String(row.ends_at)).toISOString(),
    reason: row.reason,
  }
}
function reference(definitions: readonly Interval[][], at: string) {
  const all = definitions
      .flat()
      .map((entry) => ({
        starts: Date.parse(entry.startsAt),
        ends: entry.endsAt === null ? Infinity : Date.parse(entry.endsAt),
      }))
      .sort((a, b) => a.starts - b.starts || b.ends - a.ends),
    merged: Array<{ starts: number; ends: number }> = []
  for (const entry of all) {
    const previous = merged.at(-1)
    if (previous && entry.starts <= previous.ends)
      previous.ends = Math.max(previous.ends, entry.ends)
    else merged.push({ ...entry })
  }
  const point = Date.parse(at),
    found = merged.find((entry) => entry.starts <= point && point < entry.ends)
  return {
    complete: true,
    startsAt: found ? new Date(found.starts).toISOString() : null,
    endsAt: found && Number.isFinite(found.ends) ? new Date(found.ends).toISOString() : null,
    reason: null,
  }
}

test('definition components are data, not permission: the union follows a bridge before and after the current point', async () => {
  const definitions = [[interval(0, 3), interval(4, 6)], [interval(2, 5)]],
    hashes = await seal(definitions.map(resolved))
  for (const point of [0, 1.5, 2.5, 3.5, 4.5, 5.5])
    expect(await component(hashes, time(point))).toEqual({
      complete: true,
      startsAt: time(0),
      endsAt: time(6),
      reason: null,
    })
  expect(await component(hashes, time(6))).toEqual({
    complete: true,
    startsAt: null,
    endsAt: null,
    reason: null,
  })
  expect(await component(hashes, time(-0.001))).toEqual({
    complete: true,
    startsAt: null,
    endsAt: null,
    reason: null,
  })
})

test('real gaps remain closed and future touching intervals reopen only at their actual start', async () => {
  const definitions = [
      [interval(0, 1), interval(3, 4)],
      [interval(2, 3), interval(7, 8)],
    ],
    hashes = await seal(definitions.map(resolved))
  for (const point of [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 6.999, 7, 8])
    expect(await component(hashes, time(point))).toEqual(reference(definitions, time(point)))
})

test('open ends, a future open bridge, duplicated hashes and empty definitions retain exact boundary semantics', async () => {
  const definitions = [[interval(0, 3)], [interval(2, null)]],
    hashes = await seal(definitions.map(resolved))
  expect(await component(hashes, time(1))).toEqual({
    complete: true,
    startsAt: time(0),
    endsAt: null,
    reason: null,
  })
  expect(await component(hashes, time(999))).toEqual({
    complete: true,
    startsAt: time(0),
    endsAt: null,
    reason: null,
  })
  const [adjacent] = await seal([resolved([interval(0, 1), interval(1, 2)])]),
    [empty] = await seal([resolved([])])
  expect(await component([adjacent!, adjacent!, null, empty!], time(0.5))).toEqual({
    complete: true,
    startsAt: time(0),
    endsAt: time(2),
    reason: null,
  })
  expect(await component([empty!], time(0))).toEqual({
    complete: true,
    startsAt: null,
    endsAt: null,
    reason: null,
  })
  expect(await component([], time(0))).toEqual({
    complete: true,
    startsAt: null,
    endsAt: null,
    reason: null,
  })
})

test('unknown, review and excessive definition inputs cannot produce a partially positive component', async () => {
  const [valid, review] = await seal([
    resolved([interval(0, 10)]),
    { version: 1, status: 'review', reason: 'unknown-origin', intervals: [] },
  ])
  for (const hashes of [[valid!, review!], [valid!, 'f'.repeat(64)], ['invalid']])
    expect(await component(hashes, time(1))).toEqual({
      complete: false,
      startsAt: null,
      endsAt: null,
      reason: 'access-definition-unavailable',
    })
  expect(
    await component(
      Array.from({ length: 8193 }, () => valid!),
      time(1),
    ),
  ).toEqual({ complete: false, startsAt: null, endsAt: null, reason: 'access-definition-budget' })
  expect(await component([valid!], 'infinity')).toEqual({
    complete: false,
    startsAt: null,
    endsAt: null,
    reason: 'invalid-access-clock',
  })
})

test('an independent sort-and-merge reference agrees with indexed heaps across deterministic overlapping histories', async () => {
  let seed = 271828
  const next = (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed % max
  }
  for (let run = 0; run < 48; run++) {
    const definitions: Interval[][] = Array.from({ length: 2 + next(3) }, () => {
        const values: Interval[] = []
        let cursor = next(4)
        for (let index = 0; index < 5; index++) {
          const end = cursor + 1 + next(5),
            open = index === 4 && next(5) === 0
          values.push(interval(cursor, open ? null : end))
          if (open) break
          cursor = end + next(4)
        }
        return values
      }),
      hashes = await seal(definitions.map(resolved))
    for (const point of [-0.001, 0, next(30) + 0.5, next(30), 30, 50])
      expect(await component(hashes, time(point))).toEqual(reference(definitions, time(point)))
  }
})

test('128 separately sealed timelines form one component without depending on content-hash order', async () => {
  const hashes = await seal(
      Array.from({ length: 128 }, (_, index) => resolved([interval(index, index + 1)])),
    ),
    start = performance.now(),
    result = await component(hashes.reverse(), time(64.5)),
    elapsed = performance.now() - start
  expect(result).toEqual({ complete: true, startsAt: time(0), endsAt: time(128), reason: null })
  expect(elapsed).toBeLessThan(5000)
  console.info(`access-component: 128 timelines resolved in ${Math.round(elapsed)}ms`)
})

test('two complete 4096-period definitions resolve an 8192-interval chain with bounded indexed cursors', async () => {
  const definitions = [0, 1].map((offset) =>
      Array.from({ length: 4096 }, (_, index) =>
        interval(index * 2 + offset, index * 2 + offset + 1),
      ),
    ),
    hashes = await seal(definitions.map(resolved)),
    start = performance.now(),
    result = await component(hashes, time(4096.5)),
    elapsed = performance.now() - start
  expect(result).toEqual({ complete: true, startsAt: time(0), endsAt: time(8192), reason: null })
  expect(elapsed).toBeLessThan(5000)
  console.info(`access-component: 8192 connected intervals resolved in ${Math.round(elapsed)}ms`)
})

test('the complete 8192-key input budget resolves a chain without quadratic rescans across definitions', async () => {
  const hashes: string[] = []
  for (let offset = 0; offset < 8192; offset += 256) {
    const count = Math.min(256, 8192 - offset)
    hashes.push(
      ...(await seal(
        Array.from({ length: count }, (_, index) =>
          resolved([interval(offset + index, offset + index + 1)]),
        ),
      )),
    )
  }
  const start = performance.now(),
    result = await component(hashes, time(4096.5)),
    elapsed = performance.now() - start
  expect(result).toEqual({ complete: true, startsAt: time(0), endsAt: time(8192), reason: null })
  expect(elapsed).toBeLessThan(5000)
  console.info(`access-component: 8192 separate definitions resolved in ${Math.round(elapsed)}ms`)
}, 60_000) // Real immutable fixture creation; the component query still has a five-second SQL limit.

test('a component beyond the cursor budget refuses the whole result instead of returning an incomplete paid deadline', async () => {
  const definitions = Array.from({ length: 17 }, (_, offset) =>
      resolved(
        Array.from({ length: 4096 }, (_, index) =>
          interval(index * 17 + offset, index * 17 + offset + 1),
        ),
      ),
    ),
    hashes: string[] = []
  for (let offset = 0; offset < definitions.length; offset += 4)
    hashes.push(...(await seal(definitions.slice(offset, offset + 4))))
  const start = performance.now(),
    result = await component(hashes, time(35_000.5)),
    elapsed = performance.now() - start
  expect(result).toEqual({
    complete: false,
    startsAt: null,
    endsAt: null,
    reason: 'access-window-budget',
  })
  expect(elapsed).toBeLessThan(5000)
  console.info(`access-component: oversized connected history refused in ${Math.round(elapsed)}ms`)
}, 20_000) // Creates 69,632 actual indexed rows in individually bounded data transactions.
