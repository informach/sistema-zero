import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'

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
    await conn.sql`truncate payments.entitlement_source_heads, payments.entitlement_source_snapshots,
      payments.payments, payments.subscriptions, payments.outbox restart identity cascade`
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
  })
})
