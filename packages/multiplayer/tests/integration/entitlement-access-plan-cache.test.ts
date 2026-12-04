import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementAccessDefinitionStore } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access-definition.store'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig, OWNED_RIG_CLEANUP_TIMEOUT_MS } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>
const time = (seconds: number) => new Date(Date.UTC(2026, 10, 1) + seconds * 1000).toISOString()
const resolved = (intervals: unknown[]) => ({ version: 1, status: 'resolved', intervals })
const interval = (a: number, b: number) => ({ startsAt: time(a), endsAt: time(b) })
async function seal(defs: readonly unknown[]) {
  return (
    await connection.db.transaction((tx) =>
      new DrizzleEntitlementAccessDefinitionStore(tx).sealAll(defs, new Date()),
    )
  ).map((row) => row.definitionHash)
}
async function component(keys: readonly string[], at: string) {
  const [row] =
    await connection.sql`select * from members.entitlement_access_definition_component(array(select jsonb_array_elements_text(${JSON.stringify(keys)}::jsonb)),${at}::timestamptz)`
  return row
}
let large: string[]
beforeAll(async () => {
  rig = await createMultiplayerRig({ isolatedDatabase: true })
  await applyMembersHistory(rig.db.sql)
  connection = createDbConnection(rig.db.databaseUrl, { max: 1, statementTimeoutMs: 5000 })
  const [configured] =
    await connection.sql`select proconfig from pg_proc where oid='members.entitlement_access_definition_component(text[],timestamptz)'::regprocedure`
  expect(configured?.proconfig).toContain('plan_cache_mode=force_custom_plan')
  const [session] = await connection.sql`show plan_cache_mode`
  expect(session?.plan_cache_mode).toBe('auto')
  // Reproduce a legitimate cache selected on a small analyzed table before a bulk import.
  await connection.sql`alter table members.entitlement_access_intervals set (autovacuum_enabled=false)`
  await connection.sql`alter table members.entitlement_access_definitions set (autovacuum_enabled=false)`
  const small = await seal([resolved([interval(0, 3), interval(4, 6)]), resolved([interval(2, 5)])])
  await connection.sql`analyze members.entitlement_access_intervals`
  await connection.sql`analyze members.entitlement_access_definitions`
  for (let run = 0; run < 12; run++) await component(small, time(3.5))
  large = await seal(
    [0, 1].map((offset) =>
      resolved(
        Array.from({ length: 4096 }, (_, i) => interval(i * 2 + offset, i * 2 + offset + 1)),
      ),
    ),
  )
}, 60000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
}, OWNED_RIG_CLEANUP_TIMEOUT_MS)
test('plano aquecido antes do crescimento conserva a cadeia de 8192 períodos no prazo original', async () => {
  const measurements: number[] = []
  for (let run = 0; run < 3; run++) {
    const start = performance.now(),
      result = await component(large, time(4096.5))
    measurements.push(performance.now() - start)
    expect(result?.complete).toBe(true)
    expect(new Date(String(result?.starts_at)).toISOString()).toBe(time(0))
    expect(new Date(String(result?.ends_at)).toISOString()).toBe(time(8192))
    expect(measurements.at(-1)).toBeLessThan(5000)
  }
  console.info('PLAN_MODE_TIMINGS', JSON.stringify({ milliseconds: measurements }))
}, 20000)
test('8192 definições separadas mantêm o mesmo componente e limite de cinco segundos', async () => {
  const keys: string[] = []
  for (let offset = 0; offset < 8192; offset += 256)
    keys.push(
      ...(await seal(
        Array.from({ length: 256 }, (_, i) => resolved([interval(offset + i, offset + i + 1)])),
      )),
    )
  const start = performance.now(),
    result = await component(keys, time(4096.5))
  expect(result?.complete).toBe(true)
  expect(new Date(String(result?.starts_at)).toISOString()).toBe(time(0))
  expect(new Date(String(result?.ends_at)).toISOString()).toBe(time(8192))
  expect(performance.now() - start).toBeLessThan(5000)
  const [session] = await connection.sql`show plan_cache_mode`
  expect(session?.plan_cache_mode).toBe('auto')
  console.info('PLAN_KEYS_TIMING', JSON.stringify({ milliseconds: performance.now() - start }))
}, 60000)
