import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { Customer } from '../../src/domain/value-objects/customer'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleProviderNotificationQueue } from '../../src/infrastructure/persistence/drizzle/provider-notification-queue.repository'
import { DrizzleProviderOperationsRepository } from '../../src/infrastructure/persistence/drizzle/provider-operations.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'

const environment = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env)
  : null
const actorId = '550e8400-e29b-41d4-a716-446655440000'
async function failure(work: PromiseLike<unknown>): Promise<unknown> {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}
describe.skipIf(!environment)(
  'creation diagnostics and audited read requests: owned PostgreSQL',
  () => {
    let conn: DbConnection,
      other: DbConnection,
      ops: DrizzleProviderOperationsRepository,
      competing: DrizzleProviderOperationsRepository,
      queue: DrizzleProviderNotificationQueue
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
      ops = new DrizzleProviderOperationsRepository(conn.db)
      competing = new DrizzleProviderOperationsRepository(other.db)
      queue = new DrizzleProviderNotificationQueue(conn.db)
    })
    afterAll(async () => {
      await other?.close()
      await conn?.close()
    })
    beforeEach(async () => {
      await conn.sql`truncate payments.provider_notification_recheck_audit,payments.provider_notification_requests,
      payments.entitlement_source_heads,payments.entitlement_source_snapshots,payments.payments,payments.subscriptions,payments.outbox restart identity cascade`
    })
    async function receipt(token = 'private-provider-token') {
      await queue.enqueue(token)
      const [row] =
        await conn.sql`select id,requested_version,last_received_at from payments.provider_notification_requests where token=${token}`
      return {
        id: row!.id as string,
        version: (row!.requested_version as bigint).toString(),
        receivedAt: row!.last_received_at as Date,
      }
    }
    const request = (id: string, expectedVersion = '1', requestId = crypto.randomUUID()) => ({
      receiptId: id,
      expectedVersion,
      requestId,
      actorId,
    })

    test('lists only actual uncertain executions with explicit fields and no customer/hash/token', async () => {
      const shared = {
        consumerId: 'funnel',
        amount: Money.fromCents(2700),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        customer: Customer.create({
          name: 'Controlled buyer',
          email: 'private-buyer@example.invalid',
          document: '52998224725',
        }),
        metadata: { privateField: 'private-metadata' },
      }
      const payment = PaymentAggregate.create({ ...shared, method: PaymentMethod.pix() })
      payment.prepareProviderCreation('SYNC', 'private-original-request-hash')
      const paymentRepo = new DrizzlePaymentRepository(conn.db)
      await paymentRepo.save(payment)
      const storedPayment = (await paymentRepo.findById(payment.id))!
      storedPayment.startProviderCreation(crypto.randomUUID(), new Date('2020-01-01T00:00:00.000Z'))
      await paymentRepo.save(storedPayment)
      const subscription = SubscriptionAggregate.create({
        ...shared,
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        providerPlanId: 'controlled-plan',
        intervalMonths: 1,
        card: { brand: 'visa', last4: '4242' },
      })
      subscription.prepareProviderCreation('SYNC', 'private-original-request-hash')
      const subscriptionRepo = new DrizzleSubscriptionRepository(conn.db)
      await subscriptionRepo.save(subscription)
      const storedSubscription = (await subscriptionRepo.findById(subscription.id))!
      storedSubscription.startProviderCreation(
        crypto.randomUUID(),
        new Date('2020-01-01T00:00:00.000Z'),
      )
      await subscriptionRepo.save(storedSubscription)
      const uncertainSubscription = (await subscriptionRepo.findById(subscription.id))!
      uncertainSubscription.markProviderCreationUnknown()
      await subscriptionRepo.save(uncertainSubscription)
      const pending = PaymentAggregate.create({
        ...shared,
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        method: PaymentMethod.pix(),
      })
      pending.prepareProviderCreation('SYNC', 'private-hash')
      await new DrizzlePaymentRepository(conn.db).save(pending)
      const first = await ops.list({ kind: 'CREATION', limit: 1, offset: 0 }),
        second = await ops.list({ kind: 'CREATION', limit: 1, offset: 1 })
      expect(first.total).toBe(2)
      expect(second.total).toBe(2)
      const items = [...first.items, ...second.items]
      expect(new Set(items.map((i) => i.id)).size).toBe(2)
      expect(new Set(items.map((i) => i.kind))).toEqual(new Set(['PAYMENT', 'SUBSCRIPTION']))
      expect(items.map((i) => i.state).sort()).toEqual(['EXECUTING', 'UNKNOWN'])
      for (const item of items) {
        expect(item).toMatchObject({
          externalId: null,
          lastReadAttemptAt: null,
          startedAt: '2020-01-01T00:00:00.000Z',
        })
        expect(JSON.stringify(item)).not.toContain('private-')
      }
      expect(await ops.list({ kind: 'CREATION', limit: 1, offset: 2 })).toMatchObject({
        items: [],
        total: 2,
      })
    })

    test('notification page distinguishes pending, processing and review; completed/foreign receipts are absent', async () => {
      await receipt('pending-private')
      await receipt('working-private')
      await receipt('review-private')
      await receipt('complete-private')
      const leases = await queue.claim(4, 60_000)
      for (const lease of leases) {
        if (lease.token === 'pending-private')
          await queue.finish(lease, { kind: 'RETRY', reason: 'EVENT_BUSY' })
        if (lease.token === 'review-private')
          await queue.finish(lease, { kind: 'REVIEW', reason: 'SOURCE_MISSING' })
        if (lease.token === 'complete-private') await queue.finish(lease, { kind: 'COMPLETE' })
      }
      await new DrizzleProviderNotificationQueue(conn.db, 'OTHER').enqueue('other-private')
      const page = await ops.list({ kind: 'NOTIFICATION', limit: 20, offset: 0 })
      expect(page.total).toBe(3)
      expect(page.items.map((i) => i.state).sort()).toEqual(['PENDING', 'PROCESSING', 'REVIEW'])
      expect(JSON.stringify(page)).not.toContain('private')
      expect(
        page.items.every(
          (i) =>
            i.kind === 'NOTIFICATION' && i.requestedVersion === '1' && i.completedVersion === '0',
        ),
      ).toBe(true)
      const first = await ops.list({ kind: 'NOTIFICATION', limit: 1, offset: 0 }),
        second = await ops.list({ kind: 'NOTIFICATION', limit: 1, offset: 1 })
      expect(first.items[0]!.id).not.toBe(second.items[0]!.id)
    })

    test('read request and permanent actor audit commit together without inventing a bank receipt or financial changes', async () => {
      const row = await receipt()
      const [lease] = await queue.claim(1, 60_000)
      await queue.finish(lease!, { kind: 'REVIEW', reason: 'PROVIDER_EVIDENCE_INVALID' })
      const input = request(row.id)
      expect(await ops.requestNotificationRecheck(input)).toEqual({
        receiptId: row.id,
        requestedVersion: '2',
      })
      const [stored] =
        await conn.sql`select * from payments.provider_notification_requests where id=${row.id}`
      expect(stored!.last_received_at).toEqual(row.receivedAt)
      const [audit] =
        await conn.sql`select actor_id,request_id,receipt_id,expected_version,requested_version from payments.provider_notification_recheck_audit`
      expect(audit).toMatchObject({
        actor_id: actorId,
        request_id: input.requestId,
        receipt_id: row.id,
        expected_version: 1n,
        requested_version: 2n,
      })
      const [next] = await queue.claim(1, 60_000)
      expect(next?.requestedVersion).toBe(2n)
      expect(next?.token).toBe('private-provider-token')
      expect((await conn.sql`select count(*)::int n from payments.outbox`)[0]!.n).toBe(0)
    })

    test('Pix review and audited recheck use receipt identity without exposing either target key', async () => {
      const txid = '4edf0c0921fd4483868e4cb3a81db922'
      await queue.enqueuePix([txid])
      const [lease] = await queue.claim(1, 60_000)
      if (lease?.kind !== 'PIX') throw new Error('Expected Pix receipt')
      await queue.finish(lease, { kind: 'REVIEW', reason: 'REFUND_REQUIRES_REVIEW' })
      const page = await ops.list({ kind: 'NOTIFICATION', limit: 20, offset: 0 })
      expect(page.items[0]).toMatchObject({
        id: lease.id,
        state: 'REVIEW',
        lastReason: 'REFUND_REQUIRES_REVIEW',
      })
      expect(JSON.stringify(page)).not.toContain(txid)
      expect(JSON.stringify(page)).not.toContain('pixTxid')
      expect(await ops.requestNotificationRecheck(request(lease.id))).toEqual({
        receiptId: lease.id,
        requestedVersion: '2',
      })
      expect(
        (await competing.list({ kind: 'NOTIFICATION', limit: 20, offset: 0 })).items[0],
      ).toMatchObject({ state: 'PENDING' })
      expect((await queue.claim(1, 60_000))[0]).toMatchObject({
        id: lease.id,
        kind: 'PIX',
        txid,
        requestedVersion: 2n,
      })
    })

    test('same request replay across two connections increments once, including after receipt retention', async () => {
      const row = await receipt(),
        input = request(row.id)
      const results = await Promise.all([
        ops.requestNotificationRecheck(input),
        competing.requestNotificationRecheck(input),
      ])
      expect(results).toEqual([
        { receiptId: row.id, requestedVersion: '2' },
        { receiptId: row.id, requestedVersion: '2' },
      ])
      const [lease] = await queue.claim(1, 60_000)
      await queue.finish(lease!, { kind: 'COMPLETE' })
      expect(await queue.cleanup(new Date(Date.now() + 60_000))).toBe(1)
      expect(await competing.requestNotificationRecheck(input)).toEqual(results[0]!)
      expect(
        (
          await conn.sql`select count(*)::int n from payments.provider_notification_recheck_audit`
        )[0]!.n,
      ).toBe(1)
      expect(await queue.claim(1, 60_000)).toEqual([])
    })

    test('same request ID cannot be reused for another receipt or generation', async () => {
      const first = await receipt('first'),
        second = await receipt('second'),
        input = request(first.id)
      await ops.requestNotificationRecheck(input)
      expect(
        await failure(competing.requestNotificationRecheck({ ...input, receiptId: second.id })),
      ).toMatchObject({ code: 'CONCURRENCY_CONFLICT' })
      expect(
        await failure(competing.requestNotificationRecheck({ ...input, expectedVersion: '2' })),
      ).toMatchObject({ code: 'CONCURRENCY_CONFLICT' })
      expect(
        (
          await conn.sql`select count(*)::int n from payments.provider_notification_recheck_audit`
        )[0]!.n,
      ).toBe(1)
    })

    test('new bank receipt or competing operator rejects stale generation and rolls audit back', async () => {
      const row = await receipt()
      await queue.enqueue('private-provider-token')
      const stale = await failure(ops.requestNotificationRecheck(request(row.id)))
      expect(stale).toMatchObject({
        code: 'CONCURRENCY_CONFLICT',
      })
      expect(
        (
          await conn.sql`select count(*)::int n from payments.provider_notification_recheck_audit`
        )[0]!.n,
      ).toBe(0)
      const results = await Promise.allSettled([
        ops.requestNotificationRecheck(request(row.id, '2')),
        competing.requestNotificationRecheck(request(row.id, '2')),
      ])
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
      expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1)
      expect(
        (
          await conn.sql`select count(*)::int n from payments.provider_notification_recheck_audit`
        )[0]!.n,
      ).toBe(1)
    })

    test('request during a live read preserves its lease and leaves the new generation due', async () => {
      const row = await receipt(),
        [lease] = await queue.claim(1, 60_000)
      await ops.requestNotificationRecheck(request(row.id))
      expect(await queue.renew(lease!, 60_000)).toBe(true)
      expect(await queue.finish(lease!, { kind: 'COMPLETE' })).toBe(true)
      expect((await queue.claim(1, 60_000))[0]?.requestedVersion).toBe(2n)
    })

    test('queue update failure rolls audit back; missing receipt never leaves an audit claim', async () => {
      const row = await receipt()
      await conn.sql`alter table payments.provider_notification_requests add constraint controlled_recheck_block check (requested_version=1) not valid`
      try {
        expect(await failure(ops.requestNotificationRecheck(request(row.id)))).toBeInstanceOf(Error)
      } finally {
        await conn.sql`alter table payments.provider_notification_requests drop constraint controlled_recheck_block`
      }
      expect(
        (
          await conn.sql`select count(*)::int n from payments.provider_notification_recheck_audit`
        )[0]!.n,
      ).toBe(0)
      expect(
        (await conn.sql`select requested_version from payments.provider_notification_requests`)[0]!
          .requested_version,
      ).toBe(1n)
      expect(
        await failure(ops.requestNotificationRecheck(request(crypto.randomUUID()))),
      ).toMatchObject({ code: 'PROVIDER_NOTIFICATION_NOT_FOUND' })
      expect(
        (
          await conn.sql`select count(*)::int n from payments.provider_notification_recheck_audit`
        )[0]!.n,
      ).toBe(0)
    })
  },
)
