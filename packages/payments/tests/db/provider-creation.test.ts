import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import type { CreateSubscriptionCommand } from '../../src/application/create-subscription/create-subscription.command'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import type { ProcessPaymentCommand } from '../../src/application/process-payment/process-payment.command'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import { ReceiveProviderNotificationService } from '../../src/application/receive-provider-notification/receive-provider-notification.service'
import { RecoverProviderCreationService } from '../../src/application/recover-provider-creation/recover-provider-creation.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { parseCreatedCharge } from '../../src/infrastructure/gateways/efi/efi-creation-observation'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzleIdempotencyStore } from '../../src/infrastructure/persistence/drizzle/idempotency.store'
import {
  DrizzlePaymentRepository,
  snapshotToRow,
} from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleProviderNotificationQueue } from '../../src/infrastructure/persistence/drizzle/provider-notification-queue.repository'
import { payments as paymentRows } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleSubscriptionPlanRegistry } from '../../src/infrastructure/persistence/drizzle/subscription-plan-registry.repository'
import { DrizzleWebhookInbox } from '../../src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { InMemoryRateLimiter } from '../../src/infrastructure/security/rate-limiter'
import { ChargeCreationWorker } from '../../src/infrastructure/workers/charge-creation-worker'
import { ProviderNotificationWorker } from '../../src/infrastructure/workers/provider-notification-worker'
import { ReconciliationWorker } from '../../src/infrastructure/workers/reconciliation-worker'
import { webhooksRoutes } from '../../src/interfaces/http/routes/webhooks.routes'
import { FakePixGateway, silentLogger } from '../fakes/in-memory'

const environment = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env)
  : null

describe.skipIf(!environment)('provider creation: owned PostgreSQL', () => {
  let conn: DbConnection
  let other: DbConnection
  let payments: DrizzlePaymentRepository
  let subscriptions: DrizzleSubscriptionRepository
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
    payments = new DrizzlePaymentRepository(conn.db)
    subscriptions = new DrizzleSubscriptionRepository(conn.db)
  })
  afterAll(async () => {
    await other?.close()
    await conn?.close()
  })
  beforeEach(async () => {
    // Each scenario gets a new provider fake, including a new plan registry.
    // Its local SQL plan cache must have the same lifetime as that remote state.
    await conn.sql`truncate payments.subscription_plans, payments.entitlement_source_heads, payments.entitlement_source_snapshots,
      payments.payments, payments.subscriptions, payments.outbox, payments.idempotency_keys, payments.provider_notification_requests restart identity cascade`
  })

  async function payment(mode: 'SYNC' | 'ASYNC' = 'SYNC') {
    const draft = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    draft.prepareProviderCreation(mode, 'original-hash')
    await payments.save(draft)
    const stored = await payments.findById(draft.id)
    if (!stored) throw new Error('Missing durable payment')
    return stored
  }

  test.each([
    'BOLETO',
    'CREDIT_CARD',
  ] as const)('manual settlement binds the same SQL %s identity but cannot create money; later actual paid receipt settles once', async (method) => {
    const chargeId = (
      1n + BigInt(`0x${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`)
    ).toString()
    const draft = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method:
        method === 'BOLETO'
          ? PaymentMethod.boleto()
          : PaymentMethod.creditCard({
              token: 'transient-fixture',
              brand: 'visa',
              last4: '4242',
              installments: 1,
            }),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    draft.prepareProviderCreation('SYNC', 'original-fixture-hash')
    await payments.save(draft)
    let current = (await payments.findById(draft.id))!
    current.startProviderCreation(crypto.randomUUID(), new Date())
    await payments.save(current)
    current = (await payments.findById(draft.id))!
    current.markProviderCreationUnknown()
    await payments.save(current)
    const native = {
      data: {
        charge_id: Number(chargeId),
        custom_id: draft.id,
        total: 2700,
        items: [{ value: 2700, amount: 1 }],
        status: 'settled',
        paid_at: new Date().toISOString(),
        payment: {
          method: method === 'BOLETO' ? 'banking_billet' : 'credit_card',
          created_at: new Date().toISOString(),
        },
      },
    }
    const gateway = new FakePixGateway()
    gateway.notificationChargeIds = [chargeId]
    gateway.observeInvoiceCharge = async (id) => parseCreatedCharge(native, id)
    gateway.observeCreatedCharge = async (input) => parseCreatedCharge(native, input.id)
    const recovery = new RecoverProviderCreationService(payments, subscriptions, gateway)
    const handler = new HandleBoletoNotificationService(
      payments,
      gateway,
      new DrizzleWebhookInbox(conn.db),
      silentLogger,
      undefined,
      recovery,
    )
    const queue = new DrizzleProviderNotificationQueue(conn.db)
    const worker = new ProviderNotificationWorker(queue, handler, silentLogger)
    await queue.enqueue('controlled-manual-settlement')
    await worker.tick()
    expect((await payments.findById(draft.id))?.providerPaymentId).toBe(chargeId)
    expect((await payments.findById(draft.id))?.status).toBe('PENDING')
    expect((await payments.findById(draft.id))?.paidAt).toBeNull()
    const [review] =
      await conn.sql`select last_outcome,last_reason from payments.provider_notification_requests`
    expect(review).toMatchObject({
      last_outcome: 'REVIEW',
      last_reason: 'PROVIDER_EVIDENCE_INVALID',
    })
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    expect(
      (await journal.observe({ kind: 'payment', id: draft.id }, 'funnel')).snapshot.facts.captures,
    ).toEqual([])
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]!.n,
    ).toBe(0)
    native.data.status = 'paid'
    native.data.paid_at = new Date().toISOString()
    await queue.enqueue('controlled-manual-settlement')
    await worker.tick()
    expect((await payments.findById(draft.id))?.status).toBe('PAID')
    expect((await payments.findById(draft.id))?.paidAt).toEqual(new Date(native.data.paid_at))
    expect(
      (await journal.observe({ kind: 'payment', id: draft.id }, 'funnel')).snapshot.facts.captures,
    ).toHaveLength(1)
    expect(
      (
        await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
      )[0]!.n,
    ).toBe(1)
    expect(gateway.createdCount + gateway.boletoCreatedCount + gateway.cardCreatedCount).toBe(0)
  })

  test('operational permission survives reload without inventing financial changes', async () => {
    let stored = await payment()
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const source = { kind: 'payment' as const, id: stored.id }
    const before = await journal.observe(source, 'funnel')
    const executionId = crypto.randomUUID()
    stored.startProviderCreation(executionId, new Date())
    await payments.save(stored)
    stored = (await payments.findById(stored.id))!
    expect(stored.providerCreation?.executionId).toBe(executionId)
    stored.markProviderCreationUnknown()
    await payments.save(stored)
    const after = await journal.observe(source, 'funnel')
    expect(after.reference).toEqual(before.reference)
    expect((await payments.findById(stored.id))?.providerCreation?.state).toBe('UNKNOWN')
    const [count] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name = 'entitlement_source.changed'`
    expect(count?.n).toBe(1)
  })

  test('subscription preparation and execution preserve pending status and zero cycles', async () => {
    const draft = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(9700),
      intervalMonths: 1,
      providerPlanId: 'controlled-plan',
      card: { brand: 'visa', last4: '4242' },
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    draft.prepareProviderCreation('SYNC', 'original-hash')
    await subscriptions.save(draft)
    const stored = await subscriptions.findById(draft.id)
    if (!stored) throw new Error('Missing durable subscription')
    stored.startProviderCreation(crypto.randomUUID(), new Date())
    await subscriptions.save(stored)
    const after = await subscriptions.findById(draft.id)
    expect(after?.providerCreation?.state).toBe('EXECUTING')
    expect(after?.status).toBe('PENDING')
    expect(after?.cyclesCompleted).toBe(0)
    expect(after?.providerSubscriptionId).toBeNull()
    expect(
      await rejected(
        conn.sql`update payments.subscriptions set provider_creation = null where id = ${draft.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_transition' })
  })

  async function rejected(
    promise: PromiseLike<unknown>,
  ): Promise<{ code: unknown; constraint: unknown } | null> {
    try {
      await promise
      return null
    } catch (failure) {
      let error: unknown = failure
      while (error instanceof Error && error.cause) error = error.cause
      return error && typeof error === 'object'
        ? { code: Reflect.get(error, 'code'), constraint: Reflect.get(error, 'constraint_name') }
        : { code: null, constraint: null }
    }
  }

  test('two real connections can authorize only one execution', async () => {
    const stored = await payment()
    const competing = new DrizzlePaymentRepository(other.db)
    const first = await payments.findById(stored.id)
    const second = await competing.findById(stored.id)
    if (!first || !second) throw new Error('Missing competing sources')
    first.startProviderCreation(crypto.randomUUID(), new Date())
    second.startProviderCreation(crypto.randomUUID(), new Date())
    const outcomes = await Promise.allSettled([payments.save(first), competing.save(second)])
    expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const final = await payments.findById(stored.id)
    expect(final?.providerCreation?.state).toBe('EXECUTING')
    expect([first.providerCreation?.executionId, second.providerCreation?.executionId]).toContain(
      final?.providerCreation?.executionId,
    )
  })

  test('SQL refuses erasing or changing a durable execution', async () => {
    const stored = await payment()
    stored.startProviderCreation(crypto.randomUUID(), new Date())
    await payments.save(stored)
    for (const value of [
      null,
      { ...stored.providerCreation, state: 'PREPARED', executionId: null, startedAt: null },
      { ...stored.providerCreation, executionId: crypto.randomUUID() },
      { ...stored.providerCreation, requestHash: 'another-hash' },
    ]) {
      const result = await rejected(
        conn.sql`update payments.payments set provider_creation = ${value === null ? null : JSON.stringify(value)}::jsonb where id = ${stored.id}`,
      )
      expect(result).toEqual({ code: '23514', constraint: 'provider_creation_transition' })
    }
    expect((await payments.findById(stored.id))?.providerCreation).toEqual(stored.providerCreation)
  })

  test('old worker cannot claim synchronous or legacy unknown operations', async () => {
    const stored = await payment()
    const queued = await payment('ASYNC')
    const legacy = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    await payments.save(legacy)
    for (const id of [stored.id, queued.id, legacy.id]) {
      expect(
        await rejected(
          conn.sql`update payments.payments set charge_claimed_at = clock_timestamp(), charge_attempts = charge_attempts + 1 where id = ${id}`,
        ),
      ).toEqual({ code: '23514', constraint: 'provider_creation_claim' })
    }
  })

  test('SQL refuses malformed data and unproved legacy preparation', async () => {
    const stored = await payment()
    const malformed = { ...stored.providerCreation, state: 'UNKNOWN', executionId: null }
    expect(
      await rejected(
        conn.sql`update payments.payments set provider_creation = ${JSON.stringify(malformed)}::jsonb where id = ${stored.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_shape' })
    const legacy = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    await payments.save(legacy)
    const unknownHash = {
      version: 1,
      mode: 'SYNC',
      requestHash: null,
      state: 'PREPARED',
      executionId: null,
      startedAt: null,
    }
    expect(
      await rejected(
        conn.sql`update payments.payments set provider_creation = ${JSON.stringify(unknownHash)}::jsonb where id = ${legacy.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_shape' })
    const executing = {
      ...stored.providerCreation,
      state: 'EXECUTING',
      executionId: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
    }
    expect(
      await rejected(
        conn.sql`update payments.payments set provider_creation = ${JSON.stringify(executing)}::jsonb where id = ${legacy.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_transition' })
    const fabricatedHash = { ...stored.providerCreation }
    expect(
      await rejected(
        conn.sql`update payments.payments set provider_creation = ${JSON.stringify(fabricatedHash)}::jsonb where id = ${legacy.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_transition' })
    const legacyPrepared = { ...unknownHash, mode: 'ASYNC' }
    await conn.sql`update payments.payments set provider_creation = ${JSON.stringify(legacyPrepared)}::jsonb where id = ${legacy.id}`
    expect((await payments.findById(legacy.id))?.providerCreation?.requestHash).toBeNull()
  })

  test('confirmation and its source outbox roll back together', async () => {
    const stored = await payment()
    stored.startProviderCreation(crypto.randomUUID(), new Date())
    await payments.save(stored)
    const current = await payments.findById(stored.id)
    if (!current) throw new Error('Missing execution')
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const source = { kind: 'payment' as const, id: stored.id }
    const before = await journal.observe(source, 'funnel')
    await conn.sql`create function payments.reject_creation_pointer() returns trigger language plpgsql as $$
      begin if new.event_name='entitlement_source.changed' then raise exception 'controlled creation outbox failure'
        using errcode='23514', constraint='controlled_creation_outbox'; end if; return new; end $$`
    await conn.sql`create trigger reject_creation_pointer before insert on payments.outbox for each row execute function payments.reject_creation_pointer()`
    try {
      current.registerProviderCharge({ providerPaymentId: 'controlled-charge' })
      current.markPaid()
      expect(await rejected(payments.save(current))).toEqual({
        code: '23514',
        constraint: 'controlled_creation_outbox',
      })
      const retained = await payments.findById(stored.id)
      expect(retained?.providerCreation?.state).toBe('EXECUTING')
      expect(retained?.providerPaymentId).toBeNull()
      expect(retained?.status).toBe('PENDING')
      expect((await journal.observe(source, 'funnel')).reference).toEqual(before.reference)
    } finally {
      await conn.sql`drop trigger reject_creation_pointer on payments.outbox`
      await conn.sql`drop function payments.reject_creation_pointer()`
    }
    await payments.save(current)
    expect((await payments.findById(stored.id))?.providerCreation?.state).toBe('CONFIRMED')
  })

  test('SQL requires the external identity to agree with confirmed state', async () => {
    const stored = await payment()
    stored.startProviderCreation(crypto.randomUUID(), new Date())
    await payments.save(stored)
    const confirmed = { ...stored.providerCreation, state: 'CONFIRMED' }
    expect(
      await rejected(
        conn.sql`update payments.payments set provider_creation = ${JSON.stringify(confirmed)}::jsonb where id = ${stored.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_identity' })
    expect(
      await rejected(
        conn.sql`update payments.payments set provider_payment_id = 'another' where id = ${stored.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_identity' })
    expect(
      await rejected(
        conn.sql`update payments.payments set amount_in_cents = 1 where id = ${stored.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'provider_creation_identity' })
  })

  test.each([
    'PIX',
    'BOLETO',
    'CREDIT_CARD',
  ] as const)('real producer retains %s identity after a lost response and reservation cleanup', async (method) => {
    const gateway = new FakePixGateway()
    let externalId = ''
    const observations: unknown[] = []
    async function inspect(id: string) {
      const actual = await payments.findById(id)
      observations.push({
        status: actual?.status,
        creation: actual?.providerCreation?.state,
        token: actual?.card?.token,
      })
    }
    if (method === 'PIX') {
      const create = gateway.createPixCharge.bind(gateway)
      gateway.createPixCharge = async (input) => {
        await inspect(input.paymentId)
        externalId = (await create(input)).providerPaymentId
        throw new Error('Controlled lost reply')
      }
    } else if (method === 'BOLETO') {
      const create = gateway.createBoletoCharge.bind(gateway)
      gateway.createBoletoCharge = async (input) => {
        await inspect(input.paymentId)
        externalId = (await create(input)).providerPaymentId
        throw new Error('Controlled lost reply')
      }
    } else {
      const create = gateway.createCardCharge.bind(gateway)
      gateway.createCardCharge = async (input) => {
        await inspect(input.paymentId)
        externalId = (await create(input)).providerPaymentId
        throw new Error('Controlled lost reply')
      }
    }
    const idempotency = new DrizzleIdempotencyStore(conn.db)
    const service = new ProcessPaymentService(
      payments,
      gateway,
      idempotency,
      {
        pixKey: 'controlled-key',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation: false,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )
    const command: ProcessPaymentCommand = {
      consumerId: 'funnel',
      idempotencyKey: crypto.randomUUID(),
      requestHash: `controlled-${method}`,
      amountInCents: 2700,
      method,
      card: { token: 'transient-token', brand: 'visa', last4: '4242', installments: 1 },
      customer: {
        name: 'Controlled buyer',
        email: 'buyer@example.invalid',
        document: '52998224725',
        phone: '11999998888',
        address: {
          street: 'Rua A',
          number: '100',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    }
    const first = await service.execute(command)
    expect(observations).toEqual([{ status: 'PENDING', creation: 'EXECUTING', token: undefined }])
    expect((await payments.findById(first.id))?.providerCreation?.state).toBe('UNKNOWN')
    await conn.sql`update payments.idempotency_keys set expires_at = clock_timestamp() - interval '1 second'`
    await idempotency.cleanupExpired()
    const again = await service.execute(command)
    expect(again.id).toBe(first.id)
    expect(gateway.createdCount + gateway.boletoCreatedCount + gateway.cardCreatedCount).toBe(1)
    const [count] = await conn.sql`select count(*)::int n from payments.payments`
    expect(count?.n).toBe(1)
    const inbox = new DrizzleWebhookInbox(conn.db)
    const recovery = new RecoverProviderCreationService(payments, subscriptions, gateway)
    const cycles = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      inbox,
      silentLogger,
      undefined,
      recovery,
    )
    const handler = new HandleBoletoNotificationService(
      payments,
      gateway,
      inbox,
      silentLogger,
      cycles,
      recovery,
    )
    const pix = new HandleProviderWebhookService(payments, gateway, inbox, silentLogger, recovery)
    const eventId = method === 'PIX' ? externalId : `cobrancas:${externalId}:PAID`
    await inbox.registerIfNew({
      provider: 'EFI',
      eventId,
      eventType: 'controlled-fixture-claim',
      payload: {},
    })
    gateway.notificationChargeIds = [externalId]
    if (method === 'PIX') await pix.execute({ items: [{ txid: externalId, endToEndId: eventId }] })
    else
      expect(await handler.execute({ token: 'controlled-token' })).toEqual({
        kind: 'RETRY',
        reason: 'EVENT_BUSY',
      })
    expect(await inbox.isProcessed('EFI', eventId)).toBe(false)
    expect((await payments.findById(first.id))?.status).toBe('PENDING')
    await conn.sql`update payments.webhook_events set payload = jsonb_set(payload, '{__processingStartedAt}', '"2020-01-01T00:00:00.000Z"'::jsonb) where provider='EFI' and provider_event_id=${eventId}`
    for (let repeat = 0; repeat < 2; repeat++) {
      const queue = new DrizzleProviderNotificationQueue(conn.db)
      const app = new Elysia().use(
        webhooksRoutes({
          receiveProviderNotification: new ReceiveProviderNotificationService(queue),
          logger: silentLogger,
          rateLimiter: new InMemoryRateLimiter(600),
        }),
      )
      const response = await app.handle(
        new Request(`http://localhost/webhooks/efi/${method === 'PIX' ? 'pix' : 'cobrancas'}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(
            method === 'PIX'
              ? { pix: [{ txid: externalId }] }
              : { notification: 'controlled-token' },
          ),
        }),
      )
      expect(response.status).toBe(200)
      if (repeat === 0) expect((await payments.findById(first.id))?.status).toBe('PENDING')
      const [interrupted] = await queue.claim(1, 60_000)
      // Efí already considers this token received. Simulate process loss before local handling/ACK.
      if (!interrupted) throw new Error('Expected durable receipt')
      if (interrupted.kind === 'TOKEN') await gateway.getNotification(interrupted.token)
      else await gateway.observeCreatedCharge({ method: 'PIX', id: interrupted.txid })
      await conn.sql`update payments.provider_notification_requests set lease_until=clock_timestamp()-interval '1 second'`
      const restartedQueue = new DrizzleProviderNotificationQueue(other.db)
      if (repeat === 0)
        restartedQueue.finish = async () => {
          throw new Error('Controlled ACK loss after financial commit')
        }
      const restarted = new ProviderNotificationWorker(
        restartedQueue,
        handler,
        silentLogger,
        undefined,
        pix,
      )
      await restarted.tick()
      if (repeat === 0) {
        expect((await payments.findById(first.id))?.status).toBe('PAID')
        const [unfinished] =
          await conn.sql`select completed_version from payments.provider_notification_requests`
        expect(unfinished!.completed_version).toBe(0n)
        await conn.sql`update payments.provider_notification_requests set lease_until=clock_timestamp()-interval '1 second'`
        await new ProviderNotificationWorker(
          new DrizzleProviderNotificationQueue(other.db),
          handler,
          silentLogger,
          undefined,
          pix,
        ).tick()
      }
      expect(await queue.finish(interrupted!, { kind: 'COMPLETE' })).toBe(false)
      const [receipt] =
        await conn.sql`select requested_version,completed_version,last_outcome from payments.provider_notification_requests`
      expect(receipt!.completed_version).toBe(receipt!.requested_version)
      expect(receipt!.last_outcome).toBe('COMPLETE')
    }
    expect(await inbox.isProcessed('EFI', eventId)).toBe(true)
    expect((await payments.findById(first.id))?.status).toBe('PAID')
    expect((await payments.findById(first.id))?.providerCreation?.state).toBe('CONFIRMED')
    expect(gateway.createdCount + gateway.boletoCreatedCount + gateway.cardCreatedCount).toBe(1)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(events?.n).toBe(1)
    if (method === 'PIX') {
      const observation = gateway.creationChargeObservations.get(externalId)
      if (!observation) throw new Error('Expected actual created Pix observation')
      gateway.creationChargeObservations.set(externalId, {
        ...observation,
        reviewReason: 'REFUND_OBSERVED',
        paidAt: null,
      })
      const queue = new DrizzleProviderNotificationQueue(other.db)
      await queue.enqueuePix([externalId])
      await new ProviderNotificationWorker(queue, handler, silentLogger, undefined, pix).tick()
      const [receipt] =
        await conn.sql`select last_outcome,last_reason,requested_version,completed_version
        from payments.provider_notification_requests where pix_txid=${externalId}`
      expect(receipt).toMatchObject({
        last_outcome: 'REVIEW',
        last_reason: 'REFUND_REQUIRES_REVIEW',
      })
      expect(receipt!.completed_version).toBeLessThan(receipt!.requested_version)
      expect(
        (
          await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
        )[0]?.n,
      ).toBe(1)
    }
  })

  test('concurrent asynchronous claims exclude sync and uncertain legacy rows, and cannot resume after a crash', async () => {
    const sync = await payment('SYNC')
    const queued = await payment('ASYNC')
    const legacy = () =>
      PaymentAggregate.create({
        consumerId: 'funnel',
        amount: Money.fromCents(2700),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      })
    const neverClaimed = legacy()
    await payments.save(neverClaimed)
    const uncertain = legacy()
    // Historical shape: a preceding binary had already claimed it. No execution/hash can be inferred.
    await conn.db.insert(paymentRows).values({
      ...snapshotToRow(uncertain.toSnapshot()),
      chargeAttempts: 1,
      chargeClaimedAt: new Date('2020-01-01T00:00:00.000Z'),
    })
    const competing = new DrizzlePaymentRepository(other.db)
    const batches = await Promise.all([
      payments.claimPendingCharges(10),
      competing.claimPendingCharges(10),
    ])
    const claimed = batches.flat()
    expect(claimed.map((item) => item.payment.id).sort()).toEqual(
      [queued.id, neverClaimed.id].sort(),
    )
    expect(
      claimed.every(
        (item) => item.payment.providerCreation?.state === 'EXECUTING' && item.attempts === 1,
      ),
    ).toBe(true)
    expect(
      claimed.find((item) => item.payment.id === neverClaimed.id)?.payment.providerCreation
        ?.requestHash,
    ).toBeNull()
    expect((await payments.findById(sync.id))?.providerCreation?.state).toBe('PREPARED')
    expect((await payments.findById(uncertain.id))?.providerCreation).toBeNull()
    // Simulate process death after commit and a new worker starting on another connection.
    const gateway = new FakePixGateway()
    await new ChargeCreationWorker(competing, gateway, silentLogger, {
      intervalMs: 1000,
      batchSize: 10,
      pixKey: 'controlled-key',
    }).tick()
    expect(gateway.createdCount).toBe(0)
    expect(await payments.claimPendingCharges(10)).toHaveLength(0)
  })

  test('lost asynchronous boleto response stays UNKNOWN across worker restart without another POST', async () => {
    const gateway = new FakePixGateway()
    const service = new ProcessPaymentService(
      payments,
      gateway,
      new DrizzleIdempotencyStore(conn.db),
      {
        pixKey: 'controlled-key',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation: true,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )
    const view = await service.execute({
      consumerId: 'funnel',
      idempotencyKey: crypto.randomUUID(),
      requestHash: 'original-boleto',
      amountInCents: 2700,
      method: 'BOLETO',
      customer: {
        name: 'Controlled buyer',
        email: 'buyer@example.invalid',
        document: '52998224725',
        phone: '11999998888',
        address: {
          street: 'Rua A',
          number: '100',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    })
    const create = gateway.createBoletoCharge.bind(gateway)
    gateway.createBoletoCharge = async (input) => {
      await create(input)
      throw new Error('Controlled lost reply')
    }
    const options = { intervalMs: 1000, batchSize: 10, pixKey: 'controlled-key' }
    await new ChargeCreationWorker(payments, gateway, silentLogger, options).tick()
    const unknown = await payments.findById(view.id)
    expect(unknown?.providerCreation?.state).toBe('UNKNOWN')
    expect(unknown?.status).toBe('PENDING')
    await new ChargeCreationWorker(
      new DrizzlePaymentRepository(other.db),
      gateway,
      silentLogger,
      options,
    ).tick()
    expect(gateway.boletoCreatedCount).toBe(1)
    expect((await payments.findById(view.id))?.providerCreation?.executionId).toBe(
      unknown?.providerCreation?.executionId,
    )
  })

  test.each([
    false,
    true,
  ])('Pix recovery uses the same SQL identity after lost dispatch or legacy claim crash (legacy=%s)', async (legacy) => {
    const gateway = new FakePixGateway()
    gateway.chargeStatus = 'PENDING'
    let sourceId: string
    if (legacy) {
      const draft = PaymentAggregate.create({
        consumerId: 'funnel',
        amount: Money.fromCents(2700),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      })
      await payments.save(draft)
      const [claimed] = await payments.claimPendingCharges(1)
      sourceId = claimed!.payment.id
      expect(claimed!.payment.txid).toBeNull()
      // Explicit source observation after a crash between the permanent claim and reference retention.
      const txid = gateway.pixCreationReference(sourceId)
      gateway.creationChargeObservations.set(txid, {
        providerPaymentId: txid,
        localReference: txid,
        method: 'PIX',
        currency: 'BRL',
        amountInCents: 2700n,
        status: 'PENDING',
        paidAt: null,
        pixQrCode: { copiaECola: 'ACTUAL-CONTROLLED-CODE' },
      })
    } else {
      const create = gateway.createPixCharge.bind(gateway)
      gateway.createPixCharge = async (input) => {
        const retained = await payments.findById(input.paymentId)
        expect(retained?.txid).toBe(gateway.pixCreationReference(input.paymentId))
        await create(input)
        throw new Error('Controlled lost reply')
      }
      const service = new ProcessPaymentService(
        payments,
        gateway,
        new DrizzleIdempotencyStore(conn.db),
        {
          pixKey: 'controlled-key',
          idempotencyTtlSeconds: 3600,
          idempotencyInFlightTtlSeconds: 120,
          asyncChargeCreation: false,
          boletoDefaultExpiresDays: 3,
        },
        silentLogger,
      )
      sourceId = (
        await service.execute({
          consumerId: 'funnel',
          idempotencyKey: crypto.randomUUID(),
          requestHash: 'original-pix',
          amountInCents: 2700,
          method: 'PIX',
        })
      ).id
    }
    const source = { kind: 'payment' as const, id: sourceId }
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const before = await journal.observe(source, 'funnel')
    await conn.sql`update payments.payments set updated_at = clock_timestamp() - interval '1 day' where id = ${sourceId}`
    const otherPayments = new DrizzlePaymentRepository(other.db)
    const worker = new ReconciliationWorker(otherPayments, gateway, silentLogger, {
      batchSize: 10,
      intervalMs: 1000,
      staleAfterMs: 0,
      creationRecovery: new RecoverProviderCreationService(
        otherPayments,
        new DrizzleSubscriptionRepository(other.db),
        gateway,
      ),
    })
    await worker.tick()
    const bound = await payments.findById(sourceId)
    expect(bound?.providerCreation?.state).toBe('CONFIRMED')
    expect(bound?.status).toBe('PENDING')
    expect(bound?.pixQrCode?.copiaECola).toBeDefined()
    expect((await journal.observe(source, 'funnel')).reference).toEqual(before.reference)
    const txid = gateway.pixCreationReference(sourceId)
    const proof = gateway.creationChargeObservations.get(txid)!
    proof.status = 'PAID'
    proof.paidAt = new Date('2020-01-01T00:00:00.000Z')
    await conn.sql`update payments.payments set updated_at = clock_timestamp() - interval '1 day' where id = ${sourceId}`
    await worker.tick()
    await worker.tick()
    expect((await payments.findById(sourceId))?.status).toBe('PAID')
    expect((await payments.findById(sourceId))?.paidAt).toEqual(proof.paidAt)
    expect(gateway.createCalls).toBe(legacy ? 0 : 1)
    expect(await payments.claimPendingCharges(10)).toHaveLength(0)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(events?.n).toBe(1)
    expect((await journal.observe(source, 'funnel')).reference).not.toEqual(before.reference)
  })

  test('a missing old Pix cannot starve a later payable source across repeated small reconciliation batches', async () => {
    const gateway = new FakePixGateway()
    const sources: PaymentAggregate[] = []
    for (let index = 0; index < 2; index++) {
      const source = await payment()
      source.reservePixCreationReference(gateway.pixCreationReference(source.id))
      source.startProviderCreation(crypto.randomUUID(), new Date())
      await payments.save(source)
      sources.push(source)
    }
    const first = sources[0]!
    const second = sources[1]!
    const txid = gateway.pixCreationReference(second.id)
    gateway.creationChargeObservations.set(txid, {
      providerPaymentId: txid,
      localReference: txid,
      method: 'PIX',
      currency: 'BRL',
      amountInCents: 2700n,
      status: 'PAID',
      paidAt: new Date('2020-01-01T00:00:00.000Z'),
    })
    await conn.sql`update payments.payments set updated_at = clock_timestamp() - interval '2 days' where id = ${first.id}`
    await conn.sql`update payments.payments set updated_at = clock_timestamp() - interval '1 day' where id = ${second.id}`
    const worker = new ReconciliationWorker(payments, gateway, silentLogger, {
      batchSize: 1,
      intervalMs: 1000,
      staleAfterMs: 0,
      creationRecovery: new RecoverProviderCreationService(payments, subscriptions, gateway),
    })
    await worker.tick()
    await worker.tick()
    expect((await payments.findById(first.id))?.status).toBe('PENDING')
    expect((await payments.findById(second.id))?.status).toBe('PAID')
    expect(gateway.createCalls).toBe(0)
  })

  test('concurrent reconciliation selections space reads without locking provider calls or changing financial versions', async () => {
    const ids: string[] = []
    for (let index = 0; index < 5; index++) {
      const source = await payment()
      source.startProviderCreation(crypto.randomUUID(), new Date())
      await payments.save(source)
      ids.push(source.id)
    }
    await conn.sql`update payments.payments set updated_at = clock_timestamp() - interval '1 day' where id = any(${ids}::uuid[])`
    const before = await payments.findById(ids[0]!)
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const reference = (await journal.observe({ kind: 'payment', id: ids[0]! }, 'funnel')).reference
    const batches = await Promise.all([
      payments.findStalePendingCharges(3, 60_000),
      new DrizzlePaymentRepository(other.db).findStalePendingCharges(3, 60_000),
    ])
    const found = batches.flat().map((source) => source.id)
    expect(found).toHaveLength(5)
    expect(new Set(found).size).toBe(5)
    expect(await payments.findStalePendingCharges(5, 60_000)).toHaveLength(0)
    expect((await payments.findById(ids[0]!))?.toSnapshot()).toEqual(before?.toSnapshot())
    expect((await journal.observe({ kind: 'payment', id: ids[0]! }, 'funnel')).reference).toEqual(
      reference,
    )
    await other.sql.begin(async (tx) => {
      await tx`select id from payments.payments where id = any(${ids}::uuid[]) for update nowait`
    })
  })

  test.each([
    'payment',
    'subscription',
  ] as const)('concurrent recovery cannot attach one provider identity to two local sources: %s', async (kind) => {
    const otherPayments = new DrizzlePaymentRepository(other.db)
    const otherSubscriptions = new DrizzleSubscriptionRepository(other.db)
    const ids: string[] = []
    for (let index = 0; index < 2; index++) {
      if (kind === 'payment') {
        const draft = PaymentAggregate.create({
          consumerId: 'funnel',
          amount: Money.fromCents(2700),
          method: PaymentMethod.creditCard({
            token: 'transient',
            brand: 'visa',
            last4: '4242',
            installments: 1,
          }),
          idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        })
        draft.prepareProviderCreation('SYNC', 'original-charge')
        await payments.save(draft)
        const stored = (await payments.findById(draft.id))!
        stored.startProviderCreation(crypto.randomUUID(), new Date())
        await payments.save(stored)
        ids.push(stored.id)
      } else {
        const draft = SubscriptionAggregate.create({
          consumerId: 'funnel',
          amount: Money.fromCents(9700),
          providerPlanId: '3',
          intervalMonths: 1,
          card: { brand: 'visa', last4: '4242' },
          idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        })
        draft.prepareProviderCreation('SYNC', 'original-subscription')
        await subscriptions.save(draft)
        const stored = (await subscriptions.findById(draft.id))!
        stored.startProviderCreation(crypto.randomUUID(), new Date())
        await subscriptions.save(stored)
        ids.push(stored.id)
      }
    }
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const before = await Promise.all(ids.map((id) => journal.observe({ kind, id }, 'funnel')))
    let release = () => {},
      entered = 0
    const barrier = new Promise<void>((resolve) => {
      release = resolve
    })
    const results = await Promise.all(
      ids.map(async (id, index) => {
        const gateway = new FakePixGateway()
        const wait = async () => {
          if (++entered === 2) release()
          await barrier
        }
        gateway.observeCreatedCharge = async () => {
          await wait()
          return {
            providerPaymentId: '391',
            localReference: id,
            method: 'CREDIT_CARD',
            currency: 'BRL',
            amountInCents: 2700n,
            status: 'PAID',
            paidAt: new Date(),
          }
        }
        gateway.observeCreatedSubscription = async () => {
          await wait()
          return {
            providerSubscriptionId: '81',
            localReference: id,
            method: 'CREDIT_CARD',
            currency: 'BRL',
            amountInCents: 9700n,
            status: 'ACTIVE',
            planId: '3',
            intervalMonths: 1,
            repeats: null,
          }
        }
        const recovery = new RecoverProviderCreationService(
          index === 0 ? payments : otherPayments,
          index === 0 ? subscriptions : otherSubscriptions,
          gateway,
        )
        return kind === 'payment'
          ? recovery.recoverCharge({ kind: 'COBRANCAS', chargeId: '391', localReference: id })
          : recovery.recoverSubscription({ providerSubscriptionId: '81', localReference: id })
      }),
    )
    expect(results.filter((result) => result.kind === 'BOUND')).toHaveLength(1)
    expect(results.filter((result) => result.kind === 'REVIEW')).toEqual([
      { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' },
    ])
    for (let index = 0; index < ids.length; index++)
      expect((await journal.observe({ kind, id: ids[index]! }, 'funnel')).reference).toEqual(
        before[index]!.reference,
      )
    const rows =
      kind === 'payment'
        ? await conn.sql`select provider_payment_id as external_id from payments.payments`
        : await conn.sql`select provider_subscription_id as external_id from payments.subscriptions`
    expect(rows).toHaveLength(2)
    expect(rows.filter((row) => row.external_id !== null)).toHaveLength(1)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name in ('payment.paid','subscription.activated','subscription.charge_paid')`
    expect(events?.n).toBe(0)
  })

  test.each([
    'payment',
    'subscription',
  ] as const)('identity migration refuses legacy duplicates atomically without removing either source: %s', async (kind) => {
    // Historical upgrade proof: the original unpublished DDL is preserved byte for byte.
    // The current generated delta creates these same indexes in the consolidated schema.
    const migration = await readFile(
      new URL(
        '../../../../docs/qa/multiplayer/migration-sources-familia-20261203/payments/0037_provider_source_identity.sql',
        import.meta.url,
      ),
      'utf8',
    )
    const rollbackOnly = new Error('Rollback owned legacy migration fixture')
    await conn.sql
      .begin(async (tx) => {
        await tx`drop index payments.payments_provider_payment_uq`
        await tx`drop index payments.subscriptions_provider_sub_uq`
        await tx`create index payments_provider_payment_idx on payments.payments(provider, provider_payment_id)`
        await tx`create index subscriptions_provider_sub_idx on payments.subscriptions(provider, provider_subscription_id)`
        for (let index = 0; index < 2; index++) {
          const id = crypto.randomUUID()
          if (kind === 'payment')
            await tx`insert into payments.payments (id, consumer_id, status, method, amount_in_cents, currency, provider,
            provider_payment_id, idempotency_key, metadata, created_at, updated_at)
            values (${id}, 'funnel', 'PENDING', 'BOLETO', 2700, 'BRL', 'EFI', 'legacy-duplicate',
              ${crypto.randomUUID()}, '{}'::jsonb, clock_timestamp(), clock_timestamp())`
          else
            await tx`insert into payments.subscriptions (id, consumer_id, status, provider, provider_subscription_id,
            provider_plan_id, interval_months, amount_in_cents, currency, card, idempotency_key, metadata, created_at, updated_at)
            values (${id}, 'funnel', 'PENDING', 'EFI', 'legacy-duplicate', '3', 1, 9700, 'BRL',
              '{"brand":"visa","last4":"4242"}'::jsonb, ${crypto.randomUUID()}, '{}'::jsonb, clock_timestamp(), clock_timestamp())`
        }
        const failure = await rejected(
          tx.savepoint(async (scope) => {
            for (const statement of migration.split('--> statement-breakpoint'))
              if (statement.trim()) await scope.unsafe(statement)
          }),
        )
        expect(failure).toEqual({
          code: '23505',
          constraint:
            kind === 'payment' ? 'payments_provider_payment_uq' : 'subscriptions_provider_sub_uq',
        })
        const rows =
          kind === 'payment'
            ? await tx`select id from payments.payments where provider_payment_id='legacy-duplicate'`
            : await tx`select id from payments.subscriptions where provider_subscription_id='legacy-duplicate'`
        expect(rows).toHaveLength(2)
        const indexes =
          await tx`select indexname from pg_indexes where schemaname='payments' and indexname in ('payments_provider_payment_idx','subscriptions_provider_sub_idx')`
        expect(indexes).toHaveLength(2)
        throw rollbackOnly
      })
      .catch((error) => {
        if (error !== rollbackOnly) throw error
      })
    const indexes =
      await conn.sql`select indexname from pg_indexes where schemaname='payments' and indexname in ('payments_provider_payment_uq','subscriptions_provider_sub_uq')`
    expect(indexes).toHaveLength(2)
  })

  function normalSubscription() {
    const gateway = new FakePixGateway()
    const idempotency = new DrizzleIdempotencyStore(conn.db)
    const cycles = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      new DrizzleWebhookInbox(conn.db),
      silentLogger,
    )
    const setup = new FirstChargeSetupService(
      subscriptions,
      payments,
      gateway,
      cycles,
      silentLogger,
    )
    const service = new CreateSubscriptionService(
      subscriptions,
      payments,
      new DrizzleSubscriptionPlanRegistry(conn.db),
      gateway,
      idempotency,
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
      setup,
    )
    const command: CreateSubscriptionCommand = {
      consumerId: 'funnel',
      idempotencyKey: crypto.randomUUID(),
      requestHash: 'original-subscription',
      amountInCents: 9700,
      intervalMonths: 1,
      card: { token: 'transient-subscription-token', brand: 'visa', last4: '4242' },
      customer: {
        name: 'Controlled buyer',
        email: 'buyer@example.invalid',
        document: '52998224725',
        phone: '11999998888',
        birth: '1990-05-10',
        address: {
          street: 'Rua A',
          number: '100',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    }
    return { gateway, idempotency, service, command, setup }
  }

  test.each([
    'missing-date',
    'wrong-amount',
    'unavailable',
    'refunded',
    'valid',
  ] as const)('direct card SQL receipt requires actual settlement before financial capture: %s', async (problem) => {
    const f = normalSubscription()
    const actualDate = new Date('2020-01-01T00:00:00.000Z')
    const observe = f.gateway.observeCreatedCharge.bind(f.gateway)
    f.gateway.observeCreatedCharge = async (input) => {
      const retained = await payments.findByProviderPaymentId(f.gateway.provider, input.id)
      expect(retained?.status).toBe('PENDING')
      expect(retained?.providerCreation?.state).toBe('CONFIRMED')
      expect(retained?.card?.token).toBeUndefined()
      if (problem === 'unavailable') throw new Error('Controlled read failure')
      const actual = await observe(input)
      return {
        ...actual,
        paidAt: problem === 'missing-date' ? null : actualDate,
        amountInCents: problem === 'wrong-amount' ? 1n : actual.amountInCents,
        status: problem === 'refunded' ? 'REFUNDED' : actual.status,
      }
    }
    const service = new ProcessPaymentService(
      payments,
      f.gateway,
      f.idempotency,
      {
        pixKey: 'controlled-key',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation: false,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )
    const view = await service.execute({
      consumerId: 'funnel',
      idempotencyKey: crypto.randomUUID(),
      requestHash: 'original-direct-card',
      method: 'CREDIT_CARD',
      amountInCents: 2700,
      card: { token: 'transient-card-token', brand: 'visa', last4: '4242', installments: 1 },
      customer: f.command.customer,
    })
    const positive = problem === 'valid'
    const current = await payments.findById(view.id)
    expect(current?.status).toBe(positive ? 'PAID' : 'PENDING')
    expect(current?.paidAt).toEqual(positive ? actualDate : null)
    const observation = await new DrizzleFinancialSourceJournal(conn.db).observe(
      { kind: 'payment', id: view.id },
      'funnel',
    )
    expect(observation.snapshot.facts.captures).toHaveLength(positive ? 1 : 0)
    expect(f.gateway.cardCreatedCount).toBe(1)
    expect(
      (
        await service.execute({
          consumerId: 'funnel',
          idempotencyKey: current!.idempotencyKey,
          requestHash: 'original-direct-card',
          method: 'CREDIT_CARD',
          amountInCents: 2700,
          card: { token: 'transient-card-token', brand: 'visa', last4: '4242', installments: 1 },
          customer: f.command.customer,
        })
      ).id,
    ).toBe(view.id)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(events?.n).toBe(positive ? 1 : 0)
  })

  test.each([
    'missing-date',
    'wrong-amount',
    'refunded',
    'valid',
  ] as const)('promotional V2 SQL contract qualifies the first payment without repeating activation: %s', async (problem) => {
    const f = normalSubscription()
    const actualDate = new Date('2020-01-01T00:00:00.000Z')
    const observe = f.gateway.observeCreatedCharge.bind(f.gateway)
    f.gateway.observeCreatedCharge = async (input) => {
      const actual = await observe(input)
      return {
        ...actual,
        paidAt: problem === 'missing-date' ? null : actualDate,
        amountInCents: problem === 'wrong-amount' ? 1n : actual.amountInCents,
        status: problem === 'refunded' ? 'REFUNDED' : actual.status,
      }
    }
    const view = await f.service.execute({
      ...f.command,
      firstChargeAmountInCents: 4850,
      metadata: { purchaseContractId: crypto.randomUUID(), purchaseContractHash: 'a'.repeat(64) },
    })
    const positive = problem === 'valid'
    const child = await payments.findById(view.firstPayment!.id)
    expect(child?.status).toBe(positive ? 'PAID' : 'PENDING')
    expect(child?.paidAt).toEqual(positive ? actualDate : null)
    expect((await subscriptions.findById(view.id))?.cyclesCompleted).toBe(positive ? 1 : 0)
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const facts = (await journal.observe({ kind: 'subscription', id: view.id }, 'funnel')).snapshot
      .facts
    expect(facts.captures).toHaveLength(positive ? 1 : 0)
    if (positive) expect(facts.captures[0]?.ledgerConfirmed).toBe(true)
    await f.setup.resume(view.id)
    expect(f.gateway.preparationCount).toBe(1)
    expect(f.gateway.activationCount).toBe(1)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(events?.n).toBe(positive ? 1 : 0)
  })

  test('normal subscription lost response preserves one SQL source across idempotency cleanup', async () => {
    const f = normalSubscription()
    const create = f.gateway.createCardSubscription.bind(f.gateway)
    const observations: unknown[] = []
    f.gateway.createCardSubscription = async (input) => {
      const current = await subscriptions.findById(input.subscriptionId)
      observations.push({ status: current?.status, creation: current?.providerCreation?.state })
      await create(input)
      throw new Error('Controlled lost subscription response')
    }
    const first = await f.service.execute(f.command)
    expect(observations).toEqual([{ status: 'PENDING', creation: 'EXECUTING' }])
    expect((await subscriptions.findById(first.id))?.providerCreation?.state).toBe('UNKNOWN')
    await conn.sql`update payments.idempotency_keys set expires_at = clock_timestamp() - interval '1 second'`
    await f.idempotency.cleanupExpired()
    expect((await f.service.execute(f.command)).id).toBe(first.id)
    expect(f.gateway.subscriptionCreatedCount).toBe(1)
    const [count] = await conn.sql`select count(*)::int n from payments.subscriptions`
    expect(count?.n).toBe(1)
  })

  test('lost subscription response is recovered by parent and cycle notifications with one SQL ledger entry', async () => {
    const f = normalSubscription()
    const create = f.gateway.createCardSubscription.bind(f.gateway)
    let providerId = '',
      chargeId = ''
    f.gateway.createCardSubscription = async (input) => {
      const actual = await create(input)
      providerId = actual.providerSubscriptionId
      chargeId = actual.firstChargeId!
      f.gateway.creationSubscriptionObservations.set(providerId, {
        providerSubscriptionId: providerId,
        localReference: input.subscriptionId,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: input.amount.amountInCents,
        status: actual.status,
        planId: input.planId,
        intervalMonths: 1,
        repeats: null,
      })
      throw new Error('Controlled lost provider reply')
    }
    const view = await f.service.execute(f.command)
    const inbox = new DrizzleWebhookInbox(conn.db)
    const recovery = new RecoverProviderCreationService(payments, subscriptions, f.gateway)
    const cycles = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      f.gateway,
      inbox,
      silentLogger,
      undefined,
      recovery,
    )
    const handler = new HandleBoletoNotificationService(
      payments,
      f.gateway,
      inbox,
      silentLogger,
      cycles,
      recovery,
    )
    f.gateway.getNotification = async () => ({
      chargeIds: [],
      entries: [],
      subscriptions: [{ subscriptionId: providerId }],
    })
    expect(await handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
    expect((await subscriptions.findById(view.id))?.status).toBe('PENDING')
    expect((await subscriptions.findById(view.id))?.cyclesCompleted).toBe(0)
    f.gateway.getNotification = async () => ({
      chargeIds: [chargeId],
      entries: [{ chargeId, subscriptionId: providerId }],
    })
    for (let repeat = 0; repeat < 2; repeat++)
      expect(await handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
    expect((await subscriptions.findById(view.id))?.cyclesCompleted).toBe(1)
    expect((await subscriptions.findById(view.id))?.firstChargePricing).toBeNull()
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const facts = (await journal.observe({ kind: 'subscription', id: view.id }, 'funnel')).snapshot
      .facts
    expect(facts.captures).toHaveLength(1)
    expect(facts.captures[0]?.ledgerConfirmed).toBe(true)
    expect(f.gateway.subscriptionCreatedCount).toBe(1)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(events?.n).toBe(1)
  })

  test('normal confirmed creation preserves the actual child and ledger in financial evidence', async () => {
    const f = normalSubscription()
    const view = await f.service.execute(f.command)
    expect(view.status).toBe('ACTIVE')
    expect(view.firstPayment?.status).toBe('PAID')
    const stored = await subscriptions.findById(view.id)
    expect(stored?.providerCreation?.state).toBe('CONFIRMED')
    const observation = await new DrizzleFinancialSourceJournal(conn.db).observe(
      { kind: 'subscription', id: view.id },
      'funnel',
    )
    expect(observation.snapshot.facts.captures).toHaveLength(1)
    expect(observation.snapshot.facts.captures[0]?.ledgerConfirmed).toBe(true)
    expect(observation.snapshot.facts.captures[0]?.paymentId).toBe(view.firstPayment?.id)
  })

  test.each([
    'wrong-amount',
    'missing-date',
  ] as const)('initial SQL receipt stays unpaid without actual evidence: %s', async (problem) => {
    const f = normalSubscription()
    const create = f.gateway.createCardSubscription.bind(f.gateway)
    f.gateway.createCardSubscription = async (input) => {
      const created = await create(input)
      if (!created.firstChargeId) throw new Error('Missing provider charge')
      f.gateway.creationChargeObservations.set(created.firstChargeId, {
        providerPaymentId: created.firstChargeId,
        localReference: input.subscriptionId,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: problem === 'wrong-amount' ? 1n : input.amount.amountInCents,
        status: 'PAID',
        paidAt: problem === 'missing-date' ? null : new Date(),
      })
      return created
    }
    const view = await f.service.execute(f.command)
    expect(view.cyclesCompleted).toBe(0)
    expect(view.firstPayment?.status).toBe('PENDING')
    const [ledger] =
      await conn.sql`select count(*)::int n from payments.subscription_paid_cycles where subscription_id=${view.id}`
    const [paid] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(ledger?.n).toBe(0)
    expect(paid?.n).toBe(0)
    const source = await new DrizzleFinancialSourceJournal(conn.db).observe(
      { kind: 'subscription', id: view.id },
      'funnel',
    )
    expect(source.snapshot.facts.captures).toHaveLength(0)
  })

  test('two recovery readers bind one identity outside network locks, without paid events or financial versions', async () => {
    const otherPayments = new DrizzlePaymentRepository(other.db)
    const gateway = new FakePixGateway()
    let entered = 0
    let bothEntered!: () => void, release!: () => void
    const reading = new Promise<void>((resolve) => {
      bothEntered = resolve
    })
    const finish = new Promise<void>((resolve) => {
      release = resolve
    })
    const card = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.creditCard({
        token: 'transient',
        brand: 'visa',
        last4: '4242',
        installments: 1,
      }),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    card.prepareProviderCreation('SYNC', 'original-card')
    await payments.save(card)
    const prepared = await payments.findById(card.id)
    if (!prepared) throw new Error('Missing card')
    prepared.startProviderCreation(crypto.randomUUID(), new Date())
    await payments.save(prepared)
    gateway.observeCreatedCharge = async () => {
      entered++
      if (entered === 2) bothEntered()
      await finish
      return {
        providerPaymentId: '391',
        localReference: card.id,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: 2700n,
        status: 'PAID',
        paidAt: new Date(),
      }
    }
    const journal = new DrizzleFinancialSourceJournal(conn.db)
    const source = { kind: 'payment' as const, id: card.id }
    const before = await journal.observe(source, 'funnel')
    const input = { kind: 'COBRANCAS' as const, chargeId: '391', localReference: card.id }
    const results = [
      new RecoverProviderCreationService(payments, subscriptions, gateway).recoverCharge(input),
      new RecoverProviderCreationService(
        otherPayments,
        new DrizzleSubscriptionRepository(other.db),
        gateway,
      ).recoverCharge(input),
    ]
    await reading
    try {
      await other.sql.begin(async (tx) => {
        await tx`select id from payments.payments where id = ${card.id} for update nowait`
      })
    } finally {
      release()
    }
    const outcomes = await Promise.all(results)
    expect(outcomes.filter((result) => result.kind === 'BOUND')).toHaveLength(1)
    expect(outcomes.filter((result) => result.kind === 'ALREADY_BOUND')).toHaveLength(1)
    const actual = await payments.findById(card.id)
    expect(actual?.providerPaymentId).toBe('391')
    expect(actual?.status).toBe('PENDING')
    expect(actual?.paidAt).toBeNull()
    expect((await journal.observe(source, 'funnel')).reference).toEqual(before.reference)
    const [events] =
      await conn.sql`select count(*)::int n from payments.outbox where event_name='payment.paid'`
    expect(events?.n).toBe(0)
  })
})
