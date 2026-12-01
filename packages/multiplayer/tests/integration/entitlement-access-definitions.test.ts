import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { Sql } from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import {
  captureEntitlementAccessDefinition,
  EntitlementAccessUnavailableError,
} from '../../../members/src/domain/entitlement/entitlement-access-definition'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import {
  DrizzleEntitlementAccessDefinitionStore,
  ENTITLEMENT_ACCESS_DEFINITION_BATCH_BYTES,
  ENTITLEMENT_ACCESS_DEFINITION_BATCH_LIMIT,
} from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access-definition.store'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const url = assertDisposableEnvironment(process.env).databaseUrl
    connection = createDbConnection(url, { max: 2 })
    other = createDbConnection(url, { max: 2 })
  } catch (error) {
    await Promise.all([connection?.close(), other?.close()])
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await Promise.all([connection?.close(), other?.close()])
  } finally {
    await rig?.dispose()
  }
})

const recordedAt = new Date('2026-12-01T00:00:00.000Z')
let serial = 0
function definition(count = 2) {
  const start = Date.UTC(2026, 0, ++serial)
  return {
    version: 1,
    status: 'resolved',
    intervals: Array.from({ length: count }, (_, index) => ({
      startsAt: new Date(start + index * 172_800_000).toISOString(),
      endsAt: new Date(start + index * 172_800_000 + 86_400_000).toISOString(),
    })),
  }
}
type Captured = ReturnType<typeof captureEntitlementAccessDefinition>
async function insertOpen(
  tx: Pick<Sql, 'unsafe'>,
  captured: Captured,
  overrides: { body?: string; hash?: string; count?: number; sealed?: boolean } = {},
) {
  const value = captured.definition
  await tx.unsafe(
    `insert into members.entitlement_access_definitions
    (definition_hash,status,reason,interval_count,body,sealed,created_at) values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      overrides.hash ?? captured.definitionHash,
      value.status,
      value.status === 'review' ? value.reason : null,
      overrides.count ?? value.intervals.length,
      overrides.body ?? captured.body,
      overrides.sealed ?? false,
      recordedAt.toISOString(),
    ],
  )
}
async function rejection(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Expected the real transaction to reject')
}

test('real migrations seal canonical definitions once and preserve indexed gaps and open endpoints', async () => {
  const input = definition(),
    last = input.intervals[1]!
  const raw = { ...input, intervals: [input.intervals[0], { ...last, endsAt: null }] }
  const captured = captureEntitlementAccessDefinition(raw)
  const stored = await connection.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([raw, raw], recordedAt),
  )
  expect(stored).toHaveLength(1)
  expect(stored[0]?.definitionHash).toBe(captured.definitionHash)
  const [header] = await rig.db
    .sql`select * from members.entitlement_access_definitions where definition_hash=${captured.definitionHash}`
  expect(header?.sealed).toBe(true)
  expect(header?.body).toBe(captured.body)
  const first = input.intervals[0]!
  for (const [at, expected] of [
    [first.startsAt, true],
    [first.endsAt, false],
    [last.startsAt, true],
    ['2030-01-01T00:00:00Z', true],
  ] as const) {
    const rows = await rig.db
      .sql`select ends_at is null or ends_at>${at}::timestamptz as active from members.entitlement_access_intervals
      where definition_hash=${captured.definitionHash} and starts_at<=${at}::timestamptz order by starts_at desc limit 1`
    expect(rows[0]?.active ?? false).toBe(expected)
  }
  const replay = await other.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll(
      [raw],
      new Date('2027-01-01T00:00:00Z'),
    ),
  )
  expect(replay[0]).toEqual(stored[0])
  const [unchanged] = await rig.db
    .sql`select created_at from members.entitlement_access_definitions where definition_hash=${captured.definitionHash}`
  expect(new Date(String(unchanged?.created_at)).toISOString()).toBe(recordedAt.toISOString())
})

test('an open definition cannot commit, even when no interval was inserted', async () => {
  const value = captureEntitlementAccessDefinition(definition())
  expect(await sqlRejection(rig.db.sql.begin((tx) => insertOpen(tx, value)))).toMatchObject({
    code: '23514',
    constraint: 'entitlement_access_definition_sealed',
  })
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_definitions where definition_hash=${value.definitionHash}`,
  ).toHaveLength(0)
})

test('direct presealed inserts and incomplete interval sets are rejected', async () => {
  const value = captureEntitlementAccessDefinition(definition())
  expect(
    await sqlRejection(rig.db.sql.begin((tx) => insertOpen(tx, value, { sealed: true }))),
  ).toMatchObject({ constraint: 'entitlement_access_definition_open' })
  expect(
    await sqlRejection(
      rig.db.sql.begin(async (tx) => {
        await insertOpen(tx, value)
        const first = value.definition.intervals[0]!
        await tx`insert into members.entitlement_access_intervals values (${value.definitionHash},${first.startsAt},${first.endsAt})`
        await tx`update members.entitlement_access_definitions set sealed=true where definition_hash=${value.definitionHash}`
      }),
    ),
  ).toMatchObject({ constraint: 'entitlement_access_definition_periods' })
})

test('SQL independently verifies the canonical body and namespace hash', async () => {
  for (const mode of ['body', 'hash'] as const) {
    const value = captureEntitlementAccessDefinition({
      version: 1,
      status: 'review',
      reason: `unresolved-${randomUUID()}`,
      intervals: [],
    })
    const hash = mode === 'hash' ? '1'.repeat(64) : value.definitionHash
    expect(
      await sqlRejection(
        rig.db.sql.begin(async (tx) => {
          await insertOpen(tx, value, {
            hash,
            body: mode === 'body' ? `${value.body} ` : value.body,
          })
          await tx`update members.entitlement_access_definitions set sealed=true where definition_hash=${hash}`
        }),
      ),
    ).toMatchObject({ constraint: 'entitlement_access_definition_content' })
  }
})

test('overlap and an open interval before a later interval cannot seal', async () => {
  for (const open of [false, true]) {
    const value = captureEntitlementAccessDefinition(definition()),
      [first, second] = value.definition.intervals
    expect(
      await sqlRejection(
        rig.db.sql.begin(async (tx) => {
          await insertOpen(tx, value)
          await tx`insert into members.entitlement_access_intervals values (${value.definitionHash},${first!.startsAt},${open ? null : second!.endsAt}),(${value.definitionHash},${second!.startsAt},${second!.endsAt})`
          await tx`update members.entitlement_access_definitions set sealed=true where definition_hash=${value.definitionHash}`
        }),
      ),
    ).toMatchObject({ constraint: 'entitlement_access_definition_periods' })
  }
})

test('review and known zero remain distinct sealed definitions, neither with positive intervals', async () => {
  const review = {
      version: 1,
      status: 'review',
      reason: `unresolved-${randomUUID()}`,
      intervals: [],
    },
    zero = definition(0)
  const stored = await connection.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([review, zero], recordedAt),
  )
  expect(stored).toHaveLength(2)
  expect(stored[0]?.definitionHash).not.toBe(stored[1]?.definitionHash)
  for (const value of stored)
    expect(
      await rig.db
        .sql`select 1 from members.entitlement_access_intervals where definition_hash=${value.definitionHash}`,
    ).toHaveLength(0)
})

test('sealed headers and intervals reject update, delete and late insertion', async () => {
  const raw = definition(),
    value = captureEntitlementAccessDefinition(raw)
  await connection.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([raw], recordedAt),
  )
  for (const operation of [
    rig.db
      .sql`update members.entitlement_access_definitions set body=body||' ' where definition_hash=${value.definitionHash}`,
    rig.db
      .sql`delete from members.entitlement_access_definitions where definition_hash=${value.definitionHash}`,
    rig.db
      .sql`update members.entitlement_access_intervals set ends_at=null where definition_hash=${value.definitionHash}`,
    rig.db
      .sql`delete from members.entitlement_access_intervals where definition_hash=${value.definitionHash}`,
    rig.db
      .sql`insert into members.entitlement_access_intervals values (${value.definitionHash},'2040-01-01',null)`,
  ])
    expect(await sqlRejection(operation)).toMatchObject({ code: '23514' })
})

test('cross-account shared definitions are locked in deterministic order by two real executors', async () => {
  const a = definition(3),
    b = definition(4)
  const results = await Promise.all([
    connection.db.transaction((tx) =>
      new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([a, b], recordedAt),
    ),
    other.db.transaction((tx) =>
      new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([b, a], recordedAt),
    ),
  ])
  expect(results[0]).toEqual(results[1])
  for (const raw of [a, b]) {
    const value = captureEntitlementAccessDefinition(raw)
    const [count] = await rig.db
      .sql`select count(*)::integer as n from members.entitlement_access_intervals where definition_hash=${value.definitionHash}`
    expect(count?.n).toBe(raw.intervals.length)
  }
})

test('the complete 4096-period definition seals with its canonical domain hash and an indexed access path', async () => {
  const raw = definition(4096),
    value = captureEntitlementAccessDefinition(raw)
  const started = performance.now()
  await connection.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([raw], recordedAt),
  )
  const elapsed = performance.now() - started
  const [count] = await rig.db
    .sql`select count(*)::integer as n from members.entitlement_access_intervals where definition_hash=${value.definitionHash}`
  expect(count?.n).toBe(4096)
  const [result] = await rig.db
    .sql`explain (format json) select ends_at from members.entitlement_access_intervals where definition_hash=${value.definitionHash} and starts_at<='2030-01-01' order by starts_at desc limit 1`
  expect(JSON.stringify(result)).toContain('Index')
  console.info(`access-definition: 4096 periods sealed in ${Math.round(elapsed)}ms`)
})

test('batch capacity is checked before any writes and duplicate definitions do not consume the unique byte budget', async () => {
  const overflow = new Array(ENTITLEMENT_ACCESS_DEFINITION_BATCH_LIMIT + 1)
  Object.defineProperty(overflow, '0', {
    get() {
      throw new Error('Oversized batch traversed')
    },
  })
  expect(
    await rejection(
      connection.db.transaction((tx) =>
        new DrizzleEntitlementAccessDefinitionStore(tx).sealAll(overflow, recordedAt),
      ),
    ),
  ).toBeInstanceOf(EntitlementAccessUnavailableError)
  const raw = Array.from({ length: 14 }, () => definition(4096))
  const hashes = raw.map(captureEntitlementAccessDefinition)
  expect(
    hashes.reduce((n, item) => n + new TextEncoder().encode(item.body).byteLength, 0),
  ).toBeGreaterThan(ENTITLEMENT_ACCESS_DEFINITION_BATCH_BYTES)
  expect(
    await rejection(
      connection.db.transaction((tx) =>
        new DrizzleEntitlementAccessDefinitionStore(tx).sealAll(raw, recordedAt),
      ),
    ),
  ).toBeInstanceOf(EntitlementAccessUnavailableError)
  for (const value of hashes)
    expect(
      await rig.db
        .sql`select 1 from members.entitlement_access_definitions where definition_hash=${value.definitionHash}`,
    ).toHaveLength(0)
  const small = definition(1)
  const duplicates = await connection.db.transaction((tx) =>
    new DrizzleEntitlementAccessDefinitionStore(tx).sealAll(
      Array.from({ length: 260 }, () => small),
      recordedAt,
    ),
  )
  expect(duplicates).toHaveLength(1)
})

test('failure after sealing rolls back the complete set, including all interval rows', async () => {
  const raw = definition(5),
    value = captureEntitlementAccessDefinition(raw)
  const failure = await rejection(
    connection.db.transaction(async (tx) => {
      await new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([raw], recordedAt)
      throw new Error('Failure in the owning financial transaction')
    }),
  )
  expect(failure).toBeInstanceOf(Error)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_definitions where definition_hash=${value.definitionHash}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_intervals where definition_hash=${value.definitionHash}`,
  ).toHaveLength(0)
})
