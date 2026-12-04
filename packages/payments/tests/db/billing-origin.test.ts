import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { FINANCIAL_SOURCE_CHANGED_EVENT } from '@sistemazero/core/commerce'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { resolveBillingCycle } from '../../src/domain/subscription/billing-origin'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_billing_origin_test')
const consumerId = `qa-billing-origin-${crypto.randomUUID()}`
describe.skipIf(!url)('Origem do calendário — PostgreSQL real', () => {
  let connection: DbConnection
  let repository: DrizzleSubscriptionRepository
  beforeAll(async () => {
    if (!url) throw new Error('Banco de teste não disponível')
    connection = createDbConnection(url, { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzleSubscriptionRepository(connection.db)
  })
  afterEach(async () => {
    await connection.sql`delete from payments.outbox where payload->>'consumerId'=${consumerId}`
    await connection.sql`delete from payments.subscriptions where consumer_id=${consumerId}`
  })
  afterAll(async () => connection?.close())
  async function load(id: string) {
    const subscription = await repository.findById(id)
    if (!subscription) throw new Error('Fixture inexistente')
    return subscription
  }
  async function create() {
    const subscription = SubscriptionAggregate.create({
      consumerId,
      amount: Money.fromCents(9700),
      intervalMonths: 1,
      providerPlanId: '77',
      card: { brand: 'visa', last4: '4242' },
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    subscription.registerProviderSubscription(crypto.randomUUID())
    await repository.save(subscription)
    return load(subscription.id)
  }
  const identity = (chargeId: string) => ({
    chargeId,
    source: 'CREATE_RESPONSE' as const,
    reference: 'original-create',
    recordedAt: '2027-01-29T12:00:00.000Z',
  })
  test('migration aditiva mantém legado NULL e save/reload preserva primeira identidade/calendário', async () => {
    const subscription = await create()
    expect(subscription.billingOrigin).toBeNull()
    subscription.registerBillingOrigin(identity('first'))
    await repository.save(subscription)
    const saved = await load(subscription.id)
    const origin = saved.billingOrigin
    if (!origin) throw new Error('Origem não persistida')
    const result = resolveBillingCycle({
      origin,
      providerPaymentId: 'first',
      observedAt: new Date('2027-02-01T12:00:00Z'),
      source: {
        providerSubscriptionId: origin.providerSubscriptionId,
        providerPlanId: '77',
        intervalMonths: 1,
        charges: [{ chargeId: 'first', createdAt: '2027-01-29T12:00:00.000Z' }],
      },
    })
    expect(result.access).toMatchObject({
      kind: 'VERIFIED_PERIOD',
      period: { startsAt: '2027-01-29T03:00:00.000Z', endsAt: '2027-02-28T03:00:00.000Z' },
    })
    saved.confirmBillingCalendar(result.origin)
    await repository.save(saved)
    const reloaded = await load(subscription.id)
    expect(reloaded.billingOrigin).toEqual(result.origin)
    expect(reloaded.firstChargePricing).toBeNull()
    const rows =
      await connection.sql`select event_name from payments.outbox where aggregate_id=${subscription.id}`
    // Creating the source also publishes its one durable observation. Calendar metadata alone
    // must not create a paid receipt or another source revision.
    expect(rows.map((row) => row.event_name).sort()).toEqual(
      [FINANCIAL_SOURCE_CHANGED_EVENT, 'subscription.created'].sort(),
    )
  })
  for (const sameIdentity of [true, false])
    test(`CAS impede writers simultâneos de trocar primeira identidade (${sameIdentity ? 'igual' : 'divergente'})`, async () => {
      const created = await create()
      const left = await load(created.id),
        right = await load(created.id)
      left.registerBillingOrigin(identity('first'))
      right.registerBillingOrigin(identity(sameIdentity ? 'first' : 'other'))
      const results = await Promise.allSettled([repository.save(left), repository.save(right)])
      expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
      const rejected = results.find((x) => x.status === 'rejected')
      expect(
        rejected?.status === 'rejected' && rejected.reason instanceof ConcurrencyConflictError,
      ).toBe(true)
      const saved = await load(created.id)
      const winner = saved.billingOrigin?.identity.chargeId
      expect(winner === 'first' || (!sameIdentity && winner === 'other')).toBe(true)
      expect(() =>
        saved.registerBillingOrigin(identity(winner === 'first' ? 'other' : 'first')),
      ).toThrow()
    })
  test('fato de calendário persistido sobrevive à gravação atômica do ciclo pago e à repetição', async () => {
    const subscription = await create()
    subscription.registerBillingOrigin(identity('first'))
    await repository.save(subscription)
    const saved = await load(subscription.id)
    const origin = saved.billingOrigin
    if (!origin) throw new Error('Origem não persistida')
    const result = resolveBillingCycle({
      origin,
      providerPaymentId: 'first',
      observedAt: new Date('2027-02-01T00:00:00Z'),
      source: {
        providerSubscriptionId: origin.providerSubscriptionId,
        providerPlanId: '77',
        intervalMonths: 1,
        charges: [{ chargeId: 'first', createdAt: '2027-01-29T12:00:00.000Z' }],
      },
    })
    saved.confirmBillingCalendar(result.origin)
    await repository.save(saved)
    const input = {
      subscriptionId: saved.id,
      consumerId,
      provider: 'EFI',
      providerSubscriptionId: origin.providerSubscriptionId,
      chargeId: 'first',
      paidAt: new Date('2027-02-01T00:00:00Z'),
    }
    await repository.recordPaidCycle(input)
    await repository.recordPaidCycle(input)
    const final = await load(saved.id)
    expect(final.billingOrigin).toEqual(result.origin)
    expect(final.cyclesCompleted).toBe(1)
    const [count] =
      await connection.sql`select count(*)::int as n from payments.outbox where aggregate_id=${saved.id} and event_name='subscription.charge_paid'`
    expect(count?.n).toBe(1)
  })
})
