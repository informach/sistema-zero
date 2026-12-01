import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProviderNotificationQueue } from '../../src/infrastructure/persistence/drizzle/provider-notification-queue.repository'

const environment = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env)
  : null

describe.skipIf(!environment)('durable provider receipts: owned PostgreSQL', () => {
  let conn: DbConnection
  let other: DbConnection
  let queue: DrizzleProviderNotificationQueue
  let competing: DrizzleProviderNotificationQueue
  beforeAll(async () => {
    if (!environment) throw new Error('Disposable database required')
    conn = createDbConnection(environment.databaseUrl)
    other = createDbConnection(environment.databaseUrl)
    await migrate(conn.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    queue = new DrizzleProviderNotificationQueue(conn.db)
    competing = new DrizzleProviderNotificationQueue(other.db)
  })
  afterAll(async () => {
    await other?.close()
    await conn?.close()
  })
  beforeEach(async () => {
    await conn.sql`truncate payments.provider_notification_requests`
  })

  test('receipt survives a new repository and is claimed only once', async () => {
    await queue.enqueue('receipt-1')
    const [first, second] = await Promise.all([queue.claim(1, 60_000), competing.claim(1, 60_000)])
    expect(first.length + second.length).toBe(1)
    const lease = [...first, ...second][0]!
    expect(lease.requestedVersion).toBe(1n)
    expect(await competing.finish(lease, { kind: 'COMPLETE' })).toBe(true)
    expect(await queue.claim(1, 60_000)).toEqual([])
  })

  test('Pix batch is durable, typed, deduplicated per arrival and isolated from tokens', async () => {
    const txid = '4edf0c0921fd4483868e4cb3a81db922'
    await queue.enqueue(txid)
    await queue.enqueuePix([txid, txid])
    const leases = await competing.claim(10, 60_000)
    expect(leases).toHaveLength(2)
    const pix = leases.find((row) => row.kind === 'PIX')
    const token = leases.find((row) => row.kind === 'TOKEN')
    expect(pix).toMatchObject({ kind: 'PIX', txid, token: null, requestedVersion: 1n })
    expect(token).toMatchObject({ kind: 'TOKEN', token: txid, txid: null, requestedVersion: 1n })
    if (!pix || !token) throw new Error('Missing typed receipts')
    expect(await queue.finish({ ...pix, id: token.id }, { kind: 'COMPLETE' })).toBe(false)
    await queue.enqueuePix([txid])
    expect(await competing.finish(pix, { kind: 'COMPLETE' })).toBe(true)
    expect((await queue.claim(1, 60_000))[0]).toMatchObject({ kind: 'PIX', requestedVersion: 2n })
  })

  test('invalid Pix batches never persist a prefix; SQL rejects a mixed target', async () => {
    const txid = '4edf0c0921fd4483868e4cb3a81db922'
    for (const batch of [[], [txid, 'bad/txid'], Array.from({ length: 101 }, () => txid)]) {
      let failure: unknown
      try {
        await queue.enqueuePix(batch)
      } catch (error) {
        failure = error
      }
      expect(failure).toBeDefined()
    }
    expect(
      (await conn.sql`select count(*)::int count from payments.provider_notification_requests`)[0]
        ?.count,
    ).toBe(0)
    await queue.enqueuePix([txid])
    for (const fragment of [
      "target_kind = 'OTHER'",
      "token = 'also-a-token'",
      'pix_txid = null',
      "pix_txid = 'bad/txid'",
      "target_kind = 'TOKEN'",
    ]) {
      let failure: unknown
      try {
        await conn.sql.unsafe(`update payments.provider_notification_requests set ${fragment}`)
      } catch (error) {
        failure = error
      }
      expect(failure).toBeDefined()
    }
  })

  test.each([
    'COMPLETE',
    'RETRY',
    'REVIEW',
  ] as const)('two Pix readers and a later arrival preserve the next generation after %s', async (kind) => {
    const txids = ['4edf0c0921fd4483868e4cb3a81db922', '5edf0c0921fd4483868e4cb3a81db922']
    await queue.enqueuePix(txids)
    const batches = await Promise.all([queue.claim(2, 60_000), competing.claim(2, 60_000)])
    const leases = batches.flat()
    expect(leases).toHaveLength(2)
    expect(new Set(leases.map((row) => row.id)).size).toBe(2)
    const first = leases[0]
    if (first?.kind !== 'PIX') throw new Error('Expected Pix lease')
    await competing.enqueuePix([first.txid])
    expect(await queue.renew(first, 60_000)).toBe(true)
    expect(
      await queue.finish(first, kind === 'COMPLETE' ? { kind } : { kind, reason: 'LOCAL_FAILURE' }),
    ).toBe(true)
    const [next] = await competing.claim(1, 60_000)
    expect(next).toMatchObject({ kind: 'PIX', txid: first.txid, requestedVersion: 2n })
    expect(next?.leaseId).not.toBe(first.leaseId)
    expect(await queue.finish(first, { kind: 'COMPLETE' })).toBe(false)
  })

  test('a SQL failure in one Pix row rolls the entire batch back', async () => {
    const a = '4edf0c0921fd4483868e4cb3a81db922',
      b = '5edf0c0921fd4483868e4cb3a81db922'
    await conn.sql`create function payments.controlled_pix_receipt_failure() returns trigger language plpgsql as $$
      begin if new.pix_txid like '5%' then raise exception 'controlled receipt failure'; end if; return new; end $$`
    await conn.sql`create trigger controlled_pix_receipt_failure before insert on payments.provider_notification_requests
      for each row execute function payments.controlled_pix_receipt_failure()`
    try {
      let failure: unknown
      try {
        await queue.enqueuePix([a, b])
      } catch (error) {
        failure = error
      }
      expect(failure).toBeDefined()
      expect(
        (await conn.sql`select count(*)::int count from payments.provider_notification_requests`)[0]
          ?.count,
      ).toBe(0)
    } finally {
      await conn.sql`drop trigger controlled_pix_receipt_failure on payments.provider_notification_requests`
      await conn.sql`drop function payments.controlled_pix_receipt_failure()`
    }
  })

  test.each([
    'COMPLETE',
    'RETRY',
    'REVIEW',
  ] as const)('new receipt during %s remains due', async (kind) => {
    await queue.enqueue('same-token')
    const [lease] = await queue.claim(1, 60_000)
    await competing.enqueue('same-token')
    expect(await queue.renew(lease!, 60_000)).toBe(true)
    expect(
      await queue.finish(
        lease!,
        kind === 'COMPLETE' ? { kind } : { kind, reason: 'LOCAL_FAILURE' },
      ),
    ).toBe(true)
    const [next] = await competing.claim(1, 60_000)
    expect(next?.requestedVersion).toBe(2n)
    expect(next?.leaseId).not.toBe(lease!.leaseId)
    const [row] =
      await conn.sql`select completed_version from payments.provider_notification_requests`
    expect(row!.completed_version).toBe(kind === 'COMPLETE' ? 1n : 0n)
  })

  test('expired owner cannot renew or acknowledge after crash; new owner resumes', async () => {
    await queue.enqueue('interrupted-after-get')
    const [old] = await queue.claim(1, 60_000)
    await conn.sql`update payments.provider_notification_requests set lease_until = clock_timestamp() - interval '1 second'`
    expect(await queue.renew(old!, 60_000)).toBe(false)
    expect(await queue.finish(old!, { kind: 'COMPLETE' })).toBe(false)
    const [next] = await competing.claim(1, 60_000)
    expect(next?.id).toBe(old!.id)
    expect(next?.leaseId).not.toBe(old!.leaseId)
    expect(await queue.finish(old!, { kind: 'COMPLETE' })).toBe(false)
    expect(await competing.finish(next!, { kind: 'COMPLETE' })).toBe(true)
  })

  test('persisted claimed generation and per-row UUID reject forged or mixed leases', async () => {
    await queue.enqueue('one')
    await queue.enqueue('two')
    const leases = await queue.claim(2, 60_000)
    expect(new Set(leases.map((l) => l.leaseId)).size).toBe(2)
    const first = leases[0]!,
      second = leases[1]!
    if (first.kind !== 'TOKEN' || second.kind !== 'TOKEN') throw new Error('Expected token leases')
    await queue.enqueue(first.token)
    expect(await queue.finish({ ...first, requestedVersion: 2n }, { kind: 'COMPLETE' })).toBe(false)
    expect(await queue.renew({ ...first, requestedVersion: 2n }, 60_000)).toBe(false)
    expect(
      await queue.finish({ ...first, id: second.id, token: second.token }, { kind: 'COMPLETE' }),
    ).toBe(false)
    // DTO expiry is only a presentation value. Renewal and finish use the current SQL lease.
    expect(await queue.renew({ ...first, leaseUntil: new Date(0) }, 60_000)).toBe(true)
    expect(await queue.finish({ ...first, leaseUntil: new Date(0) }, { kind: 'COMPLETE' })).toBe(
      true,
    )
  })

  test('retry has bounded backoff; review waits for a fresh receipt; completed tokens reopen', async () => {
    await queue.enqueue('retry')
    const [lease] = await queue.claim(1, 60_000)
    expect(await queue.finish(lease!, { kind: 'RETRY', reason: 'EVENT_BUSY' })).toBe(true)
    expect(await queue.claim(1, 60_000)).toEqual([])
    const [row] =
      await conn.sql`select extract(epoch from (next_attempt_at-last_finished_at))::float delay from payments.provider_notification_requests`
    expect(row!.delay).toBeGreaterThanOrEqual(1.9)
    expect(row!.delay).toBeLessThanOrEqual(2.1)
    await queue.enqueue('retry')
    const [review] = await queue.claim(1, 60_000)
    await queue.finish(review!, { kind: 'REVIEW', reason: 'PROVIDER_EVIDENCE_INVALID' })
    expect(await queue.claim(1, 60_000)).toEqual([])
    await queue.enqueue('retry')
    const [final] = await queue.claim(1, 60_000)
    await queue.finish(final!, { kind: 'COMPLETE' })
    await queue.enqueue('retry')
    expect((await queue.claim(1, 60_000))[0]?.requestedVersion).toBe(4n)
  })

  test('concurrent batches never overlap and do not hold locks during provider work', async () => {
    for (let i = 0; i < 5; i++) await queue.enqueue(`batch-${i}`)
    const batches = await Promise.all([queue.claim(3, 60_000), competing.claim(3, 60_000)])
    expect(batches.flat()).toHaveLength(5)
    expect(new Set(batches.flat().map((l) => l.id)).size).toBe(5)
    // An independent connection can update while all read leases remain live.
    const first = batches[0][0]!
    if (first.kind !== 'TOKEN') throw new Error('Expected token lease')
    await competing.enqueue(first.token)
    expect(await queue.renew(batches[0][0]!, 60_000)).toBe(true)
  })

  test('provider ownership and retention preserve all unresolved or newly received work', async () => {
    await queue.enqueue('complete')
    await queue.enqueue('review')
    await queue.enqueue('pending')
    const leases = await queue.claim(3, 60_000)
    for (const lease of leases) {
      if (lease.token === 'complete') await queue.finish(lease, { kind: 'COMPLETE' })
      if (lease.token === 'review')
        await queue.finish(lease, { kind: 'REVIEW', reason: 'SOURCE_MISSING' })
    }
    const foreign = new DrizzleProviderNotificationQueue(other.db, 'OTHER')
    expect(
      await foreign.finish(leases.find((l) => l.token === 'pending')!, { kind: 'COMPLETE' }),
    ).toBe(false)
    expect(await foreign.cleanup(new Date(Date.now() + 60_000))).toBe(0)
    expect(await queue.cleanup(new Date(Date.now() + 60_000))).toBe(1)
    const [remaining] =
      await conn.sql`select count(*)::int n from payments.provider_notification_requests`
    expect(remaining!.n).toBe(2)
    expect(await queue.cleanup(new Date(Date.now() + 60_000))).toBe(0)
  })

  test('application and database reject invalid receipts or partial lease states', async () => {
    for (const token of ['', 'bad/token', 'a'.repeat(257)])
      await expect(queue.enqueue(token)).rejects.toThrow()
    await queue.enqueue('valid')
    for (const fragment of [
      'lease_id = gen_random_uuid()',
      'completed_version = 2',
      'requested_version = 0',
      "last_reason = 'LOCAL_FAILURE'",
      "last_outcome = 'REVIEW'",
      "last_outcome = 'INVALID'",
      "next_attempt_at = 'infinity'",
      'attempts = -1',
      "token = 'invalid/token'",
    ]) {
      let rejected = false
      try {
        await conn.sql.unsafe(`update payments.provider_notification_requests set ${fragment}`)
      } catch {
        rejected = true
      }
      expect(rejected).toBe(true)
    }
    const [lease] = await queue.claim(1, 60_000)
    // Runtime input may come from a process boundary even though TS narrows this union.
    await expect(
      queue.finish(lease!, JSON.parse('{"kind":"REVIEW","reason":"raw-secret"}')),
    ).rejects.toThrow()
    await expect(queue.claim(101, 60_000)).rejects.toThrow()
    await expect(queue.renew(lease!, 0)).rejects.toThrow()
  })
})
