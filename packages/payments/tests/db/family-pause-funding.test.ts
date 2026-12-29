import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type {
  FamilyPauseFundingRequest,
  FamilyPauseFundingTarget,
} from '@sistemazero/core/family-commerce/pause-return'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { FamilyPauseFactsUnavailableError } from '../../src/domain/subscription-pause/family-funding-facts.port'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyFundingFactsReader } from '../../src/infrastructure/persistence/drizzle/family-funding-facts.repository'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_family_pause_funding_test')
const at = new Date('2026-12-04T12:00:00.000Z')
const failed = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!url)('FAM24: folha factual do financiamento no PG', () => {
  let connection: DbConnection, repo: DrizzlePaymentRepository
  beforeAll(async () => {
    if (!url) throw new Error('Banco ausente.')
    connection = createDbConnection(url, { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    repo = new DrizzlePaymentRepository(connection.db)
  }, 60000)
  afterAll(async () => {
    await connection?.close()
  })
  function request(
    familyId: string,
    targets: FamilyPauseFundingTarget[],
  ): FamilyPauseFundingRequest {
    return {
      purpose: 'family_pause_funding_v1',
      operationId: randomUUID(),
      consumerId: 'funnel',
      familyId,
      targets,
    }
  }
  function source(consumerId = 'funnel', metadata: Record<string, unknown> = {}) {
    const payment = PaymentAggregate.create({
      consumerId,
      amount: Money.fromCents(19700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(randomUUID()),
      metadata,
    })
    payment.registerProviderCharge({
      providerPaymentId: randomUUID(),
      txid: randomUUID().replaceAll('-', ''),
    })
    payment.markPaid(at)
    return payment
  }
  async function paid() {
    const familyId = randomUUID(),
      orderId = randomUUID(),
      chargeId = randomUUID()
    const payment = source('funnel', { familyId, familyOrderId: orderId, chargeId })
    await repo.save(payment)
    return {
      familyId,
      payment,
      target: {
        kind: 'payment',
        paymentId: payment.id,
        orderId,
        chargeId,
        subscriptionId: null,
      } satisfies FamilyPauseFundingTarget,
    }
  }
  test('fato PAID exato, eco completo e resposta sem contato/metadata', async () => {
    const f = await paid(),
      input = request(f.familyId, [f.target])
    const answer = await new DrizzleFamilyFundingFactsReader(connection.db, () => at).read(input)
    expect(answer.request).toEqual(input)
    expect(answer.facts).toHaveLength(1)
    expect(answer.facts[0]).toMatchObject({
      resolution: 'found',
      paymentStatus: 'PAID',
      refundState: null,
      paidAt: at.toISOString(),
    })
    expect(Date.parse(answer.validUntil) - Date.parse(answer.checkedAt)).toBe(2000)
    expect(JSON.stringify(answer)).not.toContain('metadata')
    expect(JSON.stringify(answer)).not.toContain('customer')
  })
  test('alvo ausente é distinto de outra família/origem/cobrança/consumidor', async () => {
    const f = await paid(),
      reader = new DrizzleFamilyFundingFactsReader(connection.db, () => at)
    const absent = await reader.read(
      request(f.familyId, [{ ...f.target, paymentId: randomUUID() }]),
    )
    expect(absent.facts[0]?.resolution).toBe('absent')
    for (const target of [
      { ...f.target, orderId: randomUUID() },
      { ...f.target, chargeId: randomUUID() },
      { ...f.target, subscriptionId: randomUUID() },
    ])
      expect((await reader.read(request(f.familyId, [target]))).facts[0]?.resolution).toBe(
        'unqualified',
      )
    expect((await reader.read(request(randomUUID(), [f.target]))).facts[0]?.resolution).toBe(
      'unqualified',
    )
    const other = source('other', f.payment.metadata)
    await repo.save(other)
    expect(
      (await reader.read(request(f.familyId, [{ ...f.target, paymentId: other.id }]))).facts[0]
        ?.resolution,
    ).toBe('unqualified')
  })
  test('base integral por crédito tem APPLIED factual, separado do posterior estorno do curso', async () => {
    const familyId = randomUUID(),
      orderId = randomUUID(),
      owner = randomUUID()
    const payment = source('funnel', { accountUserId: owner })
    const { claim } = payment.reserveCourseCredit(
      {
        consumerId: 'funnel',
        operationId: randomUUID(),
        orderId,
        familyId,
        buyerAccountId: owner,
        amountCents: 19700,
      },
      at,
    )
    payment.applyCourseCredit(claim.id, { zeroCharge: true }, at)
    const operation = payment.requestRefund(at, {
      claimId: claim.id,
      orderId,
      actorId: randomUUID(),
    })
    if (!operation) throw new Error('Estorno factual ausente.')
    payment.observeRefund(operation.executionId, 'SUCCEEDED', 'completed', at)
    await repo.save(payment)
    const target = {
      kind: 'credit',
      sourcePaymentId: payment.id,
      claimId: claim.id,
      orderId,
      amountCents: 19700,
    } satisfies FamilyPauseFundingTarget
    const reader = new DrizzleFamilyFundingFactsReader(connection.db, () => at)
    const fact = (await reader.read(request(familyId, [target]))).facts[0]
    expect(fact).toMatchObject({
      resolution: 'found',
      creditState: 'APPLIED',
      paymentStatus: 'REFUNDED',
      refundState: 'SUCCEEDED',
    })
    expect(
      (await reader.read(request(familyId, [{ ...target, amountCents: 1 }]))).facts[0]?.resolution,
    ).toBe('unqualified')
    expect((await reader.read(request(randomUUID(), [target]))).facts[0]?.resolution).toBe(
      'unqualified',
    )
  })
  test('PAID com estorno UNKNOWN continua fato incerto, nunca ausência de estorno', async () => {
    const f = await paid()
    const loaded = await repo.findById(f.payment.id)
    if (!loaded) throw new Error('Fonte ausente.')
    const refund = loaded.requestRefund(at)
    if (!refund) throw new Error('Estorno ausente.')
    loaded.observeRefund(refund.executionId, 'UNKNOWN', 'timeout', at)
    await repo.save(loaded)
    const answer = await new DrizzleFamilyFundingFactsReader(connection.db, () => at).read(
      request(f.familyId, [f.target]),
    )
    expect(answer.facts[0]).toMatchObject({
      resolution: 'found',
      paymentStatus: 'PAID',
      refundState: 'UNKNOWN',
    })
  })

  test('assinatura tem escopo próprio e estado atual, sem transformar ACTIVE em PAID', async () => {
    const familyId = randomUUID(),
      orderId = randomUUID(),
      chargeId = randomUUID()
    const sub = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(29700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-factual',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(randomUUID()),
      metadata: { familyId, familyOrderId: orderId, chargeId },
    })
    sub.registerProviderSubscription(randomUUID())
    sub.activate()
    await new DrizzleSubscriptionRepository(connection.db).save(sub)
    const target = {
      kind: 'subscription',
      subscriptionId: sub.id,
      orderId,
      chargeId,
    } satisfies FamilyPauseFundingTarget
    const reader = new DrizzleFamilyFundingFactsReader(connection.db, () => at)
    expect((await reader.read(request(familyId, [target]))).facts[0]).toMatchObject({
      resolution: 'found',
      subscriptionStatus: 'ACTIVE',
      paymentStatus: null,
      paymentAmountCents: null,
    })
    expect((await reader.read(request(randomUUID(), [target]))).facts[0]?.resolution).toBe(
      'unqualified',
    )
    expect(
      (await reader.read(request(familyId, [{ ...target, orderId: randomUUID() }]))).facts[0]
        ?.resolution,
    ).toBe('unqualified')
  })
  test('prazo original vencido depois de SQL recusa o DTO', async () => {
    const f = await paid()
    let calls = 0
    const reader = new DrizzleFamilyFundingFactsReader(
      connection.db,
      () => new Date(at.getTime() + (++calls >= 4 ? 2000 : 0)),
    )
    expect(await failed(reader.read(request(f.familyId, [f.target])))).toBeInstanceOf(
      FamilyPauseFactsUnavailableError,
    )
    expect(calls).toBeGreaterThanOrEqual(4)
  })
  test('tablelock real termina no budget original e não expõe query/cause', async () => {
    const f = await paid(),
      blocker = await connection.sql.reserve()
    await blocker`begin`
    await blocker`lock table payments.payments in access exclusive mode`
    try {
      const start = performance.now()
      const error = await failed(
        new DrizzleFamilyFundingFactsReader(connection.db).read(request(f.familyId, [f.target])),
      )
      expect(error).toBeInstanceOf(FamilyPauseFactsUnavailableError)
      expect(performance.now() - start).toBeLessThan(3500)
      expect(error instanceof Error ? error.cause : null).toBeUndefined()
    } finally {
      await blocker`rollback`
      blocker.release()
    }
  }, 6000)
})
