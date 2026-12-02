import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FinancialSourceReference } from '@sistemazero/core/commerce'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { FinancialSourceConflictError } from '../../../members/src/domain/entitlement/financial-source.errors'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import {
  financialNotificationSources,
  financialSourceNotifications,
} from '../../../members/src/infrastructure/persistence/drizzle/financial-notification-schema'
import { DrizzleFinancialSourceNotificationQueue } from '../../../members/src/infrastructure/persistence/drizzle/financial-source-notification-queue.repository'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig, OWNED_RIG_CLEANUP_TIMEOUT_MS } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  assertDisposableEnvironment(process.env)
  rig = await createMultiplayerRig({ isolatedDatabase: true })
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(rig.db.databaseUrl, { max: 1 })
    other = createDbConnection(rig.db.databaseUrl, { max: 1 })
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
}, OWNED_RIG_CLEANUP_TIMEOUT_MS)
beforeEach(async () => {
  // This isolated child database belongs only to this suite; no account or money rows are used.
  await connection.sql.begin(async (tx) => {
    await tx`update members.financial_notification_sources set token=null,event_id=null,lease_until=null`
    await tx`delete from members.financial_source_notifications`
    await tx`delete from members.financial_notification_sources`
  })
})
function reference(overrides: Partial<FinancialSourceReference> = {}): FinancialSourceReference {
  return {
    version: 1,
    eventId: randomUUID(),
    source: { kind: 'payment', id: randomUUID() },
    consumerId: 'controlled-financial-owner',
    sourceVersion: 1,
    snapshotHash: 'a'.repeat(64),
    ...overrides,
  }
}
const context = { expectedConsumerId: 'controlled-financial-owner' }
const queue = () => new DrizzleFinancialSourceNotificationQueue(connection.db)
async function rejected(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('Expected queue rejection')
}

test('received pointers are durable, idempotent across UUID aliases, and create no account/rights', async () => {
  const ref = reference(),
    q = queue()
  expect(await q.record(ref, context)).toEqual({ duplicate: false })
  expect(
    await new DrizzleFinancialSourceNotificationQueue(other.db).record(
      {
        ...ref,
        eventId: ref.eventId.toUpperCase(),
        source: { ...ref.source, id: ref.source.id.toUpperCase() },
      },
      context,
    ),
  ).toEqual({ duplicate: true })
  expect(await connection.sql`select 1 from members.financial_source_notifications`).toHaveLength(1)
  expect(await connection.sql`select 1 from members.entitlements`).toHaveLength(0)
  expect(
    await connection.sql`select 1 from members.financial_entitlement_source_heads`,
  ).toHaveLength(0)
  expect(await connection.sql`select 1 from members.account_deletion_fences`).toHaveLength(0)
})

test('same event, source/version, or source consumer cannot be silently retargeted; losing insert rolls back its new owner', async () => {
  const ref = reference(),
    q = queue()
  await q.record(ref, context)
  for (const attack of [
    { ...ref, snapshotHash: 'b'.repeat(64) },
    { ...ref, eventId: randomUUID() },
    { ...ref, source: { ...ref.source, id: randomUUID() } },
    { ...ref, eventId: randomUUID(), sourceVersion: 2, consumerId: 'another-owner' },
  ])
    expect(
      await rejected(() => q.record(attack, { expectedConsumerId: attack.consumerId })),
    ).toBeInstanceOf(FinancialSourceConflictError)
  expect(await connection.sql`select 1 from members.financial_source_notifications`).toHaveLength(1)
  expect(await connection.sql`select 1 from members.financial_notification_sources`).toHaveLength(1)
})

test('two actual executors reserve distinct sources, never two versions of one source, and free their SQL pools', async () => {
  const q = queue(),
    q2 = new DrizzleFinancialSourceNotificationQueue(other.db),
    shared = reference()
  await q.record(shared, context)
  await q.record(reference({ source: shared.source, sourceVersion: 2 }), context)
  for (let i = 0; i < 3; i++) await q.record(reference(), context)
  const [a, b] = await Promise.all([q.claim(2), q2.claim(2)]),
    all = [...a, ...b]
  expect(all).toHaveLength(4)
  expect(new Set(all.map((work) => work.reference.source.id)).size).toBe(4)
  expect(
    all.find((work) => work.reference.source.id === shared.source.id)?.reference.sourceVersion,
  ).toBe(2)
  expect(await q.claim()).toEqual([])
  await Promise.all([connection.sql`select 1`, other.sql`select 1`])
  for (const work of all)
    expect(
      await q.finish(work, {
        status: 'completed',
        outcome: 'applied',
        observedSourceVersion: work.reference.sourceVersion,
      }),
    ).toBe(true)
  const [older] = await q.claim(1)
  expect(older?.reference.eventId).toBe(shared.eventId)
})

test('a new source version can arrive during a lease without stealing it or being acknowledged by the old worker', async () => {
  const q = queue(),
    first = reference()
  await q.record(first, context)
  const [work] = await q.claim(1)
  if (!work) throw new Error('Expected owned work')
  const second = reference({ source: first.source, sourceVersion: 2 })
  expect(work.expectedConsumerId).toBe(context.expectedConsumerId)
  expect(
    await rejected(() =>
      q.finish(
        { ...work, expectedConsumerId: 'forged-owner' },
        { status: 'completed', outcome: 'applied', observedSourceVersion: 2 },
      ),
    ),
  ).toMatchObject({ name: 'ZodError' })
  await q.record(second, context)
  expect(await q.claim(1)).toEqual([])
  expect(
    await q.finish(work, { status: 'completed', outcome: 'applied', observedSourceVersion: 2 }),
  ).toBe(true)
  expect(await q.finish(work, { status: 'retry', reason: 'PEER_UNAVAILABLE' })).toBe(false)
  const [next] = await q.claim(1)
  expect(next?.reference.eventId).toBe(second.eventId)
  expect(next?.attempt).toBe(1)
})

test('retargeted tokens/references and an older observed version cannot complete or release the reservation', async () => {
  const q = queue(),
    ref = reference({ sourceVersion: 2 })
  await q.record(ref, context)
  const [work] = await q.claim(1)
  if (!work) throw new Error('Expected owned work')
  expect(
    await q.finish(
      { ...work, token: randomUUID() },
      { status: 'completed', outcome: 'applied', observedSourceVersion: 2 },
    ),
  ).toBe(false)
  expect(
    await q.finish(
      { ...work, reference: { ...ref, eventId: randomUUID() } },
      { status: 'completed', outcome: 'applied', observedSourceVersion: 2 },
    ),
  ).toBe(false)
  expect(
    await q.finish(
      { ...work, attempt: work.attempt + 1 },
      { status: 'completed', outcome: 'applied', observedSourceVersion: 2 },
    ),
  ).toBe(false)
  expect(
    await q.finish(
      { ...work, reference: { ...ref, snapshotHash: 'b'.repeat(64) } },
      { status: 'completed', outcome: 'applied', observedSourceVersion: 2 },
    ),
  ).toBe(false)
  expect(
    await rejected(() =>
      q.finish(work, { status: 'completed', outcome: 'obsolete', observedSourceVersion: 1 }),
    ),
  ).toBeInstanceOf(FinancialSourceConflictError)
  expect(await q.claim(1)).toEqual([])
  expect(
    await q.finish(work, { status: 'completed', outcome: 'refreshed', observedSourceVersion: 2 }),
  ).toBe(true)
})

test('an expired lease is recovered with another token and the old executor cannot release the new one', async () => {
  const q = queue(),
    q2 = new DrizzleFinancialSourceNotificationQueue(other.db),
    ref = reference()
  await q.record(ref, context)
  const [work] = await q.claim(1)
  if (!work) throw new Error('Expected owned work')
  // Shorten only this synthetic scheduling lease. No financial clock/proof is modified.
  const [expired] = await connection.sql<{ at: string }[]>`
    update members.financial_notification_sources set updated_at=created_at,lease_until=created_at+interval '1 millisecond'
    where source_id=${ref.source.id} returning lease_until::text as at`
  if (!expired) throw new Error('Expected actual lease timestamp')
  await connection.sql`update members.financial_source_notifications set next_attempt_at=updated_at where event_id=${ref.eventId}`
  expect(
    await q.finish(
      { ...work, leaseUntil: new Date(expired.at).toISOString() },
      { status: 'completed', outcome: 'applied', observedSourceVersion: 1 },
    ),
  ).toBe(false)
  const [replacement] = await q2.claim(1)
  if (!replacement) throw new Error('Expired work was not recovered')
  expect(replacement.token).not.toBe(work.token)
  expect(replacement.attempt).toBe(2)
  expect(await q.finish(work, { status: 'retry', reason: 'PEER_UNAVAILABLE' })).toBe(false)
  expect(
    await q2.finish(replacement, {
      status: 'completed',
      outcome: 'applied',
      observedSourceVersion: 1,
    }),
  ).toBe(true)
})

test('retry and review conserve enumerated reasons, leave no lease, and never mark delivery complete', async () => {
  const q = queue(),
    ref = reference()
  await q.record(ref, context)
  const [work] = await q.claim(1)
  if (!work) throw new Error('Expected owned work')
  expect(await q.finish(work, { status: 'retry', reason: 'BUYER_REQUIRED' })).toBe(true)
  const [stored] = await connection.sql<
    { state: string; last_reason: string; delayed: boolean; completed_at: string | null }[]
  >`
    select state,last_reason,next_attempt_at>updated_at as delayed,completed_at from members.financial_source_notifications where event_id=${ref.eventId}`
  expect(stored).toMatchObject({
    state: 'pending',
    last_reason: 'BUYER_REQUIRED',
    delayed: true,
    completed_at: null,
  })
  expect(await q.claim(1)).toEqual([])
  await connection.sql`update members.financial_source_notifications set next_attempt_at=updated_at where event_id=${ref.eventId}`
  const [retry] = await q.claim(1)
  if (!retry) throw new Error('Expected retry work')
  expect(await q.finish(retry, { status: 'review', reason: 'CONTRACT_CONFLICT' })).toBe(true)
  expect(await q.claim(1)).toEqual([])
  const [reviewed] =
    await connection.sql`select state,last_reason,completed_at from members.financial_source_notifications where event_id=${ref.eventId}`
  expect(reviewed).toMatchObject({
    state: 'review',
    last_reason: 'CONTRACT_CONFLICT',
    completed_at: null,
  })
})

test('SQL guards retain received/completed identity and forbid a foreign pending lease', async () => {
  const q = queue(),
    first = reference(),
    second = reference()
  await q.record(first, context)
  await q.record(second, context)
  expect(
    await sqlRejection(
      connection.sql`update members.financial_source_notifications set snapshot_hash=${'b'.repeat(64)} where event_id=${first.eventId}`,
    ),
  ).toMatchObject({ code: '23514', constraint: 'financial_notification_identity_guard' })
  expect(
    await sqlRejection(
      connection.sql`update members.financial_notification_sources set token=${randomUUID()},event_id=${second.eventId},lease_until=updated_at+interval '40 seconds' where source_id=${first.source.id}`,
    ),
  ).toMatchObject({ code: '23514', constraint: 'financial_notification_source_lease_guard' })
  const work = await q.claim()
  for (const item of work)
    await q.finish(item, {
      status: 'completed',
      outcome: 'applied',
      observedSourceVersion: item.reference.sourceVersion,
    })
  expect(
    await sqlRejection(
      connection.sql`update members.financial_source_notifications set updated_at=updated_at+interval '1 second' where event_id=${first.eventId}`,
    ),
  ).toMatchObject({ code: '23514', constraint: 'financial_notification_identity_guard' })
})

test('invalid limits/owners fail before writing or leasing work', async () => {
  const q = queue()
  for (const limit of [0, -1, 5, 1.5, Number.NaN])
    expect(await rejected(() => q.claim(limit))).toMatchObject({ name: 'ZodError' })
  expect(
    await rejected(() => q.record(reference(), { expectedConsumerId: 'another-peer' })),
  ).toBeInstanceOf(FinancialSourceConflictError)
  expect(await connection.sql`select 1 from members.financial_notification_sources`).toHaveLength(0)
})

test.each([
  'claim',
  'finish',
])('a real SQL failure during %s rolls back both the event and source reservation', async (phase) => {
  const q = queue(),
    ref = reference()
  await q.record(ref, context)
  const [work] = phase === 'finish' ? await q.claim(1) : []
  if (phase === 'finish' && !work) throw new Error('Expected actual owned work')
  await connection.sql`create function members.mp_queue_fail() returns trigger language plpgsql as $$ begin raise exception 'controlled financial queue fault' using errcode='P0001',constraint='mp_queue_injected_fault'; end $$`
  try {
    if (phase === 'claim')
      await connection.sql`create trigger mp_queue_failure before update on members.financial_source_notifications for each row when (new.attempts>old.attempts) execute function members.mp_queue_fail()`
    else
      await connection.sql`create trigger mp_queue_failure before update on members.financial_notification_sources for each row when (old.token is not null and new.token is null) execute function members.mp_queue_fail()`
    const operation = () =>
      work
        ? q.finish(work, { status: 'completed', outcome: 'applied', observedSourceVersion: 1 })
        : q.claim(1)
    expect(await sqlRejection(operation())).toMatchObject({
      code: 'P0001',
      constraint: 'mp_queue_injected_fault',
    })
    const [stored] =
      await connection.sql`select state,attempts,outcome,completed_at from members.financial_source_notifications where event_id=${ref.eventId}`
    expect(stored).toMatchObject({
      state: 'pending',
      attempts: phase === 'claim' ? 0 : 1,
      outcome: null,
      completed_at: null,
    })
    const [owner] =
      await connection.sql`select token,event_id from members.financial_notification_sources where source_id=${ref.source.id}`
    expect(owner?.token).toBe(phase === 'claim' ? null : work?.token)
    expect(owner?.event_id).toBe(phase === 'claim' ? null : ref.eventId)
  } finally {
    if (phase === 'claim')
      await connection.sql`drop trigger if exists mp_queue_failure on members.financial_source_notifications`
    else
      await connection.sql`drop trigger if exists mp_queue_failure on members.financial_notification_sources`
    await connection.sql`drop function members.mp_queue_fail()`
  }
  if (work)
    expect(
      await q.finish(work, { status: 'completed', outcome: 'applied', observedSourceVersion: 1 }),
    ).toBe(true)
  else expect(await q.claim(1)).toHaveLength(1)
})

test('the accepted consumer bound is valid in PostgreSQL up to 1024 ASCII bytes', async () => {
  const ref = reference({ consumerId: 'x'.repeat(1024) })
  expect(await queue().record(ref, { expectedConsumerId: ref.consumerId })).toEqual({
    duplicate: false,
  })
  const [work] = await queue().claim(1)
  expect(work?.reference.consumerId).toBe(ref.consumerId)
  expect(
    await rejected(() =>
      queue().record(reference({ consumerId: 'x'.repeat(1025) }), {
        expectedConsumerId: 'x'.repeat(1025),
      }),
    ),
  ).toBeInstanceOf(FinancialSourceConflictError)
  expect(
    await rejected(() =>
      queue().record(reference({ consumerId: 'é' }), { expectedConsumerId: 'é' }),
    ),
  ).toBeInstanceOf(FinancialSourceConflictError)
})

test('retry delay is persisted, capped, and an exhausted attempt counter becomes review instead of overflowing', async () => {
  const q = queue(),
    ref = reference()
  await q.record(ref, context)
  const [first] = await q.claim(1)
  if (!first) throw new Error('Expected actual owned work')
  await q.finish(first, { status: 'retry', reason: 'PEER_UNAVAILABLE' })
  const [initial] = await connection.sql<
    { delay_ms: number }[]
  >`select (extract(epoch from (next_attempt_at-updated_at))*1000)::int as delay_ms from members.financial_source_notifications where event_id=${ref.eventId}`
  expect(initial?.delay_ms).toBe(1000)
  await connection.sql`update members.financial_source_notifications set attempts=100000,next_attempt_at=updated_at where event_id=${ref.eventId}`
  const [later] = await q.claim(1)
  if (!later) throw new Error('Expected retry work')
  expect(later.attempt).toBe(100001)
  await q.finish(later, { status: 'retry', reason: 'ORIGINAL_REQUIRED' })
  const [capped] = await connection.sql<
    { delay_ms: number }[]
  >`select (extract(epoch from (next_attempt_at-updated_at))*1000)::int as delay_ms from members.financial_source_notifications where event_id=${ref.eventId}`
  expect(capped?.delay_ms).toBe(900000)
  await connection.sql`update members.financial_source_notifications set attempts=2147483647,next_attempt_at=updated_at where event_id=${ref.eventId}`
  expect(await q.claim(1)).toEqual([])
  const [exhausted] =
    await connection.sql`select state,last_reason,next_attempt_at from members.financial_source_notifications where event_id=${ref.eventId}`
  expect(exhausted).toMatchObject({
    state: 'review',
    last_reason: 'ATTEMPT_LIMIT',
    next_attempt_at: null,
  })
})

test('claim remains bounded and source-exclusive with 4096 real pending pointers', async () => {
  // Queue intents are not paid/access fixtures. Seed only actual scheduling rows, using
  // their schema/guards, to measure selection separately from the authenticated ingress.
  const refs = Array.from({ length: 4096 }, () => reference())
  for (let offset = 0; offset < refs.length; offset += 512) {
    const batch = refs.slice(offset, offset + 512)
    await connection.db.insert(financialNotificationSources).values(
      batch.map((ref) => ({
        sourceKind: ref.source.kind,
        sourceId: ref.source.id,
        consumerId: ref.consumerId,
      })),
    )
    await connection.db.insert(financialSourceNotifications).values(
      batch.map((ref) => ({
        eventId: ref.eventId,
        sourceKind: ref.source.kind,
        sourceId: ref.source.id,
        consumerId: ref.consumerId,
        sourceVersion: ref.sourceVersion,
        snapshotHash: ref.snapshotHash,
      })),
    )
  }
  const started = performance.now(),
    work = await queue().claim(4),
    elapsed = Math.round(performance.now() - started)
  console.info(
    `financial-queue: four source-exclusive claims among 4096 pending pointers in ${elapsed}ms`,
  )
  expect(work).toHaveLength(4)
  expect(new Set(work.map((item) => item.reference.source.id)).size).toBe(4)
  expect(
    await connection.sql`select 1 from members.financial_notification_sources where token is not null`,
  ).toHaveLength(4)
  expect(await connection.sql`select 1 from members.entitlements`).toHaveLength(0)
}, 60_000)
