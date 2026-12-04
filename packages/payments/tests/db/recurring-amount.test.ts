import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { openIsolatedPeriodDatabase } from './isolated-period-database'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_recurring_amount_test')
const NOW = new Date('2026-12-04T15:00:00.000Z')

/**
 * Valor recorrente da base mensal no PostgreSQL real: confirmar grava o valor novo e o histórico
 * na mesma linha, e um escritor com versão velha não sobrescreve a mudança.
 */
describe.skipIf(!databaseUrl)('valor recorrente da assinatura (SQL)', () => {
  let connection: DbConnection
  let repository: DrizzleSubscriptionRepository
  let closeDatabase: (() => Promise<void>) | undefined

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
    repository = new DrizzleSubscriptionRepository(connection.db)
  }, 60_000)

  afterAll(async () => {
    await closeDatabase?.()
  }, 30_000)

  test('confirmar grava valor e histórico; versão velha não sobrescreve', async () => {
    const subscription = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(29_700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-familia',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(`familia-${crypto.randomUUID()}`),
    })
    subscription.registerProviderSubscription(`prov-${subscription.id}`)
    subscription.activate()
    await repository.save(subscription)

    const writer = await repository.findById(subscription.id)
    const stale = await repository.findById(subscription.id)
    if (!writer || !stale) throw new Error('Assinatura do teste ausente.')
    writer.requestRecurringAmount(
      {
        consumerId: 'funnel',
        key: 'extra:pedido-1:entra',
        toCents: 34_690n,
        itemName: 'Família + 1 extra',
        knownChargeIds: ['charge-1'],
      },
      NOW,
    )
    await repository.save(writer)
    const confirming = await repository.findById(subscription.id)
    if (!confirming) throw new Error('Assinatura do teste ausente.')
    confirming.resolveRecurringAmount('extra:pedido-1:entra', 'funnel', 'CONFIRMED', null, NOW)
    await repository.save(confirming)

    const saved = await repository.findById(subscription.id)
    expect(saved?.amount.amountInCents).toBe(34_690n)
    expect(saved?.recurringAmountChanges).toMatchObject([
      { key: 'extra:pedido-1:entra', state: 'CONFIRMED', fromCents: '29700', toCents: '34690' },
    ])

    stale.requestRecurringAmount(
      {
        consumerId: 'funnel',
        key: 'outra',
        toCents: 39_680n,
        itemName: 'Família + 2 extras',
        knownChargeIds: [],
      },
      NOW,
    )
    const error = await repository.save(stale).then(
      () => null,
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(ConcurrencyConflictError)
    expect((await repository.findById(subscription.id))?.amount.amountInCents).toBe(34_690n)
  })
})
