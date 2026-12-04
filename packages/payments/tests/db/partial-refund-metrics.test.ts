import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { type PartialRefund, readPartialRefunds } from '../../src/domain/payment/partial-refund'
import { DrizzleBusinessMetricsRepository } from '../../src/infrastructure/persistence/drizzle/business-metrics.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePaymentAdminReadRepository } from '../../src/infrastructure/persistence/drizzle/payment-admin-read.repository'
import {
  metricsExclusions,
  payments,
  schema,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { openIsolatedPeriodDatabase } from './isolated-period-database'

const url = process.env.TEST_DATABASE_URL
const from = new Date('2026-05-01T03:00:00.000Z'),
  to = new Date('2026-06-01T02:59:59.999Z'),
  now = new Date('2026-05-31T12:00:00.000Z')

describe.skipIf(!url)('FAM41: caixa de devoluções liquidadas no PostgreSQL', () => {
  let connection: DbConnection, close: (() => Promise<void>) | undefined
  let admin: DrizzlePaymentAdminReadRepository, business: DrizzleBusinessMetricsRepository
  beforeAll(async () => {
    if (!url) throw new Error('TEST_DATABASE_URL ausente')
    const isolated = await openIsolatedPeriodDatabase(url)
    connection = isolated.connection
    close = isolated.close
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    admin = new DrizzlePaymentAdminReadRepository(connection.db)
    business = new DrizzleBusinessMetricsRepository(connection.db)
  }, 60000)
  afterAll(async () => {
    await close?.()
  }, 30000)
  beforeEach(async () => {
    await connection.db.delete(payments)
    await connection.db.delete(metricsExclusions)
  })

  /** Existing corrupt legacy facts can predate0042. Only this owned GUID: seed them with the
   * new writer trigger off, restore it BEFORE exercising every real read projection. */
  async function seedLegacyCorruption(write: () => Promise<unknown>) {
    await connection.db.execute(
      sql`alter table payments.payments disable trigger family_refund_attribution_guard_v1`,
    )
    try {
      await write()
    } finally {
      await connection.db.execute(
        sql`alter table payments.payments enable trigger family_refund_attribution_guard_v1`,
      )
    }
  }

  function partial(
    id: string,
    amount: number,
    state: PartialRefund['state'],
    at: string,
  ): PartialRefund {
    const terminal = state === 'SUCCEEDED' || state === 'REJECTED'
    const refund: PartialRefund = {
      id: randomUUID(),
      key: randomUUID(),
      consumerId: 'funnel',
      paymentId: id,
      txid: `tx${id.replaceAll('-', '')}`,
      amountInCents: String(amount),
      reason: 'Fato sintético de caixa',
      state,
      requestedAt: '2026-05-02T12:00:00.000Z',
      executionId: randomUUID(),
      startedAt: '2026-05-02T12:00:00.000Z',
      observedAt: terminal ? at : null,
      completedAt: terminal ? at : null,
      providerRefundId: randomUUID().replaceAll('-', ''),
      providerStatus: terminal ? 'DEVOLVIDO' : null,
    }
    readPartialRefunds([refund])
    return refund
  }
  async function payment(
    input: {
      id?: string
      status?: 'PAID' | 'REFUNDED'
      metadata?: Record<string, unknown>
      amount?: number
      createdAt?: Date
      audience?: 'kids' | 'adult'
      email?: string
    } = {},
  ) {
    const id = input.id ?? randomUUID()
    await connection.db.insert(payments).values({
      id,
      consumerId: 'funnel',
      status: input.status ?? 'PAID',
      method: 'PIX',
      amountInCents: BigInt(input.amount ?? 1000),
      currency: 'BRL',
      provider: 'efi',
      idempotencyKey: randomUUID(),
      txid: `tx${id.replaceAll('-', '')}`,
      customer: {
        name: 'Sintética',
        email: input.email ?? `${id}@example.invalid`,
        document: '00000000000',
      },
      metadata: { offerId: 'annual', ...input.metadata },
      reportingAudience: input.audience ?? 'kids',
      createdAt: input.createdAt ?? from,
      updatedAt: new Date('2026-05-30T12:00:00.000Z'),
      paidAt: new Date('2026-05-02T12:00:00.000Z'),
    })
    return id
  }
  const facts = () => business.businessStats({ from, to, now, prepaidOfferIds: ['annual'] })

  test('coorte bruta permanece; duas parciais liquidadas entram e PENDING/UNKNOWN não', async () => {
    const a = randomUUID(),
      b = randomUUID(),
      c = randomUUID()
    await payment({
      id: a,
      metadata: {
        partialRefunds: [
          partial(a, 300, 'SUCCEEDED', '2026-05-23T01:00:00.000Z'),
          partial(a, 200, 'SUCCEEDED', '2026-05-23T03:00:00.000Z'),
        ],
      },
    })
    await payment({
      id: b,
      metadata: { partialRefunds: [partial(b, 100, 'PENDING', '2026-05-24T12:00:00.000Z')] },
    })
    await payment({
      id: c,
      metadata: { partialRefunds: [partial(c, 100, 'UNKNOWN', '2026-05-24T12:00:00.000Z')] },
    })
    const stats = await admin.stats({ from, to, audience: 'kids' })
    expect(stats.paidAmountInCents).toBe('3000')
    expect(stats.refundedAmountInCents).toBe('500')
    const daily = await admin.statsDaily({ from, to, audience: 'kids', offerIds: ['annual'] })
    expect(daily.days.find((d) => d.day === '2026-05-22')?.refundedAmountInCents).toBe('300')
    expect(daily.days.find((d) => d.day === '2026-05-23')?.refundedAmountInCents).toBe('200')
    expect(daily.days.reduce((sum, d) => sum + BigInt(d.netAmountInCents), 0n)).toBe(2500n)
    const metrics = await facts()
    expect(metrics.charges.refunded).toBe(1)
    expect(metrics.prepaid[0]?.monthlyEquivalentCents).toBe(208)
  })

  test('integral desconta só restante; parcial anterior conserva sua própria data', async () => {
    const id = randomUUID()
    await payment({
      id,
      status: 'REFUNDED',
      metadata: {
        partialRefunds: [partial(id, 300, 'SUCCEEDED', '2026-05-22T12:00:00.000Z')],
        refundedAt: '2026-05-24T12:00:00.000Z',
      },
    })
    expect((await admin.stats({ from, to })).refundedAmountInCents).toBe('1000')
    const daily = await admin.statsDaily({ from, to })
    expect(daily.days.find((d) => d.day === '2026-05-22')?.refundedAmountInCents).toBe('300')
    expect(daily.days.find((d) => d.day === '2026-05-24')?.refundedAmountInCents).toBe('700')
    expect(daily.days.reduce((sum, d) => sum + BigInt(d.refundedAmountInCents), 0n)).toBe(1000n)
    const earlier = await admin.statsDaily({ from, to: new Date('2026-05-23T02:59:59.999Z') })
    expect(earlier.days.reduce((sum, d) => sum + BigInt(d.refundedAmountInCents), 0n)).toBe(300n)
  })

  test('presença inválida não vira zero e soma liquidada maior que pago falha', async () => {
    const id = randomUUID()
    await seedLegacyCorruption(() => payment({ id, metadata: { partialRefunds: null } }))
    for (const read of [
      () => admin.stats({ from, to }),
      () => admin.statsDaily({ from, to }),
      facts,
    ]) {
      const error = await read().then(
        () => null,
        (error: unknown) => error,
      )
      expect(error instanceof Error).toBe(true)
    }
    await seedLegacyCorruption(() =>
      connection.db
        .update(payments)
        .set({
          metadata: {
            offerId: 'annual',
            partialRefunds: [
              partial(id, 700, 'SUCCEEDED', '2026-05-22T12:00:00.000Z'),
              partial(id, 700, 'SUCCEEDED', '2026-05-23T12:00:00.000Z'),
            ],
          },
        })
        .where(eq(payments.id, id)),
    )
    const error = await admin.statsDaily({ from, to }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(error instanceof Error).toBe(true)
  })
  test('completedAt nativo prevalece; coorte de criação e saída de caixa mantêm períodos diferentes', async () => {
    const id = randomUUID(),
      at = '2026-05-24T02:00:00.000Z'
    await payment({
      id,
      status: 'REFUNDED',
      createdAt: new Date('2026-04-01T12:00:00.000Z'),
      metadata: {
        refundedAt: '2026-05-29T12:00:00.000Z',
        refundOperation: {
          id: randomUUID(),
          paymentId: id,
          consumerId: 'funnel',
          state: 'SUCCEEDED',
          method: 'PIX',
          provider: 'efi',
          providerPaymentId: null,
          txid: `tx${id.replaceAll('-', '')}`,
          amountInCents: '1000',
          currency: 'BRL',
          requestedAt: '2026-05-02T12:00:00.000Z',
          executionId: randomUUID(),
          startedAt: '2026-05-02T12:00:00.000Z',
          observedAt: at,
          completedAt: at,
          providerRefundId: 'fullnative',
          providerStatus: 'DEVOLVIDO',
        },
      },
    })
    expect((await admin.stats({ from, to })).refundedAmountInCents).toBe('0')
    const daily = await admin.statsDaily({ from, to })
    expect(daily.days.find((row) => row.day === '2026-05-23')?.refundedAmountInCents).toBe('1000')
    expect(daily.days.some((row) => row.day === '2026-05-29')).toBe(false)
    expect((await facts()).charges.refunded).toBe(1)
  })

  test('duas parcelas iguais no mesmo dia não repetem o pagamento; filtros de oferta/audiência permanecem', async () => {
    const id = randomUUID()
    await payment({
      id,
      metadata: {
        partialRefunds: [
          partial(id, 200, 'SUCCEEDED', '2026-05-23T12:00:00.000Z'),
          partial(id, 200, 'SUCCEEDED', '2026-05-23T13:00:00.000Z'),
        ],
      },
    })
    const adult = randomUUID()
    await payment({
      id: adult,
      audience: 'adult',
      metadata: {
        offerId: 'other',
        partialRefunds: [partial(adult, 900, 'SUCCEEDED', '2026-05-23T12:00:00.000Z')],
      },
    })
    const daily = await admin.statsDaily({ from, to, audience: 'kids', offerIds: ['annual'] })
    expect(daily.days.find((row) => row.day === '2026-05-23')).toMatchObject({
      refundedAmountInCents: '400',
      cancellations: 1,
    })
    expect((await admin.stats({ from, to, audience: 'kids' })).refundedAmountInCents).toBe('400')
    expect((await facts()).charges.refunded).toBe(2)
  })

  test('negócio exclui contas teste por email/conta; preserva dez famílias e projeção sem PII', async () => {
    for (let index = 0; index < 10; index++) {
      const id = randomUUID()
      await payment({
        id,
        amount: 1200,
        metadata: { partialRefunds: [partial(id, 120, 'SUCCEEDED', '2026-05-23T12:00:00.000Z')] },
      })
    }
    const hidden = randomUUID(),
      accountId = randomUUID(),
      email = 'segredo-de-teste@example.invalid'
    await payment({
      id: hidden,
      email,
      metadata: {
        accountUserId: accountId,
        partialRefunds: [partial(hidden, 900, 'SUCCEEDED', '2026-05-23T12:00:00.000Z')],
      },
    })
    await business.addExclusion(
      { email, accountUserId: null, reason: 'Conta sintética da equipe' },
      { userId: randomUUID(), name: 'Equipe' },
      now,
    )
    let stats = await facts()
    expect(stats.charges.refunded).toBe(10)
    expect(stats.prepaid[0]).toMatchObject({ families: 10, monthlyEquivalentCents: 900 })
    expect(JSON.stringify(stats).includes(email)).toBe(false)
    expect(JSON.stringify(stats).includes(accountId)).toBe(false)
    await connection.db.delete(metricsExclusions)
    await business.addExclusion(
      { email: null, accountUserId: accountId, reason: 'Conta sintética da equipe' },
      { userId: randomUUID(), name: 'Equipe' },
      now,
    )
    stats = await facts()
    expect(stats.charges.refunded).toBe(10)
    expect(stats.prepaid[0]?.monthlyEquivalentCents).toBe(900)
  })

  test('malformação financeira não liquidada também é erro, não zero; ausência e array vazio são válidos', async () => {
    const id = await payment()
    expect((await admin.stats({ from, to })).refundedAmountInCents).toBe('0')
    await connection.db
      .update(payments)
      .set({ metadata: { partialRefunds: [] } })
      .where(eq(payments.id, id))
    expect(
      (await admin.statsDaily({ from, to })).days.reduce(
        (sum, d) => sum + BigInt(d.refundedAmountInCents),
        0n,
      ),
    ).toBe(0n)
    const good = partial(id, 100, 'PENDING', '2026-05-23T12:00:00.000Z')
    for (const corrupt of [
      { partialRefunds: {} },
      { partialRefunds: [{ ...good, amountInCents: 'abc' }] },
      { partialRefunds: [{ ...good, state: 'SUCESSO' }] },
      { partialRefunds: [{ ...good, state: 'SUCCEEDED', completedAt: null }] },
      { partialRefunds: [{ ...good, completedAt: '2026-05-23T12:00:00.000Z' }] },
      { partialRefunds: [{ ...good, paymentId: randomUUID() }] },
      { partialRefunds: [{ ...good, consumerId: 'another' }] },
      { partialRefunds: [{ ...good, id: randomUUID() }, good] },
      {
        partialRefunds: [
          {
            ...good,
            state: 'SUCCEEDED',
            observedAt: '2026-05-23T12:00:00.000Z',
            completedAt: 'data-invalida',
            providerStatus: 'DEVOLVIDO',
          },
        ],
      },
      {
        partialRefunds: [
          {
            ...good,
            state: 'SUCCEEDED',
            observedAt: '2026-05-23T12:00:00.000Z',
            completedAt: '2026-02-30T12:00:00.000Z',
            providerStatus: 'DEVOLVIDO',
          },
        ],
      },
      { refundOperation: null },
    ]) {
      await seedLegacyCorruption(() =>
        connection.db
          .update(payments)
          .set({ metadata: { offerId: 'annual', ...corrupt } })
          .where(eq(payments.id, id)),
      )
      for (const read of [
        () => admin.stats({ from, to }),
        () => admin.statsDaily({ from, to }),
        facts,
      ]) {
        const error = await read().then(
          () => null,
          (error: unknown) => error,
        )
        expect(error instanceof Error).toBe(true)
      }
    }
  })

  test('estorno integral legado conserva fallback permitido; REJECTED não sai do caixa', async () => {
    const rejected = randomUUID()
    await payment({
      id: rejected,
      metadata: {
        partialRefunds: [partial(rejected, 900, 'REJECTED', '2026-05-23T12:00:00.000Z')],
      },
    })
    await payment({ status: 'REFUNDED' })
    const daily = await admin.statsDaily({ from, to })
    expect(daily.days.find((row) => row.day === '2026-05-30')?.refundedAmountInCents).toBe('1000')
    expect(daily.days.find((row) => row.day === '2026-05-23')).toBeUndefined()
    expect((await admin.stats({ from, to })).refundedAmountInCents).toBe('1000')
  })

  test('quantidade de consultas não cresce com pagamentos; respostas agregam no PostgreSQL', async () => {
    const statements: string[] = []
    const metered = drizzle(connection.sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          statements.push(query)
        },
      },
    })
    const repo = new DrizzlePaymentAdminReadRepository(metered)
    for (let index = 0; index < 21; index++) await payment()
    await repo.stats({ from, to })
    expect(statements.length).toBe(3)
    statements.length = 0
    await repo.statsDaily({ from, to })
    expect(statements.length).toBe(3)
    expect(statements.every((query) => !query.toLowerCase().includes('select *'))).toBe(true)
  })
})
