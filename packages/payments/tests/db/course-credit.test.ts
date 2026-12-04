import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { CourseCreditService } from '../../src/application/course-credit/course-credit.service'
import {
  CourseCreditFamilyTakenError,
  CourseCreditReleasePendingError,
  CourseCreditSourceBusyError,
} from '../../src/domain/payment/course-credit-claim'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { DrizzleCourseCreditLookup } from '../../src/infrastructure/persistence/drizzle/course-credit-lookup.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_course_credit_test')
const consumer = 'funnel-course-credit'

/** No Bun 1.3.11, `expect(promessa).rejects` sobre transação do Drizzle deixa o BEGIN parado. */
async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!databaseUrl)('crédito do curso avulso no PostgreSQL real', () => {
  let connection: DbConnection
  let payments: DrizzlePaymentRepository
  let service: CourseCreditService

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Banco do crédito do curso não configurado.')
    connection = createDbConnection(databaseUrl, { max: 6 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    payments = new DrizzlePaymentRepository(connection.db)
    service = new CourseCreditService(
      payments,
      new DrizzleCourseCreditLookup(connection.db),
      new DrizzleSubscriptionRepository(connection.db),
    )
  }, 60_000)

  afterAll(async () => {
    await connection?.close()
  }, 30_000)

  /** Curso avulso pago por um adulto (o pagamento é a origem do crédito). */
  async function paidCourse(owner: string, cents = 19700) {
    const created = PaymentAggregate.create({
      consumerId: consumer,
      amount: Money.fromCents(cents),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(`curso-${randomUUID()}`),
      metadata: { accountUserId: owner },
    })
    await payments.save(created)
    const loaded = await payments.findById(created.id)
    if (!loaded) throw new Error('Pagamento do curso não gravado.')
    loaded.markPaid(new Date())
    await payments.save(loaded)
    return created.id
  }

  function command(sourcePaymentId: string, familyId: string, buyer: string) {
    return {
      operationId: randomUUID(),
      orderId: randomUUID(),
      familyId,
      sourcePaymentId,
      buyerAccountId: buyer,
      amountCents: 19700,
    }
  }

  test('ausência local não libera crédito e pagamento tardio usa a reserva original', async () => {
    const owner = randomUUID()
    const source = await paidCourse(owner)
    const input = command(source, randomUUID(), owner)
    let now = new Date('2026-12-04T12:00:00.000Z')
    const scoped = new CourseCreditService(
      payments,
      new DrizzleCourseCreditLookup(connection.db),
      new DrizzleSubscriptionRepository(connection.db),
      () => now,
    )
    const { claim } = await scoped.reserve(consumer, input)
    const chargeId = randomUUID()
    const key = `late-${randomUUID()}`
    await scoped.start(consumer, claim.id, [{ chargeId, idempotencyKey: key }])
    now = new Date(now.getTime() + 86_400_000)
    expect(await failure(scoped.release(consumer, claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    expect((await payments.findById(source))?.courseCredit?.state).toBe('EXECUTING')
    const target = PaymentAggregate.create({
      consumerId: consumer,
      amount: Money.fromCents(10000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(key),
      metadata: { familyOrderId: input.orderId, chargeId },
    })
    await payments.save(target)
    const stored = await payments.findById(target.id)
    if (!stored) throw new Error('Cobrança tardia não gravada.')
    stored.markPaid(now)
    await payments.save(stored)
    expect((await scoped.apply(consumer, claim.id, false)).state).toBe('APPLIED')
    expect((await payments.findById(source))?.courseCredit?.targetPaymentIds).toEqual([target.id])
  })

  test('duas abas no mesmo curso: uma reserva vence, a outra recebe ocupado', async () => {
    const owner = randomUUID()
    const source = await paidCourse(owner)
    const familyId = randomUUID()
    const results = await Promise.all([
      failure(service.reserve(consumer, command(source, familyId, owner))),
      failure(service.reserve(consumer, command(source, familyId, owner))),
    ])
    // Nenhuma das duas chamadas falhou de outro jeito, e só uma reserva existe no pagamento.
    expect(results.filter((item) => item === null)).toHaveLength(1)
    expect(results.find((item) => item !== null)).toBeInstanceOf(CourseCreditSourceBusyError)
    // O mesmo curso também não serve a outra família enquanto a reserva vive.
    expect(
      await failure(service.reserve(consumer, command(source, randomUUID(), owner))),
    ).toBeInstanceOf(CourseCreditSourceBusyError)
    const stored = await payments.findById(source)
    expect(stored?.courseCredit?.state).toBe('RESERVED')
  })

  test('uma família, um crédito: o segundo curso é recusado pelo índice parcial', async () => {
    const [a, b] = [randomUUID(), randomUUID()]
    const familyId = randomUUID()
    const first = await service.reserve(consumer, command(await paidCourse(a), familyId, a))
    const second = command(await paidCourse(b), familyId, b)
    expect(await failure(service.reserve(consumer, second))).toBeInstanceOf(
      CourseCreditFamilyTakenError,
    )
    // Devolvida a primeira reserva, a família pode usar o outro curso.
    await service.release(consumer, first.claim.id)
    expect((await service.reserve(consumer, second)).created).toBe(true)
  })

  test('repetição pela mesma operação acha a reserva pelo índice, também depois de aplicada', async () => {
    const owner = randomUUID()
    const input = command(await paidCourse(owner), randomUUID(), owner)
    const reserved = await service.reserve(consumer, input)
    const applied = await service.apply(consumer, reserved.claim.id, true)
    expect(applied.state).toBe('APPLIED')
    expect(await service.reserve(consumer, input)).toEqual({ claim: applied, created: false })
    // Outro consumidor não enxerga a reserva.
    expect(await failure(service.apply('outro-consumidor', reserved.claim.id, true))).toMatchObject(
      {
        code: 'COURSE_CREDIT_NOT_FOUND',
      },
    )
  })
})
