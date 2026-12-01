import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import { ReceiveProviderNotificationService } from '../../src/application/receive-provider-notification/receive-provider-notification.service'
import { readPaymentSettlement } from '../../src/application/settlement/read-payment-settlement'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { EfiClient } from '../../src/infrastructure/gateways/efi/efi.client'
import { EfiPaymentGateway } from '../../src/infrastructure/gateways/efi/efi.gateway'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleProviderNotificationQueue } from '../../src/infrastructure/persistence/drizzle/provider-notification-queue.repository'
import { DrizzleWebhookInbox } from '../../src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { InMemoryRateLimiter } from '../../src/infrastructure/security/rate-limiter'
import { ProviderNotificationWorker } from '../../src/infrastructure/workers/provider-notification-worker'
import { webhooksRoutes } from '../../src/interfaces/http/routes/webhooks.routes'
import { silentLogger } from '../fakes/in-memory'

const environment = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env)
  : null
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})
type Mode =
  | 'FULL'
  | 'PARTS'
  | 'RECEIPTS'
  | 'PARTIAL'
  | 'COMPLETED_PARTIAL'
  | 'PENDING'
  | 'REJECTED'
  | 'UNDATED'
  | 'FUTURE'
  | 'DUPLICATE'
  | 'PAID'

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

    async function fixture(mode: Mode, alreadyPaid = true) {
      const paidAt = new Date(Date.now() - 20_000),
        refundedAt = new Date(Date.now() - 5000)
      const payment = PaymentAggregate.create({
        consumerId: 'funnel',
        amount: Money.fromCents(1000),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        metadata: { privateContact: 'never-publish@example.invalid' },
      })
      const txid = payment.id.replaceAll('-', '')
      payment.registerProviderCharge({ providerPaymentId: txid, txid })
      if (alreadyPaid) payment.markPaid(paidAt)
      await repository.save(payment)
      const control: {
        mode: Mode
        failOn: number | null
        beforeRead?: (read: number) => Promise<void>
      } = { mode, failOn: null }
      const calls: Array<{ method: string; path: string }> = []
      let reads = 0
      const raw = () => {
        const refunds = [
          {
            id: 'externalRefund1',
            rtrId: 'D12345678202009091000abcde123456',
            valor:
              control.mode === 'PARTIAL' || control.mode === 'COMPLETED_PARTIAL'
                ? '1.00'
                : control.mode === 'PARTS' ||
                    control.mode === 'DUPLICATE' ||
                    control.mode === 'RECEIPTS'
                  ? '5.00'
                  : '10.00',
            status:
              control.mode === 'PENDING'
                ? 'EM_PROCESSAMENTO'
                : control.mode === 'REJECTED'
                  ? 'NAO_REALIZADO'
                  : 'DEVOLVIDO',
            horario: {
              solicitacao: new Date(refundedAt.getTime() - 1000).toISOString(),
              ...(['PENDING', 'REJECTED', 'UNDATED'].includes(control.mode)
                ? {}
                : {
                    liquidacao:
                      control.mode === 'FUTURE'
                        ? new Date(Date.now() + 86_400_000).toISOString()
                        : refundedAt.toISOString(),
                  }),
            },
          },
        ]
        if (control.mode === 'PARTS' || control.mode === 'DUPLICATE')
          refunds.push({
            ...refunds[0]!,
            id: control.mode === 'DUPLICATE' ? refunds[0]!.id : 'externalRefund2',
            rtrId: 'D12345678202009091000abcde123457',
          })
        if (control.mode === 'COMPLETED_PARTIAL')
          refunds.push({
            ...refunds[0]!,
            id: 'externalRefund2',
            rtrId: 'D12345678202009091000abcde123457',
            valor: '9.00',
            horario: {
              solicitacao: new Date(refundedAt.getTime() + 500).toISOString(),
              liquidacao: new Date(refundedAt.getTime() + 1000).toISOString(),
            },
          })
        const pix = [
          {
            txid,
            endToEndId: 'E12345678202009091221abcdef12345',
            valor: control.mode === 'RECEIPTS' ? '5.00' : '10.00',
            horario: paidAt.toISOString(),
            ...(control.mode === 'PAID' ? {} : { devolucoes: refunds }),
          },
        ]
        if (control.mode === 'RECEIPTS')
          pix.push({
            ...pix[0]!,
            endToEndId: 'E12345678202009091221abcdef12346',
            devolucoes: [{ ...refunds[0]!, rtrId: 'D12345678202009091000abcde123457' }],
          })
        return {
          txid,
          status: 'CONCLUIDA',
          valor: { original: '10.00' },
          pix,
          devedor: { nome: 'never-serialize-native-contact' },
        }
      }
      globalThis.fetch = Object.assign(
        async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
          const url = new URL(String(input)),
            method = init?.method ?? 'GET'
          calls.push({ method, path: url.pathname })
          if (url.origin !== 'https://pix-h.api.efipay.com.br')
            throw new Error('Unexpected controlled transport origin')
          if (url.pathname === '/oauth/token' && method === 'POST')
            return Response.json({ access_token: 'controlled-token' })
          if (url.pathname === `/v2/cob/${txid}` && method === 'GET') {
            const read = ++reads
            await control.beforeRead?.(read)
            if (control.failOn === read)
              return Response.json({ nome: 'controlled_outage' }, { status: 503 })
            return Response.json(raw())
          }
          throw new Error('Unexpected native command; this pipeline must only read resources')
        },
        { preconnect: () => {} },
      )
      const gateway = new EfiPaymentGateway(
        new EfiClient({
          clientId: 'controlled',
          clientSecret: 'controlled',
          cert: 'controlled',
          key: 'controlled',
          sandbox: true,
          maxRetries: 0,
          requestTimeoutMs: 1000,
          totalBudgetMs: 1000,
        }),
      )
      const queue = new DrizzleProviderNotificationQueue(conn.db),
        inbox = new DrizzleWebhookInbox(conn.db)
      const app = new Elysia().use(
        webhooksRoutes({
          receiveProviderNotification: new ReceiveProviderNotificationService(queue),
          logger: silentLogger,
          webhookSecret: 'controlled-webhook-secret',
          rateLimiter: new InMemoryRateLimiter(1000),
        }),
      )
      const worker = () =>
        new ProviderNotificationWorker(
          queue,
          new HandleBoletoNotificationService(repository, gateway, inbox, silentLogger),
          silentLogger,
          undefined,
          new HandleProviderWebhookService(repository, gateway, inbox, silentLogger),
        )
      const notify = async () => {
        const response = await app.handle(
          new Request('http://localhost/webhooks/efi/pix', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-webhook-token': 'controlled-webhook-secret',
            },
            body: JSON.stringify({
              pix: [{ txid, endToEndId: 'forged-callback-identity', valor: '999999.99' }],
            }),
          }),
        )
        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({ received: true })
      }
      const counts = async () =>
        (
          await conn.sql`select
      count(*) filter(where event_name='payment.paid')::int paid,
      count(*) filter(where event_name='payment.refunded')::int refunded from payments.outbox`
        )[0]
      return {
        payment,
        txid,
        gateway,
        queue,
        control,
        calls,
        refundedAt,
        worker,
        notify,
        counts,
        reads: () => reads,
      }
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
