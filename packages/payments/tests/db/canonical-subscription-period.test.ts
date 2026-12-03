import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { toSubscriptionView } from '../../src/application/mappers/subscription-view'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { ConfirmSubscriptionPeriodService } from '../../src/application/subscription-recovery/confirm-subscription-period.service'
import { ResolveSubscriptionPeriodService } from '../../src/application/subscription-recovery/resolve-subscription-period.service'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleIdempotencyStore } from '../../src/infrastructure/persistence/drizzle/idempotency.store'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleSubscriptionOriginReader } from '../../src/infrastructure/persistence/drizzle/subscription-origin.reader'
import { DrizzleSubscriptionPeriodQueue } from '../../src/infrastructure/persistence/drizzle/subscription-period.queue'
import { SubscriptionPeriodReconciliationWorker } from '../../src/infrastructure/workers/subscription-period-reconciliation-worker'
import { FakePixGateway, silentLogger } from '../fakes/in-memory'
import { openIsolatedPeriodDatabase } from './isolated-period-database'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_canonical_period_test')
const consumerId = `qa-canonical-period-${crypto.randomUUID()}`
const now = new Date('2026-12-02T12:00:00Z')
async function failure(task: Promise<unknown>) {
  try {
    await task
    return null
  } catch (error) {
    return error
  }
}
describe.skipIf(!url)('Período original e retomada — PostgreSQL real', () => {
  let connection: DbConnection
  let subscriptions: DrizzleSubscriptionRepository
  let payments: DrizzlePaymentRepository
  let origins: DrizzleSubscriptionOriginReader
  let closeDatabase: (() => Promise<void>) | undefined
  beforeAll(async () => {
    if (!url) throw new Error('Banco não disponível')
    const isolated = await openIsolatedPeriodDatabase(url)
    connection = isolated.connection
    closeDatabase = isolated.close
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    subscriptions = new DrizzleSubscriptionRepository(connection.db)
    payments = new DrizzlePaymentRepository(connection.db)
    origins = new DrizzleSubscriptionOriginReader(connection.db)
  })
  afterEach(async () => {
    await connection.sql`delete from payments.outbox where payload->>'consumerId'=${consumerId}`
    await connection.sql`delete from payments.idempotency_keys where consumer_id=${consumerId}`
    await connection.sql`delete from payments.subscription_cancellation_audit where consumer_id=${consumerId}`
    await connection.sql`delete from payments.payments where consumer_id=${consumerId}`
    await connection.sql`delete from payments.subscriptions where consumer_id=${consumerId}`
  })
  afterAll(async () => closeDatabase?.())
  async function fixture(withOrigin = true, legacyNull = false) {
    const providerId = crypto.randomUUID(),
      chargeId = crypto.randomUUID()
    const parent = SubscriptionAggregate.create({
      consumerId,
      amount: Money.fromCents(9700),
      intervalMonths: 1,
      providerPlanId: '77',
      card: { brand: 'visa', last4: '4242' },
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    parent.registerProviderSubscription(providerId)
    if (withOrigin)
      parent.registerBillingOrigin({
        chargeId,
        source: 'CREATE_RESPONSE',
        reference: parent.id,
        recordedAt: '2026-11-30T12:00:00.000Z',
      })
    parent.activate()
    parent.recordCharge(chargeId, now)
    await subscriptions.save(parent)
    const payment = buildCyclePayment({
      subscription: parent,
      chargeId,
      status: 'PAID',
      paidAt: now,
    })
    await payments.save(payment)
    if (legacyNull)
      await connection.sql`update payments.payments set cycle_access=null where id=${payment.id}`
    const subscription = await subscriptions.findById(parent.id)
    if (!subscription) throw new Error('Fixture inexistente')
    const gateway = new FakePixGateway()
    gateway.cardStatus = 'PAID'
    gateway.overrideAmountInCents = 9700n
    gateway.setSubscriptionCharges(providerId, [
      { chargeId, status: 'PAID', createdAt: new Date('2026-11-30T12:00:00Z') },
    ])
    gateway.subscriptionBillingSources.set(providerId, {
      providerSubscriptionId: providerId,
      providerPlanId: '77',
      intervalMonths: 1,
      charges: [{ chargeId, createdAt: '2026-11-30T12:00:00.000Z' }],
    })
    const resolver = new ResolveSubscriptionPeriodService(
      subscriptions,
      gateway,
      origins,
      () => now,
    )
    const confirmation = new ConfirmSubscriptionPeriodService(
      payments,
      subscriptions,
      gateway,
      () => now,
      resolver,
    )
    return {
      subscription,
      paymentId: payment.id,
      chargeId,
      providerId,
      gateway,
      resolver,
      confirmation,
      originInput: {
        subscriptionId: parent.id,
        consumerId,
        provider: 'EFI',
        providerSubscriptionId: providerId,
        idempotencyKey: parent.idempotencyKey,
      },
    }
  }
  async function receipt(f: Awaited<ReturnType<typeof fixture>>, body: unknown) {
    const store = new DrizzleIdempotencyStore(connection.db)
    const input = { consumerId, key: f.subscription.idempotencyKey, requestHash: 'original-hash' }
    const reserved = await store.reserve({ ...input, inFlightTtlSeconds: 120 })
    if (reserved.kind !== 'acquired') throw new Error('Fixture já reservada')
    expect(await store.claimExecution({ ...input, reservationId: reserved.reservationId })).toBe(
      true,
    )
    await store.complete({
      consumerId,
      key: input.key,
      reservationId: reserved.reservationId,
      responseStatus: 201,
      responseBody: body,
      ttlSeconds: 3600,
    })
  }
  const body = (f: Awaited<ReturnType<typeof fixture>>) =>
    toSubscriptionView(f.subscription, {
      id: f.paymentId,
      status: 'PAID',
      paidAt: now.toISOString(),
    })

  test('recibo COMPLETED original cruza pagamento/consumidor/assinatura e só enriquece PAID/NULL', async () => {
    const f = await fixture(false, true)
    await receipt(f, body(f))
    const before =
      await connection.sql`select response_body,request_hash,state from payments.idempotency_keys where consumer_id=${consumerId} and key=${f.subscription.idempotencyKey}`
    expect(await origins.findFirstCharge(f.originInput)).toEqual({
      chargeId: f.chargeId,
      source: 'CREATION_RECEIPT',
      reference: f.paymentId,
    })
    expect(await f.confirmation.executeObserved(f.paymentId)).toBe(true)
    const saved = await payments.findById(f.paymentId)
    expect(saved?.cycleAccess).toMatchObject({
      kind: 'VERIFIED_PERIOD',
      period: { startsAt: '2026-11-30T03:00:00.000Z', endsAt: '2026-12-31T03:00:00.000Z' },
    })
    expect(saved?.paidAt?.toISOString()).toBe(now.toISOString())
    expect((await subscriptions.findById(f.subscription.id))?.billingOrigin?.identity.source).toBe(
      'CREATION_RECEIPT',
    )
    expect(await f.confirmation.executeObserved(f.paymentId)).toBe(false)
    expect(
      await connection.sql`select response_body,request_hash,state from payments.idempotency_keys where consumer_id=${consumerId} and key=${f.subscription.idempotencyKey}`,
    ).toEqual(before)
    const events =
      await connection.sql`select event_name from payments.outbox where aggregate_id=${f.paymentId} order by event_name`
    expect(events.map((row) => row.event_name)).toEqual([
      'payment.created',
      'payment.paid',
      'payment.subscription_period_confirmed',
    ])
    expect((await subscriptions.findById(f.subscription.id))?.cyclesCompleted).toBe(1)
  })

  test('ausência/recibo cruzado não é substituído pelo mínimo do histórico nem pelo contador', async () => {
    const f = await fixture(false)
    expect(await origins.findFirstCharge(f.originInput)).toBeNull()
    expect(await f.resolver.resolve(f.subscription, f.chargeId)).toMatchObject({
      kind: 'REVIEW_REQUIRED',
    })
    const other = await fixture(false)
    await receipt(f, body(other))
    expect(await origins.findFirstCharge(f.originInput)).toBeNull()
    expect(await failure(f.confirmation.executeObserved(f.paymentId))).toBeInstanceOf(Error)
    expect((await subscriptions.findById(f.subscription.id))?.billingOrigin).toBeNull()
    expect((await payments.findById(f.paymentId))?.status).toBe('PAID')
    expect(
      await origins.findFirstCharge({ ...other.originInput, consumerId: 'foreign' }),
    ).toBeNull()
  })

  test('estorno concorrente vence CAS e impede licença/evento órfão sem apagar recebimento', async () => {
    const f = await fixture()
    const get = f.gateway.getSubscription.bind(f.gateway)
    f.gateway.getSubscription = async (id) => {
      const concurrent = await payments.findById(f.paymentId)
      if (!concurrent) throw new Error('Fixture inexistente')
      concurrent.refund()
      await payments.save(concurrent)
      return get(id)
    }
    expect(await failure(f.confirmation.executeObserved(f.paymentId))).toBeInstanceOf(Error)
    expect((await payments.findById(f.paymentId))?.status).toBe('REFUNDED')
    const events =
      await connection.sql`select event_name from payments.outbox where aggregate_id=${f.paymentId} and event_name in ('payment.paid','payment.refunded','payment.subscription_period_confirmed') order by event_name`
    expect(events.map((row) => row.event_name)).toEqual(['payment.paid', 'payment.refunded'])
  })

  test('último dia diverge de plano/intervalo e mantém período pendente, sem alterar dinheiro', async () => {
    const f = await fixture()
    const source = f.gateway.subscriptionBillingSources.get(f.providerId)
    if (!source) throw new Error('Fixture inexistente')
    f.gateway.subscriptionBillingSources.set(f.providerId, { ...source, intervalMonths: 2 })
    expect(await failure(f.confirmation.executeObserved(f.paymentId))).toBeInstanceOf(Error)
    expect((await payments.findById(f.paymentId))?.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
    expect((await payments.findById(f.paymentId))?.status).toBe('PAID')
  })

  test('fila3+3 divide réplicas, persiste recência após reinício e não muda datas/versão financeira', async () => {
    const fixtures = []
    for (let i = 0; i < 6; i++) fixtures.push(await fixture(false))
    const ids = fixtures.map((f) => f.paymentId)
    const before =
      await connection.sql`select id,version,paid_at,updated_at from payments.payments where consumer_id=${consumerId} order by id`
    const input = { now, idleMs: 120_000, limit: 3 }
    const [a, b] = await Promise.all([
      new DrizzleSubscriptionPeriodQueue(connection.db).claimDue(input),
      new DrizzleSubscriptionPeriodQueue(connection.db).claimDue(input),
    ])
    expect(a).toHaveLength(3)
    expect(b).toHaveLength(3)
    expect(new Set([...a, ...b]).size).toBe(6)
    expect([...a, ...b].sort()).toEqual(ids.sort())
    expect(await new DrizzleSubscriptionPeriodQueue(connection.db).claimDue(input)).toEqual([])
    expect(
      await connection.sql`select id,version,paid_at,updated_at from payments.payments where consumer_id=${consumerId} order by id`,
    ).toEqual(before)
    expect(
      await new DrizzleSubscriptionPeriodQueue(connection.db).claimDue({
        ...input,
        now: new Date(now.getTime() + 120_000),
        limit: 6,
      }),
    ).toHaveLength(6)
  })

  test('worker limita5 e após reinício alcança sexta origem indisponível, inclusive pai cancelado', async () => {
    const fixtures = []
    for (let i = 0; i < 6; i++) fixtures.push(await fixture(false))
    const first = fixtures[0]
    if (!first) throw new Error('Fixture inexistente')
    first.subscription.cancel(now)
    await subscriptions.save(first.subscription)
    const seen: string[] = []
    const worker = () =>
      new SubscriptionPeriodReconciliationWorker(
        new DrizzleSubscriptionPeriodQueue(connection.db),
        {
          executeObserved: async (id) => {
            seen.push(id)
            return first.confirmation.executeObserved(id)
          },
        },
        silentLogger,
        { intervalMs: 30_000, batchSize: 100 },
        () => now,
      )
    await worker().tick()
    expect(seen).toHaveLength(5)
    await worker().tick()
    expect(seen).toHaveLength(6)
    expect(new Set(seen).size).toBe(6)
    expect(seen.includes(first.paymentId)).toBe(true)
    const counts = await connection.sql<
      { status: string; n: number }[]
    >`select status,count(*)::int as n from payments.payments where consumer_id=${consumerId} group by status`
    expect(counts.map((row) => ({ status: row.status, n: row.n }))).toEqual([
      { status: 'PAID', n: 6 },
    ])
  })
})
