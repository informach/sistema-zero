import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleIdempotencyStore } from '../../src/infrastructure/persistence/drizzle/idempotency.store'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleSubscriptionPlanRegistry } from '../../src/infrastructure/persistence/drizzle/subscription-plan-registry.repository'
import { DrizzleWebhookInbox } from '../../src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { FakePixGateway, observeCurrentCardCharges, silentLogger } from '../fakes/in-memory'
import { setBillingSource } from '../fakes/subscription-billing-source'
import { openIsolatedPeriodDatabase } from './isolated-period-database'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_first_setup_test')
describe.skipIf(!url)('Preparação recuperável — PostgreSQL real', () => {
  let connection: DbConnection
  let closeDatabase: (() => Promise<void>) | undefined
  beforeAll(async () => {
    if (!url) throw new Error('Banco ausente')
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
  })
  afterAll(async () => closeDatabase?.())
  async function fixture(status: 'FAILED' | 'PENDING' | 'PAID') {
    const subscriptions = new DrizzleSubscriptionRepository(connection.db),
      payments = new DrizzlePaymentRepository(connection.db)
    const gateway = new FakePixGateway()
    observeCurrentCardCharges(gateway) // Lifecycle fixture: the native observation follows the provider status transition.
    gateway.planIntervals.set('plan-1-inf', 1) // Explicit provider fixture, also when SQL registry already knows the plan.
    gateway.cardStatus = status
    let now = new Date(Date.now() + 10_000)
    const clock = () => now
    const cycles = () =>
      new HandleSubscriptionNotificationService(
        subscriptions,
        payments,
        gateway,
        new DrizzleWebhookInbox(connection.db),
        silentLogger,
        clock,
      )
    const setup = () =>
      new FirstChargeSetupService(subscriptions, payments, gateway, cycles(), silentLogger, clock)
    const creation = new CreateSubscriptionService(
      subscriptions,
      payments,
      new DrizzleSubscriptionPlanRegistry(connection.db),
      gateway,
      new DrizzleIdempotencyStore(connection.db),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
      setup(),
    )
    const command = {
      consumerId: 'funnel',
      idempotencyKey: crypto.randomUUID(),
      requestHash: 'same-request',
      amountInCents: 9700,
      firstChargeAmountInCents: 4850,
      intervalMonths: 1,
      card: { token: 'test-only', brand: 'visa', last4: '4242' },
      customer: {
        name: 'Teste',
        email: 'first-setup@example.test',
        document: '52998224725',
        phone: '11999998888',
        birth: '1990-05-10',
        address: {
          street: 'Rua A',
          number: '1',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    }
    return {
      subscriptions,
      payments,
      gateway,
      creation,
      command,
      cycles,
      setup,
      advance: () => {
        now = new Date(now.getTime() + 86_400_001)
      },
    }
  }
  for (const status of ['FAILED', 'PENDING'] as const)
    test(`${status} após24h/reinício conserva origem; captura tardia liquida e configura uma vez`, async () => {
      const f = await fixture(status)
      const view = await f.creation.execute(f.command)
      if (!view.firstPayment || !view.providerSubscriptionId)
        throw new Error('Fixture sem identidades')
      const before = await f.subscriptions.findById(view.id)
      if (!before?.firstChargePricing?.providerChargeId)
        throw new Error('Fixture sem primeira cobrança')
      f.advance()
      await f.setup().resume(view.id)
      const pending = await f.subscriptions.findById(view.id)
      expect(pending?.status).toBe('ACTIVE')
      expect(pending?.cancelRequestedAt).toBeNull()
      expect(pending?.cancellationRecord).toBeNull()
      expect(pending?.billingOrigin?.identity).toEqual(before.billingOrigin?.identity)
      expect(pending?.firstChargePricing?.renewalPriceConfirmed).toBe(false)
      f.gateway.cardStatus = 'PAID'
      setBillingSource(f.gateway, view.providerSubscriptionId, before.providerPlanId, 1, [
        {
          chargeId: before.firstChargePricing.providerChargeId,
          status: 'PAID',
          createdAt: new Date(Date.now() - 1000),
        },
      ])
      await f.cycles().handleCycle({
        subscriptionId: view.providerSubscriptionId,
        chargeId: before.firstChargePricing.providerChargeId,
      })
      await f.setup().resume(view.id)
      await f.cycles().handleCycle({
        subscriptionId: view.providerSubscriptionId,
        chargeId: before.firstChargePricing.providerChargeId,
      })
      expect((await f.payments.findById(view.firstPayment.id))?.status).toBe('PAID')
      expect(
        (await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed,
      ).toBe(true)
      expect((await f.subscriptions.findById(view.id))?.cyclesCompleted).toBe(1)
      expect(f.gateway.preparationCount).toBe(1)
      expect(f.gateway.activationCount).toBe(1)
      expect(f.gateway.canceledSubscriptionIds).toEqual([])
      const [row] =
        await connection.sql`select count(*)::int as n from payments.outbox where aggregate_id=${view.firstPayment.id} and event_name='payment.paid'`
      expect(row?.n).toBe(1)
    })
  test('ACK do PUT perdido conserva configuração confirmada em SQL e pagamento único', async () => {
    const f = await fixture('PAID')
    const update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      await update(id, amount)
      throw new Error('Synthetic lost reply')
    }
    const view = await f.creation.execute(f.command)
    expect(
      (await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed,
    ).toBe(true)
    expect(f.gateway.canceledSubscriptionIds).toEqual([])
    expect(f.gateway.activationCount).toBe(1)
  })
  test('pedido administrativo preserva autor e fica com executor de cancelamento', async () => {
    const f = await fixture('PENDING')
    const view = await f.creation.execute(f.command)
    const parent = await f.subscriptions.findById(view.id)
    if (!parent) throw new Error('Fixture ausente')
    parent.requestCancellation({ origin: 'ADMIN', actorId: 'qa-admin' })
    await f.subscriptions.save(parent)
    f.advance()
    await f.setup().resume(view.id)
    expect((await f.subscriptions.findById(view.id))?.cancellationRecord).toEqual(
      parent.cancellationRecord,
    )
    expect(f.gateway.canceledSubscriptionIds).toEqual([])
  })
})
