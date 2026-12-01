import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { captureFinancialSourceSnapshot } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { registerPaymentEventHandlers } from '../../src/application/event-handlers/payment-event-handlers'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { readPaymentSettlement } from '../../src/application/settlement/read-payment-settlement'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { readPaymentProviderFinancialReview } from '../../src/domain/payment/provider-financial-review'
import type { CreatedChargeObservation } from '../../src/domain/ports/provider-creation-observation'
import { ValidationError } from '../../src/domain/shared/errors'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { InProcessEventPublisher } from '../../src/infrastructure/events/in-process-event-publisher'
import { parseCreatedCharge } from '../../src/infrastructure/gateways/efi/efi-creation-observation'
import { assessPixFullRefund } from '../../src/infrastructure/gateways/efi/pix-full-refund-evidence'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzleOutboxRepository } from '../../src/infrastructure/persistence/drizzle/outbox.repository'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleProviderNotificationQueue } from '../../src/infrastructure/persistence/drizzle/provider-notification-queue.repository'
import { payments, subscriptions } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleWebhookDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/webhook-delivery.repository'
import { DrizzleWebhookInbox } from '../../src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { ProviderNotificationWorker } from '../../src/infrastructure/workers/provider-notification-worker'
import { FakePixGateway, InMemoryConsumerRepository, silentLogger } from '../fakes/in-memory'

// No legacy localhost/default database fallback. Only the owned disposable harness.
const environment = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env)
  : null
describe.skipIf(!environment)('financial source journal: real PostgreSQL', () => {
  let conn: DbConnection, other: DbConnection, journal: DrizzleFinancialSourceJournal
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

  async function oneTime() {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: {
        purchaseContractId: crypto.randomUUID(),
        purchaseContractHash: 'a'.repeat(64),
        privateContact: 'never-serialize@example.invalid',
      },
    })
    payment.markPaid(new Date('2026-11-29T10:00:00.000Z'))
    await new DrizzlePaymentRepository(conn.db).save(payment)
    return { payment, source: { kind: 'payment' as const, id: payment.id } }
  }
  async function recurring() {
    const parent = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'controlled-plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: { purchaseContractId: crypto.randomUUID(), purchaseContractHash: 'b'.repeat(64) },
    })
    parent.registerProviderSubscription(`controlled-sub-${crypto.randomUUID()}`)
    parent.activate()
    await new DrizzleSubscriptionRepository(conn.db).save(parent)
    const child = buildCyclePayment({
      subscription: parent,
      chargeId: `controlled-charge-${crypto.randomUUID()}`,
      status: 'PAID',
      paidAt: new Date('2026-11-29T10:00:00.000Z'),
      cycleAccess: {
        version: 1,
        kind: 'VERIFIED_PERIOD',
        period: { startsAt: '2026-11-20T10:00:00.000Z', endsAt: '2026-12-20T10:00:00.000Z' },
      },
    })
    await new DrizzlePaymentRepository(conn.db).save(child)
    return { parent, child, source: { kind: 'subscription' as const, id: parent.id } }
  }
  async function reviewableOneTime() {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    payment.registerProviderCharge({ providerPaymentId: '391' })
    payment.markPaid(new Date('2026-11-29T10:00:00.000Z'))
    const repository = new DrizzlePaymentRepository(conn.db)
    await repository.save(payment)
    const observation: CreatedChargeObservation = {
      providerPaymentId: '391',
      localReference: payment.id,
      method: 'BOLETO',
      currency: 'BRL',
      amountInCents: 1000n,
      status: 'FAILED',
      paidAt: null,
      reviewReason: 'CONTESTED',
    }
    return {
      payment,
      repository,
      observation,
      source: { kind: 'payment' as const, id: payment.id },
    }
  }
  test('provider warning advances the same head and pointer without rewriting the paid snapshot', async () => {
    const f = await reviewableOneTime()
    const before = await journal.observe(f.source, 'funnel')
    const payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    expect(
      payment.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() }),
    ).toBe(true)
    await f.repository.save(payment)
    const after = await journal.observe(f.source, 'funnel')
    expect(after.reference.sourceVersion).toBe(before.reference.sourceVersion + 1)
    const review = payment.providerFinancialReview
    if (!review) throw new Error('Expected recorded provider review')
    expect(after.snapshot.facts.captures[0]?.providerReview).toEqual(review)
    expect(after.snapshot.facts.captures[0]?.paidAt).toBe(before.snapshot.facts.captures[0]?.paidAt)
    expect(before.snapshot.facts.captures[0]).not.toHaveProperty('providerReview')
    const [original] =
      await conn.sql`select body from payments.entitlement_source_snapshots where source_id=${f.payment.id} and source_version=1`
    expect(original?.body).toEqual(before.snapshot)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='entitlement_source.changed'`
      )[0]?.n,
    ).toBe(2)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]?.n,
    ).toBe(1)
  })
  test('failed financial pointer rolls the provider review back with its payment, head and snapshot', async () => {
    const f = await reviewableOneTime()
    const before = await journal.observe(f.source, 'funnel')
    const payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    payment.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    await conn.sql`create function payments.reject_review_pointer() returns trigger language plpgsql as $$
      begin if new.event_name='entitlement_source.changed' then raise exception 'controlled review pointer failure'; end if; return new; end $$`
    await conn.sql`create trigger reject_review_pointer before insert on payments.outbox for each row execute function payments.reject_review_pointer()`
    try {
      expect(await rejection(f.repository.save(payment))).not.toBeNull()
      expect((await f.repository.findById(payment.id))?.providerFinancialReview).toBeNull()
      expect((await journal.observe(f.source, 'funnel')).reference).toEqual(before.reference)
      expect(
        (
          await conn.sql`select count(*)::int n from payments.entitlement_source_snapshots where source_id=${payment.id}`
        )[0]?.n,
      ).toBe(1)
    } finally {
      await conn.sql`drop trigger reject_review_pointer on payments.outbox`
      await conn.sql`drop function payments.reject_review_pointer()`
    }
    const current = await f.repository.findById(payment.id)
    if (!current) throw new Error('Missing controlled payment')
    current.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    await f.repository.save(current)
    expect((await journal.observe(f.source, 'funnel')).reference.sourceVersion).toBe(2)
  })
  test('a positive writer read before the warning cannot overwrite its committed provenance', async () => {
    const f = await reviewableOneTime()
    const second = new DrizzlePaymentRepository(other.db)
    const [first, stale] = await Promise.all([
      f.repository.findById(f.payment.id),
      second.findById(f.payment.id),
    ])
    if (!first || !stale) throw new Error('Missing controlled payment')
    first.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    await f.repository.save(first)
    stale.markPaid(stale.paidAt ?? undefined)
    expect(await rejection(second.save(stale))).not.toBeNull()
    const current = await f.repository.findById(first.id)
    expect(current?.providerFinancialReview).toEqual(first.providerFinancialReview)
    expect((await journal.observe(f.source, 'funnel')).reference.sourceVersion).toBe(2)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]?.n,
    ).toBe(1)
  })
  test('SQL refuses erasing a recorded warning even when the writer bypasses the new aggregate', async () => {
    const f = await reviewableOneTime()
    const payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    payment.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    await f.repository.save(payment)
    expect(
      await rejection(
        conn.sql`update payments.payments set metadata=metadata-'providerFinancialReview' where id=${payment.id}`,
      ),
    ).not.toBeNull()
    expect((await f.repository.findById(payment.id))?.providerFinancialReview).not.toBeNull()
  })
  test('review publication cannot bypass the aggregate revision used to reject an older positive read', async () => {
    const f = await reviewableOneTime()
    const payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    payment.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    const result = await rejection(
      journal.transact(f.source, 'funnel', async (tx) => {
        // The financial journal alone does not replace the payment CAS revision.
        await tx
          .update(payments)
          .set({ metadata: payment.metadata })
          .where(eq(payments.id, payment.id))
      }),
    )
    expect(result).not.toBeNull()
    expect((await f.repository.findById(payment.id))?.providerFinancialReview).toBeNull()
    expect((await journal.observe(f.source, 'funnel')).reference.sourceVersion).toBe(1)
  })
  test('a manual resolution that expires while publishing cannot commit restored authority', async () => {
    const f = await reviewableOneTime()
    const startedAt = new Date(Date.now() - 13_000)
    let payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    const observation = {
      ...f.observation,
      status: 'PAID' as const,
      reviewReason: 'MANUAL_SETTLEMENT' as const,
    }
    payment.recordProviderFinancialReview({
      observation,
      observedAt: new Date(startedAt.getTime() - 1000),
    })
    await f.repository.save(payment)
    payment = await f.repository.findById(payment.id)
    if (!payment?.paidAt) throw new Error('Missing controlled payment')
    payment.resolveManualProviderFinancialReview({
      observation: { ...observation, reviewReason: undefined, paidAt: payment.paidAt },
      expectedVersion: payment.version,
      readStartedAt: startedAt,
      observedAt: new Date(),
    })
    await conn.sql`create function payments.wait_past_provider_read() returns trigger language plpgsql as $$
      begin if new.event_name='entitlement_source.changed' then
        perform pg_sleep(greatest(0,extract(epoch from (((current_setting('payments.provider_settlement_read')::jsonb->>'startedAt')::timestamptz+interval '15.05 seconds')-clock_timestamp()))));
      end if; return new; end $$`
    await conn.sql`create trigger wait_past_provider_read before insert on payments.outbox for each row execute function payments.wait_past_provider_read()`
    try {
      expect(
        postgresFailure(
          await rejection(f.repository.save(payment, { providerReadStartedAt: startedAt })),
        ),
      ).toEqual({
        code: '23514',
        constraint: 'provider_settlement_read_lease',
      })
      expect(
        (await f.repository.findById(payment.id))?.providerFinancialReview?.occurrences[0]
          ?.resolution,
      ).toBeNull()
      expect((await journal.observe(f.source, 'funnel')).reference.sourceVersion).toBe(2)
    } finally {
      await conn.sql`drop trigger wait_past_provider_read on payments.outbox`
      await conn.sql`drop function payments.wait_past_provider_read()`
    }
  })
  test('manual resolution requires its owned original read context even with a current payment revision', async () => {
    const f = await reviewableOneTime()
    let payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    const observation = {
      ...f.observation,
      status: 'PAID' as const,
      reviewReason: 'MANUAL_SETTLEMENT' as const,
    }
    payment.recordProviderFinancialReview({ observation, observedAt: new Date(Date.now() - 1000) })
    await f.repository.save(payment)
    payment = await f.repository.findById(payment.id)
    if (!payment?.paidAt) throw new Error('Missing controlled payment')
    const startedAt = new Date()
    payment.resolveManualProviderFinancialReview({
      observation: { ...observation, reviewReason: undefined, paidAt: payment.paidAt },
      expectedVersion: payment.version,
      readStartedAt: startedAt,
      observedAt: new Date(),
    })
    expect(await rejection(f.repository.save(payment))).not.toBeNull()
    const id = payment.id,
      metadata = payment.metadata
    const foreignLease = { paymentId: crypto.randomUUID(), startedAt: startedAt.toISOString() }
    expect(
      await rejection(
        other.sql.begin(async (tx) => {
          await tx`select set_config('payments.provider_settlement_read',${JSON.stringify(foreignLease)},true)`
          await tx`update payments.payments set metadata=${JSON.stringify(metadata)}::jsonb,version=version+1 where id=${id}`
        }),
      ),
    ).not.toBeNull()
    expect(
      (await f.repository.findById(id))?.providerFinancialReview?.occurrences[0]?.resolution,
    ).toBeNull()
  })
  test.each([
    'contested',
    'refunded',
    'settled',
  ])('durable receipt publishes native %s to its financial source before recording REVIEW', async (status) => {
    const f = await reviewableOneTime(),
      gateway = new FakePixGateway()
    const queue = new DrizzleProviderNotificationQueue(conn.db)
    const handler = new HandleBoletoNotificationService(
      f.repository,
      gateway,
      new DrizzleWebhookInbox(conn.db),
      silentLogger,
    )
    const worker = new ProviderNotificationWorker(queue, handler, silentLogger)
    let nativeStatus: string = status
    gateway.notificationChargeIds = ['391']
    gateway.observeCreatedCharge = async (input) =>
      parseCreatedCharge(
        {
          data: {
            charge_id: 391,
            custom_id: f.payment.id,
            total: 1000,
            items: [{ value: 1000, amount: 1 }],
            status: nativeStatus,
            paid_at: nativeStatus === 'paid' ? f.payment.paidAt?.toISOString() : undefined,
            payment: { method: 'banking_billet' },
          },
        },
        input.id,
      )
    const before = await journal.observe(f.source, 'funnel')
    await queue.enqueue('owned-financial-receipt')
    await worker.tick()
    const reviewed = await journal.observe(f.source, 'funnel')
    expect(reviewed.reference.sourceVersion).toBe(before.reference.sourceVersion + 1)
    expect(
      reviewed.snapshot.facts.captures[0]?.providerReview?.occurrences[0]?.resolution,
    ).toBeNull()
    expect(
      (await conn.sql`select last_outcome from payments.provider_notification_requests`)[0]
        ?.last_outcome,
    ).toBe('REVIEW')
    // A positive GET alone cannot erase a contestation or attest a full refund.
    nativeStatus = 'paid'
    await queue.enqueue('owned-financial-receipt')
    await worker.tick()
    const current = await f.repository.findById(f.payment.id)
    expect(current?.status).toBe('PAID')
    expect(current?.providerFinancialReview?.occurrences[0]?.resolution?.kind ?? null).toBe(
      status === 'settled' ? 'ACTUAL_PAYMENT' : null,
    )
    expect(
      (await conn.sql`select last_outcome from payments.provider_notification_requests`)[0]
        ?.last_outcome,
    ).toBe(status === 'settled' ? 'COMPLETE' : 'REVIEW')
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]?.n,
    ).toBe(1)
    expect(gateway.createdCount + gateway.cardCreatedCount + gateway.boletoCreatedCount).toBe(0)
  })
  test.each([
    'none',
    'none-without-review',
    'superseded',
    'matched',
    'matched-via-service',
    'superseded-via-service',
  ] as const)('qualified full refund persists native cash, private provenance and its capture atomically, local operation: %s', async (localOperation) => {
    const paidAt = new Date(Date.now() - 10_000),
      refundedAt = new Date(Date.now() - 500)
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    const txid = payment.id.replaceAll('-', '')
    payment.registerProviderCharge({ providerPaymentId: txid, txid })
    payment.markPaid(paidAt)
    const repository = new DrizzlePaymentRepository(conn.db)
    await repository.save(payment)
    let current = await repository.findById(payment.id)
    if (!current) throw new Error('Expected owned paid source')
    if (localOperation !== 'none' && localOperation !== 'none-without-review') {
      current.requestRefund(new Date(paidAt.getTime() + 1000))
      const operation = current.refundOperation
      if (localOperation.endsWith('via-service') && operation)
        current.observeRefund(
          operation.executionId,
          'UNKNOWN',
          'PROVIDER_UNKNOWN',
          new Date(paidAt.getTime() + 2000),
        )
      await repository.save(current)
      current = await repository.findById(payment.id)
      if (!current) throw new Error('Expected original local operation')
    }
    if (localOperation !== 'none-without-review') {
      current.recordProviderFinancialReview({
        observation: {
          providerPaymentId: txid,
          localReference: txid,
          method: 'PIX',
          currency: 'BRL',
          amountInCents: 1000n,
          status: 'PAID',
          paidAt: null,
          reviewReason: 'REFUND_OBSERVED',
        },
        observedAt: new Date(Date.now() - 1000),
      })
      await repository.save(current)
    }
    current = await repository.findById(payment.id)
    if (!current) throw new Error('Expected persisted review')
    const version = current.version,
      readStartedAt = new Date()
    if (localOperation === 'none') {
      const operation = {
        id: crypto.randomUUID(),
        executionId: crypto.randomUUID(),
        state: 'EXECUTING',
      }
      expect(
        await rejection(
          conn.sql`update payments.payments set metadata=jsonb_set(metadata,'{refundOperation}',${JSON.stringify(operation)}::jsonb),version=version+1 where id=${current.id}`,
        ),
      ).toMatchObject({ code: '23514', constraint_name: 'provider_review_new_refund' })
      for (const state of ['RESERVED', 'EXECUTING']) {
        const claim = {
          changeId: crypto.randomUUID(),
          executionId: state === 'EXECUTING' ? crypto.randomUUID() : null,
          state,
        }
        expect(
          await rejection(
            conn.sql`update payments.payments set metadata=jsonb_set(metadata,'{planChangeCredit}',${JSON.stringify(claim)}::jsonb),version=version+1 where id=${current.id}`,
          ),
        ).toMatchObject({ code: '23514', constraint_name: 'provider_review_new_credit' })
      }
    }
    const native = assessPixFullRefund(
      {
        txid,
        status: 'CONCLUIDA',
        valor: { original: '10.00' },
        pix: [
          {
            endToEndId: 'E12345678202009091221abcdef12345',
            valor: '10.00',
            horario: paidAt.toISOString(),
            devolucoes: [
              {
                id: localOperation.startsWith('matched')
                  ? current.refundOperation?.providerRefundId
                  : 'externalRefund',
                rtrId: 'D12345678202009091000abcde123456',
                valor: '10.00',
                status: 'DEVOLVIDO',
                horario: { liquidacao: refundedAt.toISOString() },
              },
            ],
          },
        ],
      },
      txid,
      new Date(),
    )
    if (native.kind !== 'CONFIRMED') throw new Error('Expected controlled native evidence')
    if (!localOperation.endsWith('via-service'))
      current.confirmProviderFullRefund({
        evidence: native.evidence,
        expectedVersion: version,
        readStartedAt,
        observedAt: new Date(),
        confirmedAt: new Date(),
      })
    if (localOperation === 'none-without-review') {
      const reference = (await journal.observe({ kind: 'payment', id: current.id }, 'funnel'))
        .reference
      expect(await rejection(repository.save(current))).not.toBeNull()
      expect((await repository.findById(current.id))?.status).toBe('PAID')
      expect(
        (await journal.observe({ kind: 'payment', id: current.id }, 'funnel')).reference,
      ).toEqual(reference)
      expect(
        await rejection(
          conn.sql.begin(async (tx) => {
            await tx`select set_config('payments.provider_settlement_read',${JSON.stringify({ paymentId: current.id, startedAt: readStartedAt.toISOString() })},true)`
            await tx`update payments.payments set status='REFUNDED',version=version+1,metadata=${JSON.stringify(current.metadata)}::jsonb where id=${current.id}`
          }),
        ),
      ).toMatchObject({ code: '23514', constraint_name: 'provider_review_head' })
      const [owner] =
        await conn.sql`select to_jsonb(p) row from payments.payments p where id=${current.id}`
      const evidence = current.providerFullRefundEvidence
      if (!owner || !evidence) throw new Error('Expected controlled provenance')
      const row = {
        ...owner.row,
        status: 'REFUNDED',
        version: version + 1,
        metadata: current.metadata,
      }
      const valid = async (value: unknown) =>
        (
          await conn.sql`select payments.provider_full_refund_valid(${JSON.stringify(value)}::jsonb,${JSON.stringify(row)}::jsonb) valid`
        )[0]?.valid
      expect(await valid(evidence)).toBe(true)
      const missingVersion = structuredClone(evidence) as Partial<typeof evidence>
      delete missingVersion.paymentVersion
      for (const invalid of [
        null,
        {},
        missingVersion,
        { ...evidence, paymentVersion: version + 1 },
        { ...evidence, paymentId: crypto.randomUUID() },
        { ...evidence, evidence: { ...evidence.evidence, amountInCents: '999' } },
        { ...evidence, evidence: { ...evidence.evidence, providerPaymentId: null } },
        {
          ...evidence,
          evidence: {
            ...evidence.evidence,
            receipts: [...evidence.evidence.receipts, ...evidence.evidence.receipts],
          },
        },
        { ...evidence, evidence: { ...evidence.evidence, receipts: [] } },
        { ...evidence, observedAt: new Date(readStartedAt.getTime() + 15_000).toISOString() },
      ])
        expect(await valid(invalid)).toBe(false)
    }
    if (localOperation.endsWith('via-service')) {
      const gateway = new FakePixGateway()
      gateway.observeCreatedCharge = async () => ({
        providerPaymentId: txid,
        localReference: txid,
        method: 'PIX',
        currency: 'BRL',
        amountInCents: 1000n,
        status: 'PAID',
        paidAt: null,
        reviewReason: 'REFUND_OBSERVED',
        fullRefundEvidence: native.evidence,
      })
      const service = new RefundPaymentService(repository, gateway, silentLogger)
      expect((await service.reconcile(current.id)).status).toBe('REFUNDED')
      expect(gateway.refundedPix).toHaveLength(0)
    } else await repository.save(current, { providerReadStartedAt: readStartedAt })
    const stored = await repository.findById(current.id)
    expect(stored?.providerFullRefundEvidence?.paymentVersion).toBe(version)
    expect(stored?.metadata.refundedAt).toBe(refundedAt.toISOString())
    expect(stored?.refundOperation?.state ?? null).toBe(
      localOperation.startsWith('none')
        ? null
        : localOperation.startsWith('matched')
          ? 'SUCCEEDED'
          : 'SUPERSEDED',
    )
    const source = await journal.observe({ kind: 'payment', id: current.id }, 'funnel')
    expect(source.snapshot.facts.captures[0]).toMatchObject({
      state: 'REFUNDED',
      refundedAt: refundedAt.toISOString(),
      ...(localOperation === 'none-without-review'
        ? {}
        : {
            providerReview: {
              occurrences: [
                {
                  reason: 'REFUND_OBSERVED',
                  resolution: { kind: 'FULL_REFUND', refundedAt: refundedAt.toISOString() },
                },
              ],
            },
          }),
    })
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.refunded'`
      )[0]?.n,
    ).toBe(1)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]?.n,
    ).toBe(1)
    if (localOperation === 'none-without-review') {
      const reference = source.reference
      for (const fragment of [
        "metadata=metadata-'providerFullRefundEvidence'",
        "metadata=jsonb_set(metadata,'{providerFullRefundEvidence}','null'::jsonb)",
        "metadata=jsonb_set(metadata,'{providerFullRefundEvidence,paymentVersion}','999'::jsonb)",
        "metadata=jsonb_set(metadata,'{providerFullRefundEvidence,evidence,receipts,0,refunds,0,amountInCents}','\"999\"'::jsonb)",
        "metadata=jsonb_set(metadata,'{refundedAt}','\"2026-11-29T00:00:00.000Z\"'::jsonb)",
        "metadata=jsonb_set(metadata,'{providerRefundId}','\"foreign\"'::jsonb)",
        "paid_at=paid_at-interval '1 second'",
        "status='PAID'",
      ])
        expect(
          await rejection(
            conn.sql.unsafe(
              `update payments.payments set version=version+1,${fragment} where id=$1`,
              [current.id],
            ),
          ),
        ).not.toBeNull()
      expect(
        await rejection(conn.sql`delete from payments.payments where id=${current.id}`),
      ).not.toBeNull()
      expect(
        (await journal.observe({ kind: 'payment', id: current.id }, 'funnel')).reference,
      ).toEqual(reference)
      expect((await repository.findById(current.id))?.providerFullRefundEvidence).toEqual(
        stored?.providerFullRefundEvidence,
      )
    }
  })
  test('owned reader persists manual review then settles the same pending source with the original lease', async () => {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    payment.registerProviderCharge({ providerPaymentId: '391' })
    const repository = new DrizzlePaymentRepository(conn.db)
    await repository.save(payment)
    let current = await repository.findById(payment.id)
    if (!current) throw new Error('Missing controlled payment')
    const gateway = new FakePixGateway()
    let nativeStatus = 'settled',
      nativePaidAt: string | undefined
    gateway.observeCreatedCharge = async (input) =>
      parseCreatedCharge(
        {
          data: {
            charge_id: 391,
            custom_id: payment.id,
            total: 1000,
            items: [{ value: 1000, amount: 1 }],
            status: nativeStatus,
            paid_at: nativePaidAt,
            payment: { method: 'banking_billet' },
          },
        },
        input.id,
      )
    expect(await rejection(readPaymentSettlement(repository, gateway, current))).not.toBeNull()
    current = await repository.findById(payment.id)
    if (!current) throw new Error('Missing controlled payment')
    expect(current.providerFinancialReview?.occurrences[0]?.reason).toBe('MANUAL_SETTLEMENT')
    expect(current.status).toBe('PENDING')
    nativeStatus = 'paid'
    nativePaidAt = new Date().toISOString()
    const result = await readPaymentSettlement(repository, gateway, current)
    if (result.kind !== 'OBSERVED') throw new Error('Expected owned settlement')
    result.payment.markPaid(result.charge.paidAt)
    await result.save()
    const latest = await journal.observe({ kind: 'payment', id: payment.id }, 'funnel')
    expect(
      latest.snapshot.facts.captures[0]?.providerReview?.occurrences[0]?.resolution?.kind,
    ).toBe('ACTUAL_PAYMENT')
    expect(latest.snapshot.facts.captures[0]?.paidAt).toBe(nativePaidAt)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]?.n,
    ).toBe(1)
    expect(gateway.createdCount + gateway.cardCreatedCount + gateway.boletoCreatedCount).toBe(0)
  })
  test('an ordinary paid receipt also rolls back if its supplied provider lease already expired', async () => {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    payment.registerProviderCharge({ providerPaymentId: '391' })
    const repository = new DrizzlePaymentRepository(conn.db)
    await repository.save(payment)
    const current = await repository.findById(payment.id)
    if (!current) throw new Error('Missing controlled payment')
    current.markPaid(new Date())
    expect(
      await rejection(
        repository.save(current, { providerReadStartedAt: new Date(Date.now() - 15_000) }),
      ),
    ).not.toBeNull()
    expect((await repository.findById(payment.id))?.status).toBe('PENDING')
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]?.n,
    ).toBe(0)
  })
  test('SQL preserves occurrence identity and permits only one terminal manual resolution', async () => {
    const f = await reviewableOneTime()
    let payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    const observation = {
      ...f.observation,
      status: 'PAID' as const,
      reviewReason: 'MANUAL_SETTLEMENT' as const,
    }
    payment.recordProviderFinancialReview({ observation, observedAt: new Date(Date.now() - 1000) })
    await f.repository.save(payment)
    for (const fragment of [
      "metadata=jsonb_set(metadata,'{providerFinancialReview,occurrences,0,reason}','\"CONTESTED\"'::jsonb)",
      "metadata=jsonb_set(metadata,'{providerFinancialReview,occurrences}','[]'::jsonb)",
      'amount_in_cents=amount_in_cents+1',
      "metadata=jsonb_set(metadata,'{providerFinancialReview,occurrences,0,resolution}',jsonb_build_object('kind','FULL_REFUND','providerRefundId','391','observedAt','2026-12-02T12:00:00.000Z','refundedAt','2026-12-01T12:00:00.000Z'))",
    ])
      expect(
        await rejection(
          conn.sql.unsafe(`update payments.payments set ${fragment} where id=$1`, [payment.id]),
        ),
      ).not.toBeNull()
    payment = await f.repository.findById(payment.id)
    if (!payment?.paidAt) throw new Error('Missing controlled paid date')
    const readStartedAt = new Date()
    expect(
      payment.resolveManualProviderFinancialReview({
        observation: { ...observation, reviewReason: undefined, paidAt: payment.paidAt },
        expectedVersion: payment.version,
        readStartedAt,
        observedAt: new Date(),
      }),
    ).toBe(true)
    await f.repository.save(payment, { providerReadStartedAt: readStartedAt })
    const before = await journal.observe(f.source, 'funnel')
    expect(
      await rejection(
        conn.sql`update payments.payments set metadata=jsonb_set(metadata,'{providerFinancialReview,occurrences,0,resolution}','null'::jsonb) where id=${payment.id}`,
      ),
    ).not.toBeNull()
    expect((await journal.observe(f.source, 'funnel')).reference).toEqual(before.reference)
  })
  test('an old writer cannot publish PAID directly from a pending source held in review', async () => {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    payment.registerProviderCharge({ providerPaymentId: '391' })
    const repository = new DrizzlePaymentRepository(conn.db)
    await repository.save(payment)
    const current = await repository.findById(payment.id)
    if (!current) throw new Error('Missing controlled payment')
    current.recordProviderFinancialReview({
      observation: {
        providerPaymentId: '391',
        localReference: current.id,
        method: 'BOLETO',
        currency: 'BRL',
        amountInCents: 1000n,
        status: 'PAID',
        paidAt: null,
        reviewReason: 'MANUAL_SETTLEMENT',
      },
      observedAt: new Date(),
    })
    await repository.save(current)
    expect(
      await rejection(
        conn.sql`update payments.payments set status='PAID',paid_at=clock_timestamp(),version=version+1 where id=${payment.id}`,
      ),
    ).not.toBeNull()
    expect((await repository.findById(payment.id))?.status).toBe('PENDING')
  })
  test('SQL provenance validation matches canonical owned Core records and refuses malformed shapes', async () => {
    const f = await reviewableOneTime()
    f.payment.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    const review = f.payment.providerFinancialReview
    if (!review) throw new Error('Expected review')
    const occurrence = review.occurrences[0]
    if (!occurrence) throw new Error('Expected occurrence')
    const corpus: unknown[] = [
      review,
      null,
      [],
      {},
      1,
      'warning',
      { ...review, occurrences: null },
      { ...review, occurrences: [] },
      { ...review, email: 'private@example.invalid' },
      { ...review, consumerId: 'other' },
      { ...review, amountInCents: 1000 },
      { ...review, providerPaymentId: '392' },
      { ...review, occurrences: [{ ...occurrence, id: occurrence.id.toUpperCase() }] },
      { ...review, occurrences: [{ ...occurrence, reason: ['CONTESTED'] }] },
      { ...review, occurrences: [{ ...occurrence, observedAt: '2026-02-31T12:00:00.000Z' }] },
      { ...review, occurrences: [{ ...occurrence, resolution: { kind: 'OTHER' } }] },
      {
        ...review,
        occurrences: [
          {
            ...occurrence,
            reason: 'MANUAL_SETTLEMENT',
            resolution: {
              kind: 'ACTUAL_PAYMENT',
              observedAt: occurrence.observedAt,
              paidAt: f.payment.paidAt?.toISOString(),
            },
          },
        ],
      },
    ]
    for (const candidate of corpus) {
      let expected = false
      try {
        const parsed = readPaymentProviderFinancialReview(candidate, f.payment.toSnapshot())
        expected = parsed !== null && canonicalJson(parsed) === canonicalJson(candidate)
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error
      }
      const [row] =
        await conn.sql`select payments.provider_financial_review_valid(${JSON.stringify(candidate)}::jsonb,to_jsonb(p)) as valid
        from payments.payments p where p.id=${f.payment.id}`
      expect(row?.valid).toBe(expected)
    }
  })
  test('SQL fences an old journal that preserves review metadata but omits it from the new paid head', async () => {
    const f = await reviewableOneTime()
    const payment = await f.repository.findById(f.payment.id)
    if (!payment) throw new Error('Missing controlled payment')
    payment.recordProviderFinancialReview({ observation: f.observation, observedAt: new Date() })
    await f.repository.save(payment)
    const current = await journal.observe(f.source, 'funnel')
    const legacyFacts = structuredClone(current.snapshot.facts)
    for (const capture of legacyFacts.captures) delete capture.providerReview
    const [clock] = await other.sql`select clock_timestamp()::text now`
    const candidate = await captureFinancialSourceSnapshot(legacyFacts, {
      sourceVersion: current.reference.sourceVersion + 1,
      capturedAt: new Date(clock!.now).toISOString(),
    })
    const eventId = crypto.randomUUID(),
      version = candidate.snapshot.sourceVersion
    const reference = {
      ...current.reference,
      eventId,
      sourceVersion: version,
      snapshotHash: candidate.snapshotHash,
    }
    const result = await rejection(
      other.sql.begin(async (tx) => {
        // An older binary's actual write protocol, without invoking the new journal/aggregate.
        await tx`select pg_advisory_xact_lock(hashtextextended(${`payments:entitlement-source:payment:${payment.id}`},0))`
        await tx`insert into payments.entitlement_source_snapshots
        (source_kind,source_id,source_version,consumer_id,event_id,content_hash,snapshot_hash,body,captured_at)
        values ('payment',${payment.id},${version},'funnel',${eventId},${candidate.contentHash},${candidate.snapshotHash},${JSON.stringify(candidate.snapshot)}::jsonb,${candidate.snapshot.capturedAt})`
        await tx`update payments.entitlement_source_heads set source_version=${version},content_hash=${candidate.contentHash},
        snapshot_hash=${candidate.snapshotHash},updated_at=${candidate.snapshot.capturedAt} where source_kind='payment' and source_id=${payment.id}`
        await tx`insert into payments.outbox (id,aggregate_id,event_name,payload)
        values (${eventId},${payment.id},'entitlement_source.changed',${JSON.stringify(reference)}::jsonb)`
      }),
    )
    expect(result).not.toBeNull()
    expect((await journal.observe(f.source, 'funnel')).reference).toEqual(current.reference)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.entitlement_source_snapshots where source_id=${payment.id}`
      )[0]?.n,
    ).toBe(2)
  })
  test('snapshot, head and small pointer commit together; unchanged observations retain version', async () => {
    const { source } = await oneTime()
    const first = await journal.observe(source, 'funnel')
    const again = await journal.observe(source, 'funnel')
    expect(first.reference.sourceVersion).toBe(1)
    expect(again.reference).toEqual(first.reference)
    expect(Date.parse(again.observedAt)).toBeGreaterThanOrEqual(Date.parse(first.observedAt))
    const [event] =
      await conn.sql`select id, payload from payments.outbox where event_name='entitlement_source.changed'`
    expect(event?.id).toBe(first.reference.eventId)
    expect(event?.payload).toEqual(first.reference)
    expect(JSON.stringify(event?.payload).length).toBeLessThan(1024)
    expect(JSON.stringify(first)).not.toContain('never-serialize')
    expect(first.snapshot.facts.captures[0]?.paidAt).toBe('2026-11-29T10:00:00.000Z')
    expect(await conn.sql`select * from payments.entitlement_source_snapshots`).toHaveLength(1)
  })
  test('a recorded refund initially ahead of the authority clock becomes verifiable without editing its immutable old snapshot', async () => {
    const { source } = await oneTime()
    const original = await journal.observe(source, 'funnel')
    const [clock] = await conn.sql`select (clock_timestamp()+interval '2 seconds')::text as future`
    const refundedAt = new Date(clock!.future)
    const repository = new DrizzlePaymentRepository(conn.db)
    const payment = await repository.findById(source.id)
    if (!payment) throw new Error('Missing controlled payment')
    payment.refund({ refundedAt })
    await repository.save(payment)
    const early = await journal.observe(source, 'funnel')
    expect(Date.parse(early.snapshot.capturedAt)).toBeLessThan(refundedAt.getTime())
    expect((await journal.observe(source, 'funnel')).reference).toEqual(early.reference)
    // A gated database wait, not a retry hiding a failure: the real authority clock must pass T.
    await conn.sql`select pg_sleep(greatest(0,extract(epoch from (${refundedAt.toISOString()}::timestamptz-clock_timestamp()))+0.05))`
    await conn.sql`create function payments.reject_mature_pointer() returns trigger language plpgsql as $$
      begin if new.event_name='entitlement_source.changed' then raise exception 'controlled maturity outbox failure'; end if; return new; end $$`
    await conn.sql`create trigger reject_mature_pointer before insert on payments.outbox for each row execute function payments.reject_mature_pointer()`
    try {
      expect(await rejection(journal.observe(source, 'funnel'))).not.toBeNull()
      const [head] =
        await conn.sql`select source_version from payments.entitlement_source_heads where source_id=${source.id}`
      expect(head?.source_version).toBe(BigInt(early.reference.sourceVersion))
      expect(
        await conn.sql`select * from payments.entitlement_source_snapshots where source_id=${source.id}`,
      ).toHaveLength(2)
    } finally {
      await conn.sql`drop trigger reject_mature_pointer on payments.outbox`
      await conn.sql`drop function payments.reject_mature_pointer()`
    }
    const [confirmed, concurrent] = await Promise.all([
      journal.resolveCurrent(early.reference, 'funnel'),
      new DrizzleFinancialSourceJournal(other.db).resolveCurrent(early.reference, 'funnel'),
    ])
    expect(concurrent.reference).toEqual(confirmed.reference)
    expect(Date.parse(confirmed.observedAt)).toBeGreaterThanOrEqual(refundedAt.getTime())
    expect(Date.parse(confirmed.snapshot.capturedAt)).toBeGreaterThanOrEqual(refundedAt.getTime())
    expect(confirmed.reference.sourceVersion).toBe(early.reference.sourceVersion + 1)
    expect(confirmed.snapshot.facts).toEqual(early.snapshot.facts)
    expect(confirmed.reference.snapshotHash).not.toBe(early.reference.snapshotHash)
    expect((await journal.observe(source, 'funnel')).reference).toEqual(confirmed.reference)
    const [retained] =
      await conn.sql`select body from payments.entitlement_source_snapshots where source_id=${source.id} and source_version=${early.reference.sourceVersion}`
    expect(retained?.body).toEqual(early.snapshot)
    expect(original.reference.sourceVersion).toBeLessThan(early.reference.sourceVersion)
    expect(
      await conn.sql`select * from payments.outbox where event_name='entitlement_source.changed'`,
    ).toHaveLength(3)
  }, 10000)
  test('a rejected outbox insert rolls back the money mutation, snapshot and head', async () => {
    const { source } = await oneTime()
    const first = await journal.observe(source, 'funnel')
    await conn.sql`create function payments.reject_financial_pointer() returns trigger language plpgsql as $$
      begin if new.event_name='entitlement_source.changed' then raise exception 'controlled outbox failure'; end if; return new; end $$`
    await conn.sql`create trigger reject_financial_pointer before insert on payments.outbox for each row execute function payments.reject_financial_pointer()`
    try {
      const failed = await rejection(
        journal.transact(source, 'funnel', async (tx) => {
          await tx
            .update(payments)
            .set({ status: 'REFUNDED', metadata: { refundedAt: '2026-11-30T10:00:00.000Z' } })
            .where(eq(payments.id, source.id))
        }),
      )
      expect(failed).not.toBeNull()
      const [row] = await conn.sql`select status from payments.payments where id=${source.id}`
      expect(row?.status).toBe('PAID')
      expect((await journal.observe(source, 'funnel')).reference).toEqual(first.reference)
      expect(await conn.sql`select * from payments.entitlement_source_snapshots`).toHaveLength(1)
    } finally {
      await conn.sql`drop trigger reject_financial_pointer on payments.outbox`
      await conn.sql`drop function payments.reject_financial_pointer()`
    }
  })
  test('two independent connections serialize a source and produce unique consecutive versions', async () => {
    const { source } = await oneTime()
    await journal.observe(source, 'funnel')
    let entered!: () => void, release!: () => void
    const firstEntered = new Promise<void>((resolve) => {
      entered = resolve
    })
    const continueFirst = new Promise<void>((resolve) => {
      release = resolve
    })
    const first = journal.transact(source, 'funnel', async (tx) => {
      await tx
        .update(payments)
        .set({ paidAt: new Date('2026-11-29T11:00:00.000Z') })
        .where(eq(payments.id, source.id))
      entered()
      await continueFirst
    })
    await firstEntered
    const second = new DrizzleFinancialSourceJournal(other.db).transact(
      source,
      'funnel',
      async (tx) => {
        await tx
          .update(payments)
          .set({ status: 'REFUNDED', metadata: { refundedAt: '2026-11-30T10:00:00.000Z' } })
          .where(eq(payments.id, source.id))
      },
    )
    release()
    const results = await Promise.all([first, second])
    expect(results.map((result) => result.reference.sourceVersion)).toEqual([2, 3])
    const current = await journal.observe(source, 'funnel')
    expect(current.reference.sourceVersion).toBe(3)
    expect(current.snapshot.facts.status).toBe('REFUNDED')
    expect(
      await conn.sql`select * from payments.outbox where event_name='entitlement_source.changed'`,
    ).toHaveLength(3)
  })
  test('paid child does not confirm the parent ledger; ledger confirmation changes the same source', async () => {
    const { source, child, parent } = await recurring()
    const pending = await journal.observe(source, 'funnel')
    expect(pending.snapshot.facts.captures[0]?.ledgerConfirmed).toBe(false)
    const record = {
      subscriptionId: parent.id,
      consumerId: 'funnel',
      provider: parent.provider,
      providerSubscriptionId: parent.providerSubscriptionId!,
      chargeId: child.providerPaymentId!,
      paidAt: new Date('2026-11-29T10:00:00.000Z'),
    }
    await new DrizzleSubscriptionRepository(conn.db).recordPaidCycle(record)
    const confirmed = await journal.observe(source, 'funnel')
    expect(confirmed.reference.sourceVersion).toBe(pending.reference.sourceVersion + 1)
    expect(confirmed.snapshot.facts.captures[0]?.ledgerConfirmed).toBe(true)
    expect(confirmed.snapshot.facts.captures[0]?.billingPeriod?.startsAt).toBe(
      '2026-11-20T10:00:00.000Z',
    )
    await new DrizzleSubscriptionRepository(other.db).recordPaidCycle(record)
    expect((await journal.observe(source, 'funnel')).reference).toEqual(confirmed.reference)
    expect(
      await rejection(journal.observe({ kind: 'payment', id: child.id }, 'funnel')),
    ).not.toBeNull()
  })
  test('repair of an old parent receipt publishes a new source version without counting money twice', async () => {
    const { source, child, parent } = await recurring()
    const repo = new DrizzleSubscriptionRepository(conn.db)
    const restored = await repo.findById(parent.id)
    if (!restored) throw new Error('Controlled parent missing')
    restored.recordCharge(child.providerPaymentId!)
    await repo.save(restored)
    await conn.sql`delete from payments.subscription_paid_cycles where subscription_id=${parent.id}`
    const before = await journal.observe(source, 'funnel')
    expect(before.snapshot.facts.captures[0]?.ledgerConfirmed).toBe(false)
    await repo.recordPaidCycle({
      subscriptionId: parent.id,
      consumerId: parent.consumerId,
      provider: parent.provider,
      providerSubscriptionId: parent.providerSubscriptionId!,
      chargeId: child.providerPaymentId!,
      paidAt: new Date('2026-11-29T10:00:00.000Z'),
    })
    const after = await journal.observe(source, 'funnel')
    expect(after.reference.sourceVersion).toBe(before.reference.sourceVersion + 1)
    expect(after.snapshot.facts.captures[0]?.ledgerConfirmed).toBe(true)
    expect((await repo.findById(parent.id))?.toSnapshot().cyclesCompleted).toBe(1)
  })
  test('refund saved through the actual child repository advances the parent source and preserves unknown dates', async () => {
    const { source, child } = await recurring()
    const previous = await journal.observe(source, 'funnel')
    const repo = new DrizzlePaymentRepository(conn.db),
      paid = await repo.findById(child.id)
    if (!paid) throw new Error('Controlled child missing')
    paid.refund()
    await repo.save(paid)
    const current = await journal.observe(source, 'funnel')
    expect(current.reference.sourceVersion).toBe(previous.reference.sourceVersion + 1)
    expect(current.snapshot.facts.captures[0]).toMatchObject({
      state: 'REFUNDED',
      refundedAt: null,
      billingPeriod: previous.snapshot.facts.captures[0]?.billingPeriod,
    })
  })
  test('renewal cancellation preserves paid coverage and telemetry does not create a financial version', async () => {
    const { source } = await recurring()
    const initial = await journal.observe(source, 'funnel')
    await conn.db
      .update(subscriptions)
      .set({ cyclesCompleted: 900, lastReconciledAt: new Date(), updatedAt: new Date() })
      .where(eq(subscriptions.id, source.id))
    expect((await journal.observe(source, 'funnel')).reference).toEqual(initial.reference)
    const canceled = await journal.transact(source, 'funnel', async (tx) => {
      await tx
        .update(subscriptions)
        .set({ status: 'CANCELED', canceledAt: new Date('2026-11-30T10:00:00.000Z') })
        .where(eq(subscriptions.id, source.id))
    })
    expect(canceled.reference.sourceVersion).toBe(initial.reference.sourceVersion + 1)
    expect(canceled.snapshot.facts.captures).toEqual(initial.snapshot.facts.captures)
    expect(canceled.snapshot.facts.renewalStoppedAt).toBe('2026-11-30T10:00:00.000Z')
  })
  test('empty full sources retain a head; owner mismatch rolls back writes and never exposes evidence', async () => {
    const { source, child } = await recurring()
    const initial = await journal.observe(source, 'funnel')
    expect(
      await rejection(
        journal.transact(source, 'other-consumer', async (tx) => {
          await tx
            .update(subscriptions)
            .set({ status: 'EXPIRED' })
            .where(eq(subscriptions.id, source.id))
        }),
      ),
    ).not.toBeNull()
    expect((await journal.observe(source, 'funnel')).reference).toEqual(initial.reference)
    const emptied = await journal.transact(source, 'funnel', async (tx) => {
      await tx.update(payments).set({ status: 'CANCELED' }).where(eq(payments.id, child.id))
    })
    expect(emptied.snapshot.facts.captures).toEqual([])
    expect(emptied.reference.sourceVersion).toBe(initial.reference.sourceVersion + 1)
    expect(
      await conn.sql`select * from payments.entitlement_source_heads where source_id=${source.id}`,
    ).toHaveLength(1)
  })
  test('malformed recorded periods and conflicting child contracts fail closed without new versions', async () => {
    const { source, child } = await recurring()
    await journal.observe(source, 'funnel')
    await conn.sql`update payments.payments set cycle_access=${JSON.stringify({ version: 99, kind: 'VERIFIED_PERIOD' })}::jsonb where id=${child.id}`
    expect(await rejection(journal.observe(source, 'funnel'))).not.toBeNull()
    await conn.db
      .update(payments)
      .set({
        cycleAccess: null,
        metadata: { purchaseContractId: crypto.randomUUID(), purchaseContractHash: 'c'.repeat(64) },
      })
      .where(eq(payments.id, child.id))
    expect(await rejection(journal.observe(source, 'funnel'))).not.toBeNull()
    expect(
      await conn.sql`select * from payments.entitlement_source_snapshots where source_id=${source.id}`,
    ).toHaveLength(2)
  })
  test('immutable snapshots and monotonic heads are protected in SQL', async () => {
    const { source } = await oneTime()
    await journal.observe(source, 'funnel')
    expect(
      await rejection(
        conn.sql`update payments.entitlement_source_snapshots set content_hash=${'c'.repeat(64)} where source_id=${source.id}`,
      ),
    ).not.toBeNull()
    expect(
      await rejection(
        conn.sql`update payments.entitlement_source_heads set source_version=source_version where source_id=${source.id}`,
      ),
    ).not.toBeNull()
    expect(
      await rejection(
        conn.sql`delete from payments.entitlement_source_heads where source_id=${source.id}`,
      ),
    ).not.toBeNull()
    expect(
      await rejection(
        conn.sql`delete from payments.entitlement_source_snapshots where source_id=${source.id}`,
      ),
    ).not.toBeNull()
    expect(
      await rejection(conn.sql`insert into payments.entitlement_source_snapshots
      (source_kind,source_id,source_version,consumer_id,event_id,content_hash,snapshot_hash,body,captured_at)
      select source_kind,source_id,2,consumer_id,${crypto.randomUUID()},content_hash,snapshot_hash,
        jsonb_set(body,'{sourceVersion}','2'::jsonb),captured_at from payments.entitlement_source_snapshots
      where source_id=${source.id} and source_version=1`),
    ).not.toBeNull()
    expect(
      await conn.sql`select * from payments.entitlement_source_snapshots where source_id=${source.id}`,
    ).toHaveLength(1)
  })
  test('an exact old paid pointer resolves to the latest refunded source; wrong owner/hash/event sees no evidence', async () => {
    const { source, payment } = await oneTime()
    const oldPaid = await journal.observe(source, 'funnel')
    const repo = new DrizzlePaymentRepository(conn.db),
      paid = await repo.findById(payment.id)
    if (!paid) throw new Error('Controlled payment missing')
    paid.refund({ refundedAt: new Date('2026-11-30T10:00:00.000Z') })
    await repo.save(paid)
    const result = await journal.resolveCurrent(oldPaid.reference, 'funnel')
    expect(result.reference.sourceVersion).toBe(oldPaid.reference.sourceVersion + 1)
    expect(result.snapshot.facts.status).toBe('REFUNDED')
    expect(result.snapshot.facts.captures[0]?.refundedAt).toBe('2026-11-30T10:00:00.000Z')
    for (const input of [
      { reference: oldPaid.reference, consumer: 'other' },
      { reference: { ...oldPaid.reference, snapshotHash: 'c'.repeat(64) }, consumer: 'funnel' },
      { reference: { ...oldPaid.reference, eventId: crypto.randomUUID() }, consumer: 'funnel' },
    ])
      expect(
        await rejection(journal.resolveCurrent(input.reference, input.consumer)),
      ).toMatchObject({ code: 'FINANCIAL_SOURCE_NOT_FOUND' })
    expect(
      await conn.sql`select * from payments.entitlement_source_snapshots where source_id=${source.id}`,
    ).toHaveLength(2)
  })
  test('financial dead letters survive retention and a reviewed replay enqueues the same version only once', async () => {
    const { source } = await oneTime(),
      original = await journal.observe(source, 'funnel')
    const outbox = new DrizzleOutboxRepository(conn.db)
    const failed = await outbox.processPending(20, 1, async () => {
      throw new Error('Controlled publisher failure')
    })
    expect(failed.dead).toBeGreaterThan(0)
    await conn.sql`update payments.outbox set created_at='2000-01-01T00:00:00Z'`
    expect(await outbox.cleanup(new Date('2026-01-01T00:00:00.000Z'))).toBeGreaterThan(0)
    const retained = await conn.sql`select id,status from payments.outbox`
    expect(retained).toHaveLength(1)
    expect(retained[0]).toMatchObject({ id: original.reference.eventId, status: 'DEAD' })
    // Controlled operator replay only in the disposable fixture, not a product
    // endpoint or an unreviewed automatic retry of poison messages.
    await conn.sql`update payments.outbox set status='PENDING', attempt_count=0 where id=${original.reference.eventId}`
    const deliveries = new DrizzleWebhookDeliveryRepository(other.db)
    const publisher = new InProcessEventPublisher(silentLogger)
    registerPaymentEventHandlers(
      publisher,
      deliveries,
      new InMemoryConsumerRepository(),
      silentLogger,
    )
    expect(await outbox.processPending(20, 8, (message) => publisher.publish(message))).toEqual({
      published: 1,
      failed: 0,
      dead: 0,
    })
    // Re-publishing after an ambiguous publisher commit does not duplicate it.
    const event = {
      id: original.reference.eventId,
      aggregateId: source.id,
      eventName: 'entitlement_source.changed',
      payload: original.reference,
      createdAt: new Date(),
      attemptCount: 1,
    }
    await publisher.publish(event)
    const queued =
      await conn.sql`select dedup_key,payload,status from payments.webhook_deliveries where event_name='entitlement_source.changed'`
    expect(queued).toHaveLength(1)
    expect(queued[0]).toMatchObject({
      dedup_key: original.reference.eventId,
      payload: original.reference,
      status: 'PENDING',
    })
    expect(await deliveries.cleanup(new Date('9999-01-01T00:00:00.000Z'))).toBe(0)
    expect((await journal.resolveCurrent(original.reference, 'funnel')).reference).toEqual(
      original.reference,
    )
  })
})

async function rejection(work: Promise<unknown> | PromiseLike<unknown>): Promise<unknown> {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

function postgresFailure(value: unknown): { code?: string; constraint?: string } {
  for (let depth = 0; depth < 4 && value !== null && typeof value === 'object'; depth++) {
    if ('code' in value && typeof value.code === 'string')
      return {
        code: value.code,
        constraint:
          'constraint_name' in value && typeof value.constraint_name === 'string'
            ? value.constraint_name
            : undefined,
      }
    if (!('cause' in value)) break
    value = value.cause
  }
  return {}
}
