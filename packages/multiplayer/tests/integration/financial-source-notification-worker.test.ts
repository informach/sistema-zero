import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FinancialSourceReference } from '@sistemazero/core/commerce'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { FinancialSourceNotificationWorker } from '../../../members/src/application/grant-entitlement/financial-source-notification.worker'
import type { FulfilledFinancialSourceResult } from '../../../members/src/application/grant-entitlement/reconcile-fulfilled-financial-source.service'
import {
  FinancialAccountInactiveError,
  FinancialFinancingRequiredError,
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../../members/src/domain/entitlement/financial-source.errors'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceNotificationQueue } from '../../../members/src/infrastructure/persistence/drizzle/financial-source-notification-queue.repository'
import { financialPurchaseGrantFixture } from '../../../members/tests/fixtures/financial-purchase-grant'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig, OWNED_RIG_CLEANUP_TIMEOUT_MS } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>
const workers: FinancialSourceNotificationWorker[] = []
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
    await Promise.all(workers.map((worker) => worker.stop()))
    await Promise.all([connection?.close(), other?.close()])
  } finally {
    await rig?.dispose()
  }
}, OWNED_RIG_CLEANUP_TIMEOUT_MS)
beforeEach(async () => {
  await Promise.all(workers.splice(0).map((worker) => worker.stop()))
  await connection.sql.begin(async (tx) => {
    await tx`update members.financial_notification_sources set token=null,event_id=null,lease_until=null`
    await tx`delete from members.financial_source_notifications`
    await tx`delete from members.financial_notification_sources`
  })
})
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
const context = { expectedConsumerId: 'authenticated-worker-owner' }
function reference(overrides: Partial<FinancialSourceReference> = {}): FinancialSourceReference {
  return {
    version: 1,
    eventId: randomUUID(),
    source: { kind: 'payment', id: randomUUID() },
    consumerId: context.expectedConsumerId,
    sourceVersion: 1,
    snapshotHash: 'b'.repeat(64),
    ...overrides,
  }
}
const queue = (db = connection) => new DrizzleFinancialSourceNotificationQueue(db.db)
function worker(...args: ConstructorParameters<typeof FinancialSourceNotificationWorker>) {
  const value = new FinancialSourceNotificationWorker(...args)
  workers.push(value)
  return value
}
async function row(ref: FinancialSourceReference) {
  const [value] = await connection.sql`
    select state,attempts,last_reason,outcome,observed_source_version::int as observed
    from members.financial_source_notifications where event_id=${ref.eventId}`
  if (!value) throw new Error('Missing owned test notification')
  return value
}
async function retryNow(ref: FinancialSourceReference) {
  await connection.sql`
    update members.financial_source_notifications set next_attempt_at=updated_at where event_id=${ref.eventId}`
}

test('two workers process independent sources in parallel, share a bounded batch and never hold SQL during RPC', async () => {
  const q = queue(),
    q2 = queue(other),
    gate = deferred<void>(),
    entered = deferred<void>()
  const refs = Array.from({ length: 8 }, () => reference())
  for (const ref of refs) await q.record(ref, context)
  let active = 0,
    peak = 0
  const seen = new Set<string>()
  const processor = {
    async execute(
      input: unknown,
      trusted: { expectedConsumerId: string; signal?: AbortSignal },
    ): Promise<FulfilledFinancialSourceResult> {
      const ref = (input as { reference: FinancialSourceReference }).reference
      expect(trusted.expectedConsumerId).toBe(context.expectedConsumerId)
      expect(trusted.signal?.aborted).toBe(false)
      // These one-connection pools would block if either worker held an SQL transaction.
      await Promise.all([connection.sql`select 1`, other.sql`select 1`])
      expect(seen.has(ref.source.id)).toBe(false)
      seen.add(ref.source.id)
      peak = Math.max(peak, ++active)
      if (active === 8) entered.resolve()
      await gate.promise
      --active
      return { status: 'applied', sourceVersion: ref.sourceVersion + 1 }
    },
  }
  const a = worker(q, processor),
    b = worker(q2, processor)
  const first = a.runOnce()
  expect(a.runOnce()).toBe(first)
  const second = b.runOnce()
  await entered.promise
  expect(peak).toBe(8)
  expect(await q.claim()).toEqual([])
  gate.resolve()
  expect(await Promise.all([first, second])).toEqual([4, 4])
  for (const ref of refs)
    expect(await row(ref)).toMatchObject({ state: 'completed', attempts: 1, observed: 2 })
  expect(await a.runOnce()).toBe(0)
})

test('a newer source event received during work is processed only after the first durable reservation ends', async () => {
  const q = queue(),
    old = reference(),
    gate = deferred<void>(),
    entered = deferred<void>()
  await q.record(old, context)
  const next = reference({ source: old.source, sourceVersion: 2 })
  const a = worker(q, {
    async execute() {
      entered.resolve()
      await gate.promise
      return { status: 'refreshed', sourceVersion: 1 }
    },
  })
  const first = a.runOnce()
  await entered.promise
  await q.record(next, context)
  const b = worker(queue(other), {
    async execute() {
      return { status: 'applied', sourceVersion: 2 }
    },
  })
  expect(await b.runOnce()).toBe(0)
  gate.resolve()
  expect(await first).toBe(1)
  expect(await b.runOnce()).toBe(1)
  expect(await row(old)).toMatchObject({ state: 'completed', observed: 1 })
  expect(await row(next)).toMatchObject({ state: 'completed', observed: 2 })
})

test('recovery, first delivery, account inactivity and unqualified financing remain durable pending work', async () => {
  const gift = financialPurchaseGrantFixture(),
    q = queue()
  const cases: { result?: FulfilledFinancialSourceResult; error?: Error; reason: string }[] = [
    ...(['original-required', 'source-binding-required', 'buyer-required'] as const).map(
      (reason) => ({
        result: { status: 'recovery-required' as const, reason, reference: reference() },
        reason: reason.toUpperCase().replaceAll('-', '_'),
      }),
    ),
    {
      result: {
        status: 'first-delivery-required',
        original: {
          version: 1,
          status: 'resolved',
          accountId: gift.userId,
          receipt: gift.financialPurchase,
        },
      },
      reason: 'FIRST_DELIVERY_REQUIRED',
    },
    { error: new FinancialAccountInactiveError(), reason: 'ACCOUNT_INACTIVE' },
    { error: new FinancialFinancingRequiredError(), reason: 'FINANCING_REQUIRED' },
    { error: new FinancialSourceUnavailableError(), reason: 'PEER_UNAVAILABLE' },
  ]
  for (const item of cases) {
    const ref = reference()
    await q.record(ref, context)
    const value = worker(q, {
      async execute() {
        if (item.error) throw item.error
        return item.result!
      },
    })
    expect(await value.runOnce()).toBe(1)
    expect(await row(ref)).toMatchObject({
      state: 'pending',
      attempts: 1,
      last_reason: item.reason,
      outcome: null,
    })
  }
  expect(await connection.sql`select 1 from members.entitlements`).toHaveLength(0)
})

test('contract conflicts require review, arbitrary peer errors are redacted retries, and telemetry cannot break processing', async () => {
  const q = queue(),
    conflict = reference(),
    temporary = reference(),
    reports: string[] = []
  await q.record(conflict, context)
  await q.record(temporary, context)
  const value = worker(
    q,
    {
      async execute(input) {
        if (
          (input as { reference: FinancialSourceReference }).reference.eventId === conflict.eventId
        )
          throw new FinancialSourceConflictError()
        throw new Error('private customer contact and secret provider response')
      },
    },
    (code) => {
      reports.push(code)
      throw new Error('broken telemetry')
    },
  )
  expect(await value.runOnce()).toBe(2)
  expect(await row(conflict)).toMatchObject({ state: 'review', last_reason: 'CONTRACT_CONFLICT' })
  expect(await row(temporary)).toMatchObject({ state: 'pending', last_reason: 'PEER_UNAVAILABLE' })
  expect(reports).toEqual(['WORK_REJECTED', 'WORK_REJECTED'])
  expect(JSON.stringify(await row(temporary))).not.toContain('private customer')
})

test('a non-cooperative processor is bounded, its late success is ignored, and another worker resumes the real pending row', async () => {
  const ref = reference(),
    q = queue(),
    late = deferred<FulfilledFinancialSourceResult>()
  await q.record(ref, context)
  let signal: AbortSignal | undefined
  const value = worker(
    q,
    {
      execute(_input, trusted) {
        signal = trusted.signal
        return late.promise
      },
    },
    undefined,
    { workTimeoutMs: 30 },
  )
  const at = Date.now()
  expect(await value.runOnce()).toBe(1)
  expect(Date.now() - at).toBeLessThan(2000)
  expect(signal?.aborted).toBe(true)
  expect(await row(ref)).toMatchObject({
    state: 'pending',
    attempts: 1,
    last_reason: 'PEER_UNAVAILABLE',
  })
  await retryNow(ref)
  const replacement = worker(queue(other), {
    async execute() {
      return { status: 'applied', sourceVersion: 2 }
    },
  })
  expect(await replacement.runOnce()).toBe(1)
  late.resolve({ status: 'applied', sourceVersion: 1 })
  await late.promise
  await Promise.resolve()
  expect(await row(ref)).toMatchObject({ state: 'completed', attempts: 2, observed: 2 })
})

test('stop aborts outstanding work, waits for its durable retry, and forbids restart or a late ack', async () => {
  const ref = reference(),
    q = queue(),
    entered = deferred<void>(),
    late = deferred<FulfilledFinancialSourceResult>()
  await q.record(ref, context)
  const value = worker(q, {
    execute(_input, trusted) {
      trusted.signal?.addEventListener('abort', () => expect(trusted.signal?.aborted).toBe(true))
      entered.resolve()
      return late.promise
    },
  })
  const running = value.runOnce()
  await entered.promise
  await value.stop()
  expect(await running).toBe(1)
  expect(await row(ref)).toMatchObject({ state: 'pending', last_reason: 'PEER_UNAVAILABLE' })
  expect(await value.runOnce()).toBe(0)
  value.start()
  late.resolve({ status: 'applied', sourceVersion: 1 })
  await late.promise
  expect(await row(ref)).toMatchObject({ state: 'pending', attempts: 1 })
})

test('the polling lifecycle starts once and stops without scheduling further claims', async () => {
  const ref = reference(),
    q = queue(),
    entered = deferred<void>()
  await q.record(ref, context)
  let calls = 0
  const value = worker(
    q,
    {
      async execute() {
        ++calls
        entered.resolve()
        return { status: 'obsolete', sourceVersion: 2 }
      },
    },
    undefined,
    { pollIntervalMs: 10 },
  )
  value.start()
  value.start()
  await entered.promise
  const until = Date.now() + 2000
  while ((await row(ref)).state !== 'completed') {
    if (Date.now() >= until) throw new Error('The owned worker did not acknowledge its SQL row')
    await Bun.sleep(5)
  }
  await value.stop()
  expect(calls).toBe(1)
  expect(await row(ref)).toMatchObject({ state: 'completed', observed: 2, outcome: 'obsolete' })
  expect(await value.runOnce()).toBe(0)
})

test('processor mutations cannot retarget the durable acknowledgement or its authenticated owner', async () => {
  const ref = reference(),
    q = queue()
  await q.record(ref, context)
  const value = worker(q, {
    async execute(input, trusted) {
      ;(input as { reference: FinancialSourceReference }).reference.consumerId = 'mutated-body'
      trusted.expectedConsumerId = 'mutated-context'
      return { status: 'account-deleted', sourceVersion: 3 }
    },
  })
  expect(await value.runOnce()).toBe(1)
  expect(await row(ref)).toMatchObject({
    state: 'completed',
    observed: 3,
    outcome: 'account-deleted',
  })
  expect(
    await connection.sql`select consumer_id from members.financial_notification_sources`,
  ).toMatchObject([{ consumer_id: context.expectedConsumerId }])
})

test('a failed queue confirmation never fabricates completion and a later lease holder can retry', async () => {
  const ref = reference(),
    q = queue(),
    reports: string[] = []
  await q.record(ref, context)
  // Inject a real SQL failure at the acknowledgement boundary. The claimed row survives.
  await connection.sql`create function members.mp_worker_test_fault() returns trigger language plpgsql as $$
    begin if NEW.state='completed' then raise exception 'owned test failure'; end if; return NEW; end $$`
  await connection.sql`create trigger mp_worker_test_fault before update on members.financial_source_notifications for each row execute function members.mp_worker_test_fault()`
  try {
    const value = worker(
      q,
      {
        async execute() {
          return { status: 'applied', sourceVersion: 1 }
        },
      },
      (code) => reports.push(code),
    )
    expect(await value.runOnce()).toBe(1)
    expect(await row(ref)).toMatchObject({ state: 'pending', attempts: 1, outcome: null })
    expect(reports).toEqual(['COMPLETION_UNAVAILABLE'])
  } finally {
    await connection.sql`drop trigger mp_worker_test_fault on members.financial_source_notifications`
    await connection.sql`drop function members.mp_worker_test_fault()`
  }
  // Expire only the scheduling reservation, never the financial observation.
  await connection.sql`update members.financial_notification_sources set updated_at=created_at, lease_until=created_at+interval '1 millisecond' where source_id=${ref.source.id}`
  await retryNow(ref)
  expect(
    await worker(queue(other), {
      async execute() {
        return { status: 'refreshed', sourceVersion: 1 }
      },
    }).runOnce(),
  ).toBe(1)
  expect(await row(ref)).toMatchObject({ state: 'completed', attempts: 2 })
})

test('invalid processor versions cannot acknowledge the notified newer version', async () => {
  const ref = reference({ sourceVersion: 3 }),
    q = queue()
  await q.record(ref, context)
  const value = worker(q, {
    async execute() {
      return { status: 'applied', sourceVersion: 2 }
    },
  })
  expect(await value.runOnce()).toBe(1)
  expect(await row(ref)).toMatchObject({
    state: 'review',
    last_reason: 'CONTRACT_CONFLICT',
    outcome: null,
  })
})

test('configuration deadlines and batch bounds are validated before any claim', () => {
  for (const options of [{ workTimeoutMs: 0 }, { workTimeoutMs: 65001 }, { pollIntervalMs: 0 }])
    expect(() =>
      worker(
        queue(),
        {
          async execute() {
            throw new Error('unused')
          },
        },
        undefined,
        options,
      ),
    ).toThrow()
})

test('stop while a real claim is returning persists a retry without starting a processor', async () => {
  const q = queue(),
    ref = reference(),
    claimed = deferred<void>(),
    release = deferred<void>()
  await q.record(ref, context)
  let calls = 0
  const value = worker(
    {
      record: q.record.bind(q),
      finish: q.finish.bind(q),
      async claim(limit) {
        const work = await q.claim(limit)
        claimed.resolve()
        await release.promise
        return work
      },
    },
    {
      async execute() {
        ++calls
        return { status: 'applied', sourceVersion: 1 }
      },
    },
  )
  const running = value.runOnce()
  await claimed.promise
  const stopped = value.stop()
  release.resolve()
  await stopped
  expect(await running).toBe(1)
  expect(calls).toBe(0)
  expect(await row(ref)).toMatchObject({ state: 'pending', last_reason: 'PEER_UNAVAILABLE' })
})

test('polling recovers from a real SQL claim failure without duplicating the attempt', async () => {
  const q = queue(),
    ref = reference(),
    reported = deferred<void>()
  await q.record(ref, context)
  await connection.sql`create function members.mp_claim_test_fault() returns trigger language plpgsql as $$
    begin if NEW.token is not null then raise exception 'owned claim failure'; end if; return NEW; end $$`
  await connection.sql`create trigger mp_claim_test_fault before update on members.financial_notification_sources for each row execute function members.mp_claim_test_fault()`
  const value = worker(
    q,
    {
      async execute() {
        return { status: 'applied', sourceVersion: 1 }
      },
    },
    (code) => {
      if (code === 'QUEUE_UNAVAILABLE') reported.resolve()
    },
    { pollIntervalMs: 10 },
  )
  value.start()
  try {
    await reported.promise
    expect(await row(ref)).toMatchObject({ state: 'pending', attempts: 0 })
  } finally {
    await connection.sql`drop trigger mp_claim_test_fault on members.financial_notification_sources`
    await connection.sql`drop function members.mp_claim_test_fault()`
  }
  const until = Date.now() + 2000
  while ((await row(ref)).state !== 'completed') {
    if (Date.now() >= until) throw new Error('The owned worker did not resume its claim')
    await Bun.sleep(5)
  }
  await value.stop()
  expect(await row(ref)).toMatchObject({ state: 'completed', attempts: 1 })
})

test('a rejected real claim does not prevent shutdown from settling before SQL resources close', async () => {
  const q = queue(),
    ref = reference(),
    claimed = deferred<void>(),
    release = deferred<void>()
  await q.record(ref, context)
  const value = worker(
    {
      record: q.record.bind(q),
      finish: q.finish.bind(q),
      async claim(limit) {
        await q.claim(limit)
        claimed.resolve()
        await release.promise
        // The claim committed, but its acknowledgement was lost. Its durable lease is retained.
        throw new Error('controlled lost claim response')
      },
    },
    {
      async execute() {
        throw new Error('No processor can run without receiving a claim')
      },
    },
  )
  const running = value.runOnce()
  const rejected = running.catch(() => 'rejected')
  await claimed.promise
  const stop = value.stop()
  release.resolve()
  await stop
  expect(await rejected).toBe('rejected')
  expect(await row(ref)).toMatchObject({ state: 'pending', attempts: 1, outcome: null })
  expect(await value.runOnce()).toBe(0)
})
