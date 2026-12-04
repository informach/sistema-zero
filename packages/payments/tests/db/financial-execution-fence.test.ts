import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { and, eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { CreateSubscriptionCommand } from '../../src/application/create-subscription/create-subscription.command'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import type { ProcessPaymentCommand } from '../../src/application/process-payment/process-payment.command'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import type {
  CreateCardSubscriptionInput,
  CreatePixChargeInput,
} from '../../src/domain/ports/payment-gateway.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleIdempotencyStore } from '../../src/infrastructure/persistence/drizzle/idempotency.store'
import { idempotencyKeys } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  FakePixGateway,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  silentLogger,
} from '../fakes/in-memory'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_financial_execution_test')
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (cause: unknown) => (cause instanceof Error ? cause.message : String(cause)),
  )
class LostProviderResponse extends FakePixGateway {
  override async createPixCharge(input: CreatePixChargeInput): Promise<never> {
    await super.createPixCharge(input)
    throw new Error('Resposta perdida depois de criar no provedor de teste.')
  }
}

class LostSubscriptionResponse extends FakePixGateway {
  override async createCardSubscription(input: CreateCardSubscriptionInput): Promise<never> {
    await super.createCardSubscription(input)
    throw new Error('Resposta perdida depois de criar assinatura no provedor de teste.')
  }
}

describe.skipIf(!url)('execução financeira cercada no PostgreSQL real', () => {
  let connection: DbConnection, store: DrizzleIdempotencyStore
  beforeAll(async () => {
    if (!url) throw new Error('URL de teste ausente.')
    connection = createDbConnection(url, { max: 5 })
    const options = {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'payments_migrations',
    }
    await migrate(connection.db, options)
    await migrate(connection.db, options)
    store = new DrizzleIdempotencyStore(connection.db)
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
  })
  const identity = () => ({
    consumerId: 'financial-fence-test',
    key: randomUUID(),
    requestHash: randomUUID(),
    inFlightTtlSeconds: 60,
  })
  const expire = (input: { consumerId: string; key: string }) =>
    connection.db
      .update(idempotencyKeys)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(
        and(eq(idempotencyKeys.consumerId, input.consumerId), eq(idempotencyKeys.key, input.key)),
      )

  test('provedor de teste cria, resposta perde-se e TTL/cleanup não autorizam segunda criação', async () => {
    const gateway = new LostProviderResponse()
    // Real application and SQL execution ledger; only provider and aggregate storage are doubles.
    const payments = new InMemoryPaymentRepository()
    const service = new ProcessPaymentService(
      payments,
      gateway,
      store,
      {
        pixKey: 'test',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 60,
        asyncChargeCreation: false,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )
    const input = identity(),
      command: ProcessPaymentCommand = {
        consumerId: input.consumerId,
        idempotencyKey: input.key,
        requestHash: input.requestHash,
        amountInCents: 1000,
        method: 'PIX',
      }
    const accepted = await service.execute(command)
    expect(accepted.status).toBe('PENDING')
    expect((await payments.findById(accepted.id))?.providerCreation?.state).toBe('UNKNOWN')
    expect(gateway.createCalls).toBe(1)
    expect(gateway.createdCount).toBe(1)
    await expire(input)
    await store.cleanupExpired()
    const replay = await service.execute(command)
    expect(replay.id).toBe(accepted.id)
    expect((await payments.findById(accepted.id))?.providerCreation?.state).toBe('UNKNOWN')
    expect(gateway.createCalls).toBe(1)
    expect(await failure(service.execute({ ...command, requestHash: 'different' }))).toContain(
      'payload diferente',
    )
  })

  test('assinatura criada no provedor de teste também não é repetida depois de perder resposta', async () => {
    const input = identity(),
      gateway = new LostSubscriptionResponse()
    const subscriptions = new InMemorySubscriptionRepository()
    const service = new CreateSubscriptionService(
      subscriptions,
      new InMemoryPaymentRepository(),
      new InMemorySubscriptionPlanRegistry(),
      gateway,
      store,
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 60 },
      silentLogger,
    )
    const command: CreateSubscriptionCommand = {
      consumerId: input.consumerId,
      idempotencyKey: input.key,
      requestHash: input.requestHash,
      amountInCents: 1000,
      intervalMonths: 1,
      card: { token: 'test-token', brand: 'visa', last4: '4242' },
      customer: {
        name: 'Responsável Teste',
        email: 'teste@example.test',
        document: '52998224725',
        phone: '11999998888',
        birth: '1990-05-10',
        address: {
          street: 'Rua Teste',
          number: '10',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    }
    const accepted = await service.execute(command)
    expect((await subscriptions.findById(accepted.id))?.providerCreation?.state).toBe('UNKNOWN')
    expect(gateway.subscriptionCreatedCount).toBe(1)
    await expire(input)
    await store.cleanupExpired()
    const replay = await service.execute(command)
    expect(replay.id).toBe(accepted.id)
    expect((await subscriptions.findById(accepted.id))?.providerCreation?.state).toBe('UNKNOWN')
    expect(gateway.subscriptionCreatedCount).toBe(1)
  })

  test('lease não iniciada recicla, mas dono antigo não pode reivindicar nem apagar a nova execução', async () => {
    const input = identity(),
      a = await store.reserve(input)
    if (a.kind !== 'acquired') throw new Error('Fixture sem reserva A.')
    await expire(input)
    const b = await store.reserve(input)
    if (b.kind !== 'acquired') throw new Error('Fixture sem reserva B.')
    expect(b.reservationId).not.toBe(a.reservationId)
    expect(await store.claimExecution({ ...input, reservationId: a.reservationId })).toBe(false)
    expect(await store.claimExecution({ ...input, reservationId: b.reservationId })).toBe(true)
    await store.release(input.consumerId, input.key, a.reservationId)
    expect((await store.reserve(input)).kind).toBe('existing')
    await expire(input)
    await store.cleanupExpired()
    expect((await store.reserve(input)).kind).toBe('existing')
  })

  test('recibo concluído e execução legada desconhecida não são descartados por expiração', async () => {
    const input = identity(),
      reserved = await store.reserve(input)
    if (reserved.kind !== 'acquired') throw new Error('Fixture sem reserva.')
    await store.claimExecution({ ...input, reservationId: reserved.reservationId })
    await store.complete({
      ...input,
      reservationId: reserved.reservationId,
      responseStatus: 201,
      responseBody: { id: 'original' },
      ttlSeconds: 60,
    })
    await expire(input)
    await store.cleanupExpired()
    const replay = await store.reserve(input)
    expect(replay.kind).toBe('existing')
    if (replay.kind === 'existing') expect(replay.record.responseBody).toEqual({ id: 'original' })
    const legacy = identity(),
      reservationId = randomUUID()
    await connection.db.insert(idempotencyKeys).values({
      consumerId: legacy.consumerId,
      key: legacy.key,
      requestHash: legacy.requestHash,
      reservationId,
      state: 'IN_FLIGHT',
      expiresAt: new Date(Date.now() - 1000),
    })
    await store.cleanupExpired()
    expect((await store.reserve(legacy)).kind).toBe('existing')
    expect(await store.claimExecution({ ...legacy, reservationId })).toBe(false)
  })
})
