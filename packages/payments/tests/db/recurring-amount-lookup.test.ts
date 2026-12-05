import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { RecurringAmountLookupViewSchema } from '@sistemazero/core/commerce/family-order'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { RecurringAmountConflictError } from '../../src/domain/subscription/recurring-amount'
import {
  RecurringAmountLookupUnavailableError,
  RecurringAmountLookupWindow,
} from '../../src/domain/subscription/recurring-amount-lookup'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../src/domain/subscription/subscription.errors'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { DrizzleRecurringAmountLookupReader } from '../../src/infrastructure/persistence/drizzle/recurring-amount-lookup.reader'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { InMemoryRateLimiter } from '../../src/infrastructure/security/rate-limiter'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { storeRawBody } from '../../src/interfaces/http/raw-body'
import { recurringAmountLookupRoutes } from '../../src/interfaces/http/routes/recurring-amount-lookup.routes'
import { InMemoryConsumerRepository, silentLogger } from '../fakes/in-memory'
import { openIsolatedPeriodDatabase } from './isolated-period-database'

const base = process.env.TEST_DATABASE_URL,
  owner = 'financial-owner',
  command = { key: 'original-change', amountCents: 29700, itemName: 'Family base' }
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error) => error,
  )
describe.skipIf(!base)('FAM66 readonly recurring receipt — real PostgreSQL', () => {
  let isolated: Awaited<ReturnType<typeof openIsolatedPeriodDatabase>>,
    subscriptions: DrizzleSubscriptionRepository,
    reader: DrizzleRecurringAmountLookupReader
  beforeAll(async () => {
    if (!base) throw new Error('Missing TEST_DATABASE_URL')
    isolated = await openIsolatedPeriodDatabase(base)
    await migrate(isolated.connection.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    subscriptions = new DrizzleSubscriptionRepository(isolated.connection.db)
    reader = new DrizzleRecurringAmountLookupReader(isolated.connection.db, subscriptions)
  }, 60000)
  afterAll(async () => isolated?.close(), 15000)
  async function setup(outcome: 'UNKNOWN' | 'NOT_SENT' | 'missing' = 'missing') {
    const subscription = SubscriptionAggregate.create({
      consumerId: owner,
      amount: Money.fromCents(34690),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'synthetic-plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    subscription.registerProviderSubscription(`synthetic-${subscription.id}`)
    subscription.activate()
    const at = new Date()
    if (outcome !== 'missing') {
      subscription.requestRecurringAmount(
        {
          consumerId: owner,
          key: command.key,
          toCents: 29700n,
          itemName: command.itemName,
          knownChargeIds: [],
        },
        at,
      )
      const operationId = crypto.randomUUID()
      subscription.claimRecurringAmountExecution(command.key, owner, operationId, at)
      subscription.settleRecurringAmountExecution(
        command.key,
        owner,
        operationId,
        outcome,
        'Synthetic terminal receipt',
        at,
      )
    }
    await subscriptions.save(subscription)
    return subscription
  }
  const read = (
    id: string,
    body = command,
    consumer = owner,
    window = RecurringAmountLookupWindow.capture(),
  ) => reader.read(consumer, id, body, window)
  const counts = async (id: string) => ({
    versions: await isolated.connection
      .sql`select version,metadata,amount_in_cents from payments.subscriptions where id=${id}`,
    outbox: await isolated.connection
      .sql`select count(*)::int as n from payments.outbox where aggregate_id=${id}`,
  })
  test('missing never inserts an intention, changes the subscription or publishes outbox', async () => {
    const sub = await setup(),
      before = await counts(sub.id)
    expect((await read(sub.id)).result).toEqual({ state: 'missing' })
    expect(await counts(sub.id)).toEqual(before)
  })
  test('UNKNOWN is factual REVIEW, not abandonment; repeated reads have zero writes', async () => {
    const sub = await setup('UNKNOWN'),
      before = await counts(sub.id)
    for (let n = 0; n < 2; n++)
      expect((await read(sub.id)).result).toMatchObject({
        state: 'found',
        executionOutcome: 'UNKNOWN',
        receipt: { state: 'review', amountCents: 29700 },
      })
    expect(await counts(sub.id)).toEqual(before)
  })
  test('ABANDONED with original NOT_SENT is stable and does not dispatch again', async () => {
    const sub = await setup('NOT_SENT'),
      before = await counts(sub.id)
    expect((await read(sub.id)).result).toMatchObject({
      state: 'found',
      executionOutcome: 'NOT_SENT',
      receipt: { state: 'abandoned' },
    })
    expect(await counts(sub.id)).toEqual(before)
  })
  test('legacy equal-value receipt has no execution: lookup preserves null instead of inventing NOT_SENT', async () => {
    const created = await setup(),
      sub = await subscriptions.findById(created.id)
    if (!sub) throw new Error('Missing persisted subscription')
    sub.requestRecurringAmount(
      {
        consumerId: owner,
        key: command.key,
        toCents: 34690n,
        itemName: command.itemName,
        knownChargeIds: [],
      },
      new Date(),
    )
    await subscriptions.save(sub)
    expect((await read(sub.id, { ...command, amountCents: 34690 })).result).toMatchObject({
      state: 'found',
      executionOutcome: null,
      receipt: { state: 'confirmed' },
    })
  })
  test('owner and full body mismatch refuse; another key alone is missing', async () => {
    const sub = await setup('UNKNOWN')
    expect(await failure(read(sub.id, command, 'other-owner'))).toBeInstanceOf(
      SubscriptionNotFoundError,
    )
    expect(await failure(read(sub.id, { ...command, amountCents: 30000 }))).toBeInstanceOf(
      RecurringAmountConflictError,
    )
    expect(await failure(read(sub.id, { ...command, itemName: 'Different item' }))).toBeInstanceOf(
      RecurringAmountConflictError,
    )
    expect((await read(sub.id, { ...command, key: 'never-issued' })).result).toEqual({
      state: 'missing',
    })
  })
  test('original window is not renewed after a real table-lock wait', async () => {
    const sub = await setup(),
      locker = await isolated.connection.sql.reserve()
    await locker`begin`
    await locker`lock table payments.subscriptions in access exclusive mode`
    const [blocker] = await locker`select pg_backend_pid() as pid`
    let pending: Promise<unknown> | undefined
    try {
      let finished = false,
        witness = false
      const window = RecurringAmountLookupWindow.capture()
      pending = failure(read(sub.id, command, owner, window)).then((result) => {
        finished = true
        return result
      })
      while (!finished && Date.now() < Date.parse(window.validUntil)) {
        const waiting = await isolated.connection
          .sql`select 1 from pg_stat_activity where datname=current_database() and ${blocker?.pid}=any(pg_blocking_pids(pid))`
        if (waiting.length) {
          witness = true
          break
        }
        await Bun.sleep(5)
      }
      expect(witness).toBe(true)
      expect(await pending).toBeInstanceOf(RecurringAmountLookupUnavailableError)
    } finally {
      await locker`rollback`
      locker.release()
      await pending
    }
  })
  test('HMAC HTTP scopes the real owner and never invokes the mutating change endpoint', async () => {
    const sub = await setup('UNKNOWN'),
      secret = 'synthetic-owner-secret',
      prefix = `/payments/subscriptions/${sub.id}/recurring-amount/receipt`
    const consumers = new InMemoryConsumerRepository()
      .add({
        id: owner,
        name: 'Owner',
        hmacSecret: secret,
        allowedCidrs: ['0.0.0.0/0'],
        isActive: true,
      })
      .add({
        id: 'other-owner',
        name: 'Other',
        hmacSecret: secret,
        allowedCidrs: ['0.0.0.0/0'],
        isActive: true,
      })
    const createApp = (source?: typeof reader) =>
      new Elysia()
        .onError(({ error, code, set }) => {
          const mapped = buildErrorResponse({ error, code, logger: silentLogger })
          set.status = mapped.status
          return mapped.body
        })
        .onParse(async ({ request, contentType }) => {
          if (contentType === 'application/json') {
            const raw = await request.text()
            storeRawBody(request, raw)
            return JSON.parse(raw)
          }
        })
        .use(
          recurringAmountLookupRoutes({
            auth: {
              consumers,
              logger: silentLogger,
              trustProxy: true,
              trustedProxyHops: 1,
              hmacToleranceSeconds: 300,
            },
            rateLimiter: new InMemoryRateLimiter(100),
            reader: source,
          }),
        )
        .get('/public', () => ({ ok: true }))
    const app = createApp(reader)
    const send = (
      body = JSON.stringify(command),
      consumer = owner,
      extra: Record<string, string> = {},
      url = prefix,
      targetApp = app,
    ) => {
      const timestamp = Math.floor(Date.now() / 1000)
      return targetApp.handle(
        new Request(`http://localhost${url}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': consumer,
            'x-forwarded-for': '127.0.0.1',
            'x-signature': `t=${timestamp},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path: prefix, body }), timestamp)}`,
            ...extra,
          },
          body,
        }),
      )
    }
    const before = await counts(sub.id),
      response = await send()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(RecurringAmountLookupViewSchema.parse(await response.json()).result).toMatchObject({
      state: 'found',
      executionOutcome: 'UNKNOWN',
    })
    expect((await send(JSON.stringify(command), 'other-owner')).status).toBe(404)
    expect((await send(JSON.stringify({ ...command, itemName: 'Changed' }))).status).toBe(409)
    expect(
      (await send(JSON.stringify(command), owner, { 'x-auth-user-id': crypto.randomUUID() }))
        .status,
    ).toBe(403)
    const unauthorized = await send(JSON.stringify(command), owner, { 'x-signature': 'invalid' })
    expect(unauthorized.status).toBe(401)
    expect(unauthorized.headers.get('cache-control')).toBe('private, no-store')
    const malformed = await send('{')
    expect(malformed.status).toBe(400)
    expect(malformed.headers.get('cache-control')).toBe('private, no-store')
    expect((await send(JSON.stringify(command), owner, {}, `${prefix}?unexpected=1`)).status).toBe(
      400,
    )
    const unavailable = await send(JSON.stringify(command), owner, {}, prefix, createApp())
    expect(unavailable.status).toBe(503)
    expect(unavailable.headers.get('cache-control')).toBe('private, no-store')
    expect(
      (await app.handle(new Request('http://localhost/public'))).headers.get('cache-control'),
    ).toBeNull()
    expect(await counts(sub.id)).toEqual(before)
  })
})
