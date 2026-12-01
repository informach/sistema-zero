import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { sqlRejection } from '../../../multiplayer/tests/helpers/sql-error'
import { ensureInitialPayment } from '../../src/application/create-subscription/ensure-initial-payment'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'

const enabled = process.env.MP_TEST_DATABASE_URL !== undefined
describe.skipIf(!enabled)('initial payment role: owned PostgreSQL source', () => {
  let connection: DbConnection, other: DbConnection
  beforeAll(async () => {
    const environment = assertDisposableEnvironment(process.env)
    connection = createDbConnection(environment.databaseUrl)
    other = createDbConnection(environment.databaseUrl)
    await migrate(connection.db, {
      migrationsFolder: fileURLToPath(
        new URL('../../src/infrastructure/persistence/drizzle/migrations/', import.meta.url),
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
  })
  afterAll(async () => {
    await other?.close()
    await connection?.close()
  })
  beforeEach(async () => {
    await connection.sql`truncate payments.subscriptions,payments.payments,payments.outbox,
      payments.entitlement_source_heads,payments.entitlement_source_snapshots cascade`
  })
  async function fixture(knownInitial = true, promotional = false, materializeChild = true) {
    const repo = new DrizzleSubscriptionRepository(connection.db)
    let parent = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(9700),
      ...(promotional ? { firstChargeAmountInCents: 300 } : {}),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'controlled-plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: { purchaseContractId: crypto.randomUUID(), purchaseContractHash: 'a'.repeat(64) },
    })
    if (!promotional) parent.prepareProviderCreation('SYNC', crypto.randomUUID())
    await repo.save(parent)
    parent = (await repo.findById(parent.id))!
    if (!promotional) {
      parent.startProviderCreation(crypto.randomUUID(), new Date())
      await repo.save(parent)
      parent = (await repo.findById(parent.id))!
    }
    const nativeSubscription = `subscription-${crypto.randomUUID()}`,
      nativePayment = `charge-${crypto.randomUUID()}`
    parent.registerProviderSubscription(nativeSubscription)
    if (promotional) parent.registerFirstCharge(nativePayment)
    if (knownInitial) parent.registerInitialProviderPayment(nativePayment)
    parent.activate()
    await repo.save(parent)
    parent = (await repo.findById(parent.id))!
    const child = buildCyclePayment({
      subscription: parent,
      chargeId: nativePayment,
      status: 'PENDING',
    })
    if (materializeChild) await new DrizzlePaymentRepository(connection.db).save(child)
    return {
      repo,
      parent,
      child,
      input: {
        subscriptionId: parent.id,
        consumerId: parent.consumerId,
        provider: parent.provider,
        providerSubscriptionId: nativeSubscription,
        providerPaymentId: nativePayment,
        paymentId: child.id,
      },
    }
  }
  test('binds once before settlement and concurrent replay never counts money or a paid cycle', async () => {
    const f = await fixture(),
      replica = new DrizzleSubscriptionRepository(other.db)
    await Promise.all([f.repo.bindInitialPayment(f.input), replica.bindInitialPayment(f.input)])
    const stored = (await f.repo.findById(f.parent.id))!
    expect(stored.initialPaymentId).toBe(f.child.id)
    expect(stored.version).toBe(f.parent.version + 1)
    expect(stored.cyclesCompleted).toBe(0)
    expect((await new DrizzlePaymentRepository(connection.db).findById(f.child.id))?.status).toBe(
      'PENDING',
    )
    expect(await connection.sql`select * from payments.subscription_paid_cycles`).toHaveLength(0)
    await f.repo.bindInitialPayment(f.input)
    expect((await f.repo.findById(f.parent.id))?.version).toBe(stored.version)
  })
  test('two recoverers materialize the same proven child without duplicate events or cash', async () => {
    const f = await fixture(true, false, false),
      [first, replay] = await Promise.all([
        ensureInitialPayment({
          subscription: f.parent,
          payments: new DrizzlePaymentRepository(connection.db),
          subscriptions: f.repo,
        }),
        ensureInitialPayment({
          subscription: f.parent,
          payments: new DrizzlePaymentRepository(other.db),
          subscriptions: new DrizzleSubscriptionRepository(other.db),
        }),
      ])
    expect(first?.id).toBe(replay?.id)
    expect(first?.providerPaymentId).toBe(f.input.providerPaymentId)
    expect(first?.status).toBe('PENDING')
    expect((await f.repo.findById(f.parent.id))?.initialPaymentId).toBe(first?.id)
    expect(await connection.sql`select id from payments.payments`).toHaveLength(1)
    expect(
      await connection.sql`select id from payments.outbox where event_name='payment.created'`,
    ).toHaveLength(1)
    expect(
      await connection.sql`select id from payments.outbox where event_name='payment.paid'`,
    ).toHaveLength(0)
    expect(await connection.sql`select * from payments.subscription_paid_cycles`).toHaveLength(0)
  })
  test('SQL cannot bind another source, erase a role or move a bound native child', async () => {
    const f = await fixture(),
      foreign = await fixture()
    expect(
      await sqlRejection(connection.sql`
      update payments.subscriptions set initial_payment_id=${foreign.child.id} where id=${f.parent.id}
    `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_owner' })
    expect((await f.repo.findById(f.parent.id))?.initialPaymentId).toBeNull()
    await f.repo.bindInitialPayment(f.input)
    expect(
      await sqlRejection(connection.sql`
      update payments.subscriptions set initial_payment_id=null where id=${f.parent.id}
    `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_immutable' })
    expect(
      await sqlRejection(connection.sql`
      update payments.subscriptions set initial_provider_payment_id=null where id=${f.parent.id}
    `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_immutable' })
    expect(
      await sqlRejection(connection.sql`
      update payments.subscriptions set initial_provider_payment_id='another-native' where id=${f.parent.id}
    `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_immutable' })
    expect(
      await sqlRejection(connection.sql`
      update payments.subscriptions set initial_payment_id=${foreign.child.id} where id=${f.parent.id}
    `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_immutable' })
    expect(
      await sqlRejection(connection.sql`
      update payments.payments set provider_payment_id='another-native-child' where id=${f.child.id}
    `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_owner' })
  })
  test('two executors cannot promote different children to the same initial role', async () => {
    const f = await fixture(),
      replica = new DrizzleSubscriptionRepository(other.db),
      later = buildCyclePayment({
        subscription: f.parent,
        chargeId: `later-${crypto.randomUUID()}`,
        status: 'PENDING',
      })
    await new DrizzlePaymentRepository(connection.db).save(later)
    const results = await Promise.allSettled([
      f.repo.bindInitialPayment(f.input),
      replica.bindInitialPayment({
        ...f.input,
        paymentId: later.id,
        providerPaymentId: later.providerPaymentId!,
      }),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    const stored = (await f.repo.findById(f.parent.id))!
    expect(stored.initialPaymentId).toBe(f.child.id)
    expect(stored.version).toBe(f.parent.version + 1)
    expect(stored.cyclesCompleted).toBe(0)
  })
  test('an unproven native initial role cannot be guessed from an owned child', async () => {
    const f = await fixture(false)
    let error: unknown
    try {
      await f.repo.bindInitialPayment(f.input)
    } catch (cause) {
      error = cause
    }
    expect(error).toBeInstanceOf(Error)
    expect((await f.repo.findById(f.parent.id))?.initialPaymentId).toBeNull()
    expect(
      await sqlRejection(connection.sql`
        update payments.subscriptions set initial_payment_id=${f.child.id} where id=${f.parent.id}
      `),
    ).toEqual({ code: '23514', constraint: 'subscription_initial_payment_owner' })
  })
  test('promotional setup binds only its native first price and keeps the renewal price', async () => {
    const f = await fixture(true, true)
    await f.repo.bindInitialPayment(f.input)
    const stored = (await f.repo.findById(f.parent.id))!
    expect(stored.providerCreation).toBeNull()
    expect(stored.initialPaymentId).toBe(f.child.id)
    expect(stored.initialProviderPaymentId).toBe(f.input.providerPaymentId)
    expect(stored.chargeAmount(f.input.providerPaymentId).amountInCents).toBe(300n)
    expect(stored.chargeAmount('renewal').amountInCents).toBe(9700n)
    expect((await new DrizzlePaymentRepository(connection.db).findById(f.child.id))?.status).toBe(
      'PENDING',
    )
  })
  test('wrong native identity or consumer rolls back without adopting a candidate', async () => {
    const f = await fixture()
    for (const changed of [
      { providerPaymentId: 'another-charge' },
      { consumerId: 'another-consumer' },
      { providerSubscriptionId: 'another-subscription' },
    ]) {
      let error: unknown
      try {
        await f.repo.bindInitialPayment({ ...f.input, ...changed })
      } catch (cause) {
        error = cause
      }
      expect(error).toBeInstanceOf(Error)
      expect((await f.repo.findById(f.parent.id))?.initialPaymentId).toBeNull()
    }
  })
})
