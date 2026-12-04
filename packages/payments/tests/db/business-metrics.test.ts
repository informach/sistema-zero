import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { readPlanChangeCredit } from '../../src/domain/payment/plan-change-credit'
import { DrizzleBusinessMetricsRepository } from '../../src/infrastructure/persistence/drizzle/business-metrics.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  creditApplications,
  payments,
  subscriptionCancellationAudit,
  subscriptionPaidCycles,
  subscriptions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { openIsolatedPeriodDatabase } from './isolated-period-database'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_business_metrics_test')
const now = new Date()
const DAY = 86_400_000

/**
 * Leituras de negócio (melhoria do admin, Lote 12) no PostgreSQL real, com as migrations
 * oficiais: planos ativos com o equivalente mensal, conta de teste fora de tudo, saída com origem
 * e motivo, cobranças com problema e a compra avulsa que vira assinatura.
 */
describe.skipIf(!databaseUrl)('leituras de negócio do Payments (SQL)', () => {
  let connection: DbConnection
  let repository: DrizzleBusinessMetricsRepository
  let closeDatabase: (() => Promise<void>) | undefined

  // As contas são do banco inteiro: a bateria usa um banco só dela (o do CI é compartilhado com
  // as outras baterias do Payments, que gravam assinaturas e cobranças próprias).
  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Banco não configurado.')
    const isolated = await openIsolatedPeriodDatabase(databaseUrl)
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
    repository = new DrizzleBusinessMetricsRepository(connection.db)
  }, 60_000)

  afterAll(async () => {
    await closeDatabase?.()
  }, 30_000)

  async function subscription(input: {
    email: string
    status: 'ACTIVE' | 'CANCELED'
    intervalMonths: number
    amount: number
    createdAt: Date
    canceledAt?: Date
    offerId?: string
    metadata?: Record<string, unknown>
    consumerId?: string
  }) {
    const id = randomUUID()
    await connection.db.insert(subscriptions).values({
      id,
      consumerId: input.consumerId ?? 'funnel',
      status: input.status,
      provider: 'efi',
      providerSubscriptionId: `prov-${id}`,
      providerPlanId: 'plano',
      intervalMonths: input.intervalMonths,
      amountInCents: BigInt(input.amount),
      currency: 'BRL',
      card: { brand: 'visa', last4: '4242' },
      customer: { email: input.email, name: 'Família' } as never,
      idempotencyKey: `idem-${id}`,
      metadata: { offerId: input.offerId ?? 'familia-mensal', ...input.metadata },
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
      ...(input.canceledAt ? { canceledAt: input.canceledAt } : {}),
    })
    await connection.db
      .insert(subscriptionPaidCycles)
      .values({ subscriptionId: id, providerPaymentId: `pay-${id}` })
    return id
  }

  async function payment(input: {
    email: string
    status: 'PAID' | 'FAILED'
    amount: number
    offerId: string
    at: Date
    metadata?: Record<string, unknown>
  }) {
    const id = randomUUID()
    await connection.db.insert(payments).values({
      id,
      consumerId: 'funnel',
      status: input.status,
      method: 'PIX',
      amountInCents: BigInt(input.amount),
      currency: 'BRL',
      provider: 'efi',
      idempotencyKey: `idem-${id}`,
      customer: { email: input.email, name: 'Família' } as never,
      metadata: { offerId: input.offerId, ...input.metadata },
      createdAt: input.at,
      updatedAt: input.at,
      ...(input.status === 'PAID' ? { paidAt: input.at } : {}),
    })
    return id
  }

  test('planos, conta de teste, saídas, cobranças e o avulso que virou assinatura', async () => {
    const from = new Date(now.getTime() - 30 * DAY)
    await subscription({
      email: 'ana@exemplo.com',
      status: 'ACTIVE',
      intervalMonths: 1,
      amount: 29700,
      createdAt: new Date(now.getTime() - 10 * DAY),
    })
    await subscription({
      email: 'bia@exemplo.com',
      status: 'ACTIVE',
      intervalMonths: 12,
      amount: 319000,
      createdAt: new Date(now.getTime() - 5 * DAY),
      offerId: 'familia-anual',
    })
    // Conta de teste: fora de toda conta.
    await subscription({
      email: 'teste@exemplo.com',
      status: 'ACTIVE',
      intervalMonths: 1,
      amount: 29700,
      createdAt: new Date(now.getTime() - 3 * DAY),
    })
    expect(
      await repository.addExclusion(
        { accountUserId: null, email: 'teste@exemplo.com', reason: 'Conta da equipe' },
        { userId: randomUUID(), name: 'Helena' },
        now,
      ),
    ).not.toBeNull()
    expect(
      await repository.addExclusion(
        { accountUserId: null, email: 'teste@exemplo.com', reason: 'De novo' },
        { userId: randomUUID(), name: 'Helena' },
        now,
      ),
    ).toBeNull()
    // Saída da família, com o motivo e a origem na auditoria.
    const gone = await subscription({
      email: 'caio@exemplo.com',
      status: 'CANCELED',
      intervalMonths: 1,
      amount: 29700,
      createdAt: new Date(now.getTime() - 60 * DAY),
      canceledAt: new Date(now.getTime() - 2 * DAY),
    })
    const requested = new Date(now.getTime() - 3 * DAY)
    await connection.db.insert(subscriptionCancellationAudit).values({
      id: randomUUID(),
      subscriptionId: gone,
      consumerId: 'funnel',
      origin: 'CUSTOMER',
      actorId: 'conta-caio',
      requestedAt: requested,
      recordedAt: requested,
      confirmedAt: new Date(now.getTime() - 2 * DAY),
      endedStatus: 'CANCELED',
    })
    await repository.recordExitReason(gone, 'preco', 'conta-caio', requested)
    // Avulso de curso que virou assinatura 20 dias depois.
    await payment({
      email: 'davi@exemplo.com',
      status: 'PAID',
      amount: 19700,
      offerId: 'curso-vilao',
      at: new Date(now.getTime() - 25 * DAY),
    })
    await subscription({
      email: 'davi@exemplo.com',
      status: 'ACTIVE',
      intervalMonths: 1,
      amount: 29700,
      createdAt: new Date(now.getTime() - 5 * DAY),
    })
    await payment({
      email: 'eva@exemplo.com',
      status: 'PAID',
      amount: 19700,
      offerId: 'curso-vilao',
      at: new Date(now.getTime() - 20 * DAY),
    })
    await payment({
      email: 'fabi@exemplo.com',
      status: 'FAILED',
      amount: 29700,
      offerId: 'familia-mensal',
      at: new Date(now.getTime() - DAY),
    })

    const stats = await repository.businessStats({ from, to: now, now, prepaidOfferIds: [] })
    expect(stats.excludedAccounts).toBe(1)
    const monthly = stats.activeByPlan.find((row) => row.intervalMonths === 1)
    const annual = stats.activeByPlan.find((row) => row.intervalMonths === 12)
    expect(monthly).toMatchObject({ families: 2, monthlyEquivalentCents: 59400 })
    expect(annual).toMatchObject({ families: 1, monthlyEquivalentCents: Math.floor(319000 / 12) })
    // Cada família uma vez só, somando os planos (a conta de teste fica fora).
    expect(stats.activeFamilies).toBe(3)
    expect(stats.exits).toEqual({
      total: 1,
      byOrigin: [{ origin: 'CUSTOMER', count: 1 }],
      byReason: [{ reason: 'preco', count: 1 }],
    })
    expect(stats.charges).toMatchObject({ failed: 1, openRecoveryCases: 0 })
    expect(stats.oneTimeToSubscription).toEqual([
      { offerId: 'curso-vilao', buyers: 2, subscribedWithin180: 1, usedCredit: null },
    ])
    expect(stats.cohorts).toHaveLength(12)
    // Quatro assinaturas reais com o primeiro ciclo pago nos últimos 12 meses (a de teste fica fora).
    expect(stats.cohorts.reduce((sum, month) => sum + month.started, 0)).toBe(4)
    expect(stats.cohorts.reduce((sum, month) => sum + month.canceled, 0)).toBe(1)

    const [mark] = await repository.listExclusions()
    expect(await repository.removeExclusion(mark?.id ?? '', randomUUID(), now)).toBe(true)
    expect(await repository.removeExclusion(mark?.id ?? '', randomUUID(), now)).toBe(false)
  })
  test('conta de teste de destino não vira conversão do avulso legado real', async () => {
    const email = `target-test-${randomUUID()}@example.test`
    const accountId = randomUUID()
    await payment({
      email,
      status: 'PAID',
      amount: 19700,
      offerId: 'curso-test-target',
      at: new Date(now.getTime() - 10 * DAY),
    })
    await subscription({
      email,
      status: 'ACTIVE',
      intervalMonths: 1,
      amount: 29700,
      createdAt: new Date(now.getTime() - DAY),
      metadata: { accountUserId: accountId, familyOrderId: randomUUID() },
    })
    const row = async () =>
      (
        await repository.businessStats({
          from: new Date(now.getTime() - 30 * DAY),
          to: now,
          now,
          prepaidOfferIds: [],
        })
      ).oneTimeToSubscription.find((entry) => entry.offerId === 'curso-test-target')
    expect(await row()).toMatchObject({ buyers: 1, subscribedWithin180: 1 })
    await repository.addExclusion(
      { accountUserId: accountId, email: null, reason: 'Conta sintética atual' },
      { userId: randomUUID(), name: 'Equipe' },
      now,
    )
    expect(await row()).toMatchObject({ buyers: 1, subscribedWithin180: 0, usedCredit: 0 })
  })

  test('crédito de outro pedido não atribui a conversão antiga e bridges divergentes permanecem desconhecidas', async () => {
    const email = `credit-${randomUUID()}@example.test`,
      accountId = randomUUID(),
      orderId = randomUUID()
    const sourceId = await payment({
      email,
      status: 'PAID',
      amount: 19700,
      offerId: 'curso-credit-proof',
      at: new Date(now.getTime() - 10 * DAY),
    })
    const targetId = await subscription({
      email,
      status: 'ACTIVE',
      intervalMonths: 1,
      amount: 29700,
      createdAt: new Date(now.getTime() - DAY),
      metadata: { accountUserId: accountId, familyOrderId: orderId },
    })
    const application = {
      id: randomUUID(),
      consumerId: 'funnel',
      accountId,
      orderId: randomUUID(),
      amountCents: 100,
      state: 'applied' as const,
      operationId: randomUUID(),
      createdAt: now,
      updatedAt: now,
    }
    await connection.db.insert(creditApplications).values(application)
    const row = async () =>
      (
        await repository.businessStats({
          from: new Date(now.getTime() - 30 * DAY),
          to: now,
          now,
          prepaidOfferIds: [],
        })
      ).oneTimeToSubscription.find((entry) => entry.offerId === 'curso-credit-proof')
    expect(await row()).toMatchObject({ subscribedWithin180: 1, usedCredit: 0 })
    await connection.db
      .update(creditApplications)
      .set({ orderId, consumerId: 'other-consumer' })
      .where(eq(creditApplications.id, application.id))
    expect((await row())?.usedCredit).toBe(0)
    await connection.db
      .update(creditApplications)
      .set({ consumerId: 'funnel', accountId: randomUUID() })
      .where(eq(creditApplications.id, application.id))
    expect((await row())?.usedCredit).toBe(0)
    await connection.db
      .update(creditApplications)
      .set({ accountId })
      .where(eq(creditApplications.id, application.id))
    expect((await row())?.usedCredit).toBeNull()
    const leadId = randomUUID(),
      changeId = randomUUID()
    const claim = readPlanChangeCredit({
      changeId,
      sourcePaymentId: sourceId,
      consumerId: 'funnel',
      accountId,
      targetLeadId: leadId,
      targetSubscriptionId: targetId,
      targetIdempotencyKey: `idem-${targetId}`,
      targetRequestHash: 'synthetic-request-hash',
      amountInCents: '100',
      sourceAmountInCents: '19700',
      sourcePeriod: {
        startsAt: new Date(now.getTime() - 10 * DAY).toISOString(),
        endsAt: new Date(now.getTime() + 170 * DAY).toISOString(),
      },
      state: 'APPLIED',
      executionId: randomUUID(),
      createdAt: new Date(now.getTime() - DAY).toISOString(),
      startedAt: new Date(now.getTime() - DAY).toISOString(),
      observedAt: now.toISOString(),
      targetPaymentId: randomUUID(),
      releaseReason: null,
    })
    if (!claim) throw new Error('Recibo sintético inválido')
    await connection.db
      .update(payments)
      .set({ metadata: { offerId: 'curso-credit-proof', planChangeCredit: claim } })
      .where(eq(payments.id, sourceId))
    await connection.db
      .update(subscriptions)
      .set({
        metadata: {
          accountUserId: accountId,
          familyOrderId: orderId,
          leadId,
          planChangeId: changeId,
          planChangeCreditSource: sourceId,
        },
      })
      .where(eq(subscriptions.id, targetId))
    expect((await row())?.usedCredit).toBe(1)
    // O destino comprovado é imutável: a leitura não pode ser testada adulterando-o.
    // O PostgreSQL recusa a troca e a conversão original continua atribuída uma só vez.
    await expect(
      connection.db
        .update(subscriptions)
        .set({
          metadata: {
            accountUserId: randomUUID(),
            familyOrderId: orderId,
            leadId,
            planChangeId: changeId,
            planChangeCreditSource: sourceId,
          },
        })
        .where(eq(subscriptions.id, targetId))
        .execute(),
    ).rejects.toMatchObject({
      cause: { code: '23514', constraint_name: 'credit_destination_binding' },
    })
    expect((await row())?.usedCredit).toBe(1)
  })
})
