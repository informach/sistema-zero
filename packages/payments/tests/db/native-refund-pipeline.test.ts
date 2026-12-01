import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { readPaymentSettlement } from '../../src/application/settlement/read-payment-settlement'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'

import {
  type NativeRefundMode,
  nativeRefundPipelineFixture,
} from '../helpers/native-refund-pipeline'

const environment = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env)
  : null
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

describe.skipIf(!environment)(
  'native refund pipeline: HTTP receipt, worker and owned PostgreSQL',
  () => {
    let conn: DbConnection,
      other: DbConnection,
      repository: DrizzlePaymentRepository,
      journal: DrizzleFinancialSourceJournal
    beforeAll(async () => {
      if (!environment) throw new Error('Owned disposable database required')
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
      repository = new DrizzlePaymentRepository(conn.db)
      journal = new DrizzleFinancialSourceJournal(conn.db)
    })
    afterAll(async () => {
      await other?.close()
      await conn?.close()
    })
    beforeEach(async () => {
      await conn.sql`truncate payments.entitlement_source_heads, payments.entitlement_source_snapshots,
      payments.payments, payments.subscriptions, payments.outbox, payments.webhook_deliveries,
      payments.provider_notification_requests, payments.webhook_events restart identity cascade`
    })

    function fixture(mode: NativeRefundMode, alreadyPaid = true) {
      return nativeRefundPipelineFixture({ conn, repository, mode, alreadyPaid })
    }

    test.each([
      'FULL',
      'PARTS',
      'RECEIPTS',
    ] as const)('%s settles once from authenticated native cash after the durable HTTP acknowledgement', async (mode) => {
      const f = await fixture(mode)
      await f.notify()
      expect(f.reads()).toBe(0)
      expect(
        (await conn.sql`select target_kind from payments.provider_notification_requests`)[0]
          ?.target_kind,
      ).toBe('PIX')
      await f.worker().tick()
      const stored = await repository.findById(f.payment.id)
      expect(stored?.status).toBe('REFUNDED')
      expect(stored?.metadata.refundedAt).toBe(f.refundedAt.toISOString())
      expect(stored?.refundOperation).toBeNull()
      expect(stored?.providerFullRefundEvidence?.paymentVersion).toBe(1)
      expect(stored?.providerFullRefundEvidence?.evidence.receipts.length).toBe(
        mode === 'RECEIPTS' ? 2 : 1,
      )
      expect(f.reads()).toBe(2)
      expect(await f.counts()).toEqual({ paid: 1, refunded: 1 })
      const source = await journal.observe({ kind: 'payment', id: f.payment.id }, 'funnel')
      expect(source.snapshot.facts.captures[0]).toMatchObject({
        state: 'REFUNDED',
        refundedAt: f.refundedAt.toISOString(),
        providerReview: {
          occurrences: [{ reason: 'REFUND_OBSERVED', resolution: { kind: 'FULL_REFUND' } }],
        },
      })
      expect(JSON.stringify(source.snapshot)).not.toContain('never-publish')
      expect(JSON.stringify(stored?.providerFullRefundEvidence)).not.toContain('never-serialize')
      expect(JSON.stringify(stored?.providerFullRefundEvidence)).not.toContain('forged-callback')
      f.control.mode = 'PAID'
      await f.notify()
      await f.worker().tick()
      expect(f.reads()).toBe(2)
      expect(await f.counts()).toEqual({ paid: 1, refunded: 1 })
      expect(
        (await journal.observe({ kind: 'payment', id: f.payment.id }, 'funnel')).reference,
      ).toEqual(source.reference)
      expect(
        (
          await conn.sql`select last_outcome,requested_version,completed_version from payments.provider_notification_requests`
        )[0],
      ).toMatchObject({ last_outcome: 'COMPLETE', requested_version: 2n, completed_version: 2n })
      expect(
        f.calls
          .filter((call) => call.path !== '/oauth/token')
          .every((call) => call.method === 'GET'),
      ).toBe(true)
    })

    test.each([
      'PARTIAL',
      'PENDING',
      'REJECTED',
      'UNDATED',
      'FUTURE',
      'DUPLICATE',
    ] as const)('%s retains the source warning and cannot be cleared by a later old PAID response', async (mode) => {
      const f = await fixture(mode)
      await f.notify()
      await f.worker().tick()
      expect(f.reads()).toBe(1)
      expect((await repository.findById(f.payment.id))?.status).toBe('PAID')
      expect((await repository.findById(f.payment.id))?.providerFinancialReviewPending).toBe(true)
      expect((await repository.findById(f.payment.id))?.providerFullRefundEvidence).toBeNull()
      expect(
        (await conn.sql`select last_outcome from payments.provider_notification_requests`)[0]
          ?.last_outcome,
      ).toBe('REVIEW')
      f.control.mode = 'PAID'
      await f.notify()
      await f.worker().tick()
      expect(f.reads()).toBe(2)
      expect((await repository.findById(f.payment.id))?.providerFinancialReviewPending).toBe(true)
      expect(await f.counts()).toEqual({ paid: 1, refunded: 0 })
      expect(
        (await journal.observe({ kind: 'payment', id: f.payment.id }, 'funnel')).snapshot.facts
          .captures[0]?.providerReview?.occurrences[0]?.resolution,
      ).toBeNull()
    })

    test('a failed second native GET survives restart without consuming the first monetary receipt', async () => {
      const f = await fixture('FULL')
      f.control.failOn = 2
      await f.notify()
      await f.worker().tick()
      expect(f.reads()).toBe(2)
      expect((await repository.findById(f.payment.id))?.providerFinancialReviewPending).toBe(true)
      expect((await repository.findById(f.payment.id))?.providerFullRefundEvidence).toBeNull()
      expect(
        (await conn.sql`select last_outcome from payments.provider_notification_requests`)[0]
          ?.last_outcome,
      ).toBe('RETRY')
      expect(await f.counts()).toEqual({ paid: 1, refunded: 0 })
      await f.notify()
      await f.worker().tick()
      expect(f.reads()).toBe(3)
      expect((await repository.findById(f.payment.id))?.status).toBe('REFUNDED')
      expect(await f.counts()).toEqual({ paid: 1, refunded: 1 })
    })

    test('full cash after a partial review reuses its original occurrence and performs a new actual GET', async () => {
      const f = await fixture('PARTIAL')
      await f.notify()
      await f.worker().tick()
      const occurrence = (await repository.findById(f.payment.id))?.providerFinancialReview
        ?.occurrences[0]
      if (!occurrence) throw new Error('Expected persisted negative')
      f.control.mode = 'COMPLETED_PARTIAL'
      await f.notify()
      await f.worker().tick()
      const stored = await repository.findById(f.payment.id)
      expect(f.reads()).toBe(2)
      expect(stored?.providerFinancialReview?.occurrences).toHaveLength(1)
      expect(stored?.metadata.refundedAt).toBe(
        new Date(f.refundedAt.getTime() + 1000).toISOString(),
      )
      expect(stored?.providerFinancialReview?.occurrences[0]).toMatchObject({
        id: occurrence.id,
        observedAt: occurrence.observedAt,
        resolution: { kind: 'FULL_REFUND' },
      })
      expect(await f.counts()).toEqual({ paid: 1, refunded: 1 })
    })

    test.each([
      'outbox',
      'journal',
    ] as const)('a failing %s rolls back cash and proof while the earlier negative remains committed', async (failure) => {
      const f = await fixture('FULL')
      try {
        await conn.sql`create function payments.mp13_fail_native_refund() returns trigger language plpgsql as $$ begin
          if TG_TABLE_NAME='outbox' then
            if NEW.event_name='payment.refunded' then raise exception 'controlled outbox rejection'; end if;
          elsif NEW.body->'facts'->'captures' @> '[{"state":"REFUNDED"}]'::jsonb then raise exception 'controlled journal rejection';
          end if; return NEW; end $$`
        if (failure === 'outbox')
          await conn.sql`create trigger fail_native_refund before insert on payments.outbox for each row execute function payments.mp13_fail_native_refund()`
        else
          await conn.sql`create trigger fail_native_refund before insert on payments.entitlement_source_snapshots for each row execute function payments.mp13_fail_native_refund()`
        await f.notify()
        await f.worker().tick()
        const held = await repository.findById(f.payment.id)
        expect(held?.status).toBe('PAID')
        expect(held?.providerFinancialReviewPending).toBe(true)
        expect(held?.providerFullRefundEvidence).toBeNull()
        expect(await f.counts()).toEqual({ paid: 1, refunded: 0 })
        expect(
          (await journal.observe({ kind: 'payment', id: f.payment.id }, 'funnel')).snapshot.facts
            .captures[0]?.providerReview?.occurrences[0]?.resolution,
        ).toBeNull()
      } finally {
        await conn.sql`drop trigger if exists fail_native_refund on payments.outbox`
        await conn.sql`drop trigger if exists fail_native_refund on payments.entitlement_source_snapshots`
        await conn.sql`drop function if exists payments.mp13_fail_native_refund()`
      }
      await f.notify()
      await f.worker().tick()
      expect((await repository.findById(f.payment.id))?.status).toBe('REFUNDED')
      expect(f.reads()).toBe(3)
      expect(await f.counts()).toEqual({ paid: 1, refunded: 1 })
    })

    test('a full native refund on a locally pending capture never manufactures PAID before REFUNDED', async () => {
      const f = await fixture('FULL', false)
      await f.notify()
      await f.worker().tick()
      const stored = await repository.findById(f.payment.id)
      expect(stored?.status).toBe('PENDING')
      expect(stored?.paidAt).toBeNull()
      expect(stored?.providerFinancialReviewPending).toBe(true)
      expect(stored?.providerFullRefundEvidence).toBeNull()
      expect(f.reads()).toBe(1)
      expect(await f.counts()).toEqual({ paid: 0, refunded: 0 })
      expect(
        (await journal.observe({ kind: 'payment', id: f.payment.id }, 'funnel')).snapshot.facts
          .captures,
      ).toEqual([])
    })

    test('two source readers cannot rebase the same native receipt over the winning SQL revision', async () => {
      const f = await fixture('FULL'),
        competing = new DrizzlePaymentRepository(other.db)
      const first = await repository.findById(f.payment.id),
        second = await competing.findById(f.payment.id)
      if (!first || !second) throw new Error('Expected original owned revisions')
      let release = () => {}
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      f.control.beforeRead = async (read) => {
        if (read === 2) release()
        if (read <= 2) await gate
      }
      const results = await Promise.allSettled([
        readPaymentSettlement(repository, f.gateway, first),
        readPaymentSettlement(competing, f.gateway, second),
      ])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      const rejected = results.find((result) => result.status === 'rejected')
      expect(rejected?.status === 'rejected' ? rejected.reason : null).toMatchObject({
        code: 'CONCURRENCY_CONFLICT',
      })
      expect((await repository.findById(f.payment.id))?.status).toBe('REFUNDED')
      expect(
        (await repository.findById(f.payment.id))?.providerFinancialReview?.occurrences,
      ).toHaveLength(1)
      expect(await f.counts()).toEqual({ paid: 1, refunded: 1 })
      expect(f.reads()).toBe(3)
    })
  },
)
