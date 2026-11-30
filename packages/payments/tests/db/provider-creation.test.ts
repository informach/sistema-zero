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
    const legacy = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    await payments.save(legacy)
    for (const id of [stored.id, legacy.id]) {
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
})
