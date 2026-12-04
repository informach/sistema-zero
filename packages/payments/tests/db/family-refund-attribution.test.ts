import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_CASH_ALLOCATION_KEY,
  FamilyCashAllocationSchema,
  PARTIAL_REFUND_UPDATED_EVENT,
  REFERRAL_BONUS_FACTS_PATH,
  ReferralBonusFactsResponseSchema,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { and, eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { DrizzleConsumerRepository } from '../../src/infrastructure/persistence/drizzle/consumer.repository'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleReferralBonusFactsReader } from '../../src/infrastructure/persistence/drizzle/referral-bonus-facts.repository'
import { consumers, outbox, payments } from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { storeRawBody } from '../../src/interfaces/http/raw-body'
import { referralBonusFactsRoutes } from '../../src/interfaces/http/routes/referral-bonus-facts.routes'
import { silentLogger } from '../fakes/in-memory'
import { createFamilyPauseFundingTestConnection } from '../support/family-pause-funding-fixture'

const url = process.env.TEST_DATABASE_URL
if (process.env.PAYMENTS_TEST_REQUIRED === '1' && !url)
  throw new Error('Required SQL database absent')
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!url)('FAM38 source/CAS/outbox/old writers em PG descartável', () => {
  let connection: Awaited<ReturnType<typeof createFamilyPauseFundingTestConnection>>,
    repo: DrizzlePaymentRepository
  beforeAll(async () => {
    if (!url) throw new Error('Missing test database')
    connection = await createFamilyPauseFundingTestConnection(url)
    repo = new DrizzlePaymentRepository(connection.db)
  }, 60000)
  afterAll(async () => {
    await connection?.close()
  })
  async function fixture() {
    const familyId = randomUUID(),
      orderId = randomUUID(),
      chargeId = randomUUID(),
      baseId = randomUUID(),
      extraId = randomUUID()
    const allocation = FamilyCashAllocationSchema.parse({
      version: 1,
      familyId,
      orderId,
      chargeId,
      chargeKind: 'one_time',
      components: [
        { componentId: baseId, offerId: randomUUID(), role: 'base', cashCents: 319000 },
        { componentId: extraId, offerId: randomUUID(), role: 'extra', cashCents: 53900 },
      ].sort((a, b) => a.componentId.localeCompare(b.componentId)),
    })
    const payment = PaymentAggregate.create({
      consumerId: 'actual-financial-owner',
      amount: Money.fromCents(372900),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(randomUUID()),
      metadata: {
        familyId,
        familyOrderId: orderId,
        chargeId,
        [FAMILY_CASH_ALLOCATION_KEY]: JSON.stringify(allocation),
      },
    })
    payment.registerProviderCharge({
      providerPaymentId: randomUUID(),
      txid: randomUUID().replaceAll('-', ''),
    })
    payment.markPaid(new Date('2026-12-04T12:00:00.000Z'))
    await repo.save(payment)
    return {
      id: payment.id,
      allocation,
      scope: { kind: 'family_component_v1' as const, familyId, orderId, componentId: extraId },
    }
  }
  test('source mínimo conserva owner real, receipt/contexto e ausência distinta de não qualificado', async () => {
    const f = await fixture(),
      payment = await repo.findById(f.id)
    if (!payment) throw new Error('Missing payment')
    const { refund } = payment.requestPartialRefund(
      {
        consumerId: payment.consumerId,
        key: 'extra-refund',
        amountInCents: 26950n,
        reason: 'secret-canary',
        attribution: f.scope,
      },
      new Date(),
    )
    payment.observePartialRefund(refund.executionId, 'SUCCEEDED', 'DEVOLVIDO', new Date())
    await repo.save(payment)
    const missing = randomUUID()
    const answer = await new DrizzleReferralBonusFactsReader(connection.db).read({
      purpose: 'referral_bonus_adjustment_facts_v1',
      operationId: randomUUID(),
      paymentIds: [f.id, missing],
    })
    expect(answer.facts[0]).toMatchObject({
      consumerId: 'actual-financial-owner',
      status: 'PAID',
      partialRefunds: [
        {
          id: refund.id,
          state: 'SUCCEEDED',
          attribution: { qualification: 'qualified', componentId: f.scope.componentId },
        },
      ],
    })
    expect(answer.facts[1]?.resolution).toBe('absent')
    expect(JSON.stringify(answer)).not.toContain('secret-canary')
    expect(JSON.stringify(answer)).not.toContain('txid')
    const events = await connection.db
      .select()
      .from(outbox)
      .where(and(eq(outbox.aggregateId, f.id), eq(outbox.eventName, PARTIAL_REFUND_UPDATED_EVENT)))
    expect(events).toHaveLength(2)
  })
  test('0042 impede retarget/remoção de contexto e writer antigo antes de qualquer efeito externo', async () => {
    const f = await fixture()
    expect(
      await failure(
        connection.sql`update payments.payments set metadata=metadata-'familyCashAllocationV1' where id=${f.id}::uuid`,
      ),
    ).toBeInstanceOf(Error)
    expect(
      await failure(
        connection.sql`update payments.payments set metadata=jsonb_set(metadata,'{familyOrderId}',to_jsonb(${randomUUID()}::text)) where id=${f.id}::uuid`,
      ),
    ).toBeInstanceOf(Error)
    const payment = await repo.findById(f.id)
    if (!payment) throw new Error('Missing payment')
    const legacy = PaymentAggregate.restore({ ...payment.toSnapshot(), metadata: {} })
    const { refund } = legacy.requestPartialRefund(
      {
        consumerId: legacy.consumerId,
        key: 'old-writer',
        amountInCents: 1000n,
        reason: 'Legacy writer',
      },
      new Date(),
    )
    expect(
      await failure(
        connection.sql`update payments.payments set metadata=jsonb_set(metadata,'{partialRefunds}',${JSON.stringify([refund])}::jsonb) where id=${f.id}::uuid`,
      ),
    ).toBeInstanceOf(Error)
    expect((await repo.findById(f.id))?.partialRefunds).toEqual([])
  })
  test('CAS concorrente não deixa refund/evento órfão; recibo terminal não pode ser apagado', async () => {
    const f = await fixture(),
      a = await repo.findById(f.id),
      b = await repo.findById(f.id)
    if (!a || !b) throw new Error('Missing payment')
    for (const [payment, key] of [
      [a, 'a'],
      [b, 'b'],
    ] as const)
      payment.requestPartialRefund(
        {
          consumerId: payment.consumerId,
          key,
          amountInCents: 1000n,
          reason: 'Refund',
          attribution: f.scope,
        },
        new Date(),
      )
    const results = await Promise.allSettled([repo.save(a), repo.save(b)])
    expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(1)
    const saved = await repo.findById(f.id),
      refund = saved?.partialRefunds[0]
    if (!saved || !refund) throw new Error('Missing winner')
    saved.observePartialRefund(refund.executionId, 'SUCCEEDED', 'DEVOLVIDO', new Date())
    await repo.save(saved)
    expect(
      await failure(
        connection.sql`update payments.payments set metadata=metadata-'partialRefunds' where id=${f.id}::uuid`,
      ),
    ).toBeInstanceOf(Error)
    const events = await connection.db
      .select()
      .from(outbox)
      .where(and(eq(outbox.aggregateId, f.id), eq(outbox.eventName, PARTIAL_REFUND_UPDATED_EVENT)))
    expect(events).toHaveLength(2)
    const row = await connection.db.select().from(payments).where(eq(payments.id, f.id))
    expect(row[0]?.status).toBe('PAID')
  })
  test('TCP fonte HMAC Referrals lê owner diferente; humanos/query/outro consumidor não entram', async () => {
    const f = await fixture(),
      secret = 'fam38-referrals-disposable-secret',
      token = 'fam38-disposable-internal-token'
    await connection.db
      .insert(consumers)
      .values(
        ['referrals', 'actual-financial-owner'].map((id) => ({
          id,
          name: id,
          hmacSecret: secret,
          allowedCidrs: ['127.0.0.1/32', '::1/128'],
        })),
      )
      .onConflictDoNothing()
    const app = new Elysia()
      .onParse(async ({ request, contentType }) => {
        if (contentType === 'application/json') {
          const raw = await request.text()
          storeRawBody(request, raw)
          return JSON.parse(raw)
        }
      })
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = result.status
        return result.body
      })
      .use(
        referralBonusFactsRoutes({
          internalToken: token,
          auth: {
            consumers: new DrizzleConsumerRepository(connection.db),
            logger: silentLogger,
            trustProxy: false,
            trustedProxyHops: 1,
            hmacToleranceSeconds: 300,
          },
          rateLimiter: { check: () => ({ allowed: true, retryAfterSeconds: 0 }) },
          reader: new DrizzleReferralBonusFactsReader(connection.db),
        }),
      )
      .listen({ port: 0, hostname: '127.0.0.1' })
    if (!app.server) throw new Error('Source did not listen')
    const base = `http://127.0.0.1:${app.server.port}`,
      request = {
        purpose: 'referral_bonus_adjustment_facts_v1' as const,
        operationId: randomUUID(),
        paymentIds: [f.id],
      },
      body = JSON.stringify(request),
      timestamp = Math.floor(Date.now() / 1000)
    const headers = {
      'content-type': 'application/json',
      'x-consumer-id': 'referrals',
      'x-internal-token': token,
      'x-signature': `t=${timestamp},v1=${signHmac(
        secret,
        canonicalHmacMessage({ method: 'POST', path: REFERRAL_BONUS_FACTS_PATH, body }),
        timestamp,
      )}`,
    }
    try {
      const response = await fetch(`${base}${REFERRAL_BONUS_FACTS_PATH}`, {
        method: 'POST',
        headers,
        body,
      })
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      const answer = ReferralBonusFactsResponseSchema.parse(await response.json())
      expect(answer.request).toEqual(request)
      expect(answer.facts[0]?.consumerId).toBe('actual-financial-owner')
      for (const [extraHeaders, query, expected] of [
        [{ 'x-auth-user-id': randomUUID() }, '', 400],
        [{ 'x-internal-token': '' }, '', 401],
        [{ 'x-consumer-id': 'actual-financial-owner' }, '', 403],
        [{}, '?alias=1', 400],
      ] as const) {
        const refused = await fetch(`${base}${REFERRAL_BONUS_FACTS_PATH}${query}`, {
          method: 'POST',
          body,
          headers: { ...headers, ...extraHeaders },
        })
        expect(refused.status).toBe(expected)
        expect(refused.headers.get('cache-control')).toBe('private, no-store')
        await refused.body?.cancel()
      }
    } finally {
      await app.stop(true)
    }
  })
  test('janela original vencida durante SELECT real não produz DTO nem é renovada', async () => {
    const f = await fixture()
    if (!url) throw new Error('Missing database')
    const dedicated = createDbConnection(url, { max: 1 }),
      ready = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const [backend] = await dedicated.sql<{ pid: number }[]>`select pg_backend_pid() as pid`
    const [relation] = await connection.sql<
      { oid: number }[]
    >`select 'payments.payments'::regclass::oid as oid`
    if (!backend || !relation) throw new Error('Missing backend/relation')
    const lock = connection.sql.begin(async (tx) => {
      await tx`lock table payments.payments in access exclusive mode`
      ready.resolve()
      await release.promise
    })
    let now = new Date()
    try {
      await ready.promise
      const pending = failure(
        new DrizzleReferralBonusFactsReader(dedicated.db, () => now).read({
          purpose: 'referral_bonus_adjustment_facts_v1',
          operationId: randomUUID(),
          paymentIds: [f.id],
        }),
      )
      let waiting = false
      const until = Date.now() + 1500
      while (!waiting && Date.now() < until) {
        const [witness] = await connection.sql<{ waiting: boolean }[]>`select exists(
          select 1 from pg_locks where pid=${backend.pid} and relation=${relation.oid}::oid
            and mode='AccessShareLock' and not granted) as waiting`
        waiting = witness?.waiting === true
      }
      expect(waiting).toBe(true)
      now = new Date(now.getTime() + 2000)
      release.resolve()
      await lock
      const result = await pending
      expect(result).toBeInstanceOf(Error)
      expect(result instanceof Error ? result.message : '').toBe('Fatos de bônus indisponíveis.')
    } finally {
      release.resolve()
      await lock
      await dedicated.close()
    }
  })
})
