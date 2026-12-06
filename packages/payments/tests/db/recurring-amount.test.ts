import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { RecurringAmountService } from '../../src/application/subscription/recurring-amount.service'
import { RecurringAmountConflictError } from '../../src/domain/subscription/recurring-amount'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { FakePixGateway, silentLogger } from '../fakes/in-memory'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'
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
    const executionId = crypto.randomUUID()
    confirming.claimRecurringAmountExecution('extra:pedido-1:entra', 'funnel', executionId, NOW)
    await repository.save(confirming)
    const acknowledged = await repository.findById(subscription.id)
    if (!acknowledged) throw new Error('Assinatura ausente')
    acknowledged.settleRecurringAmountExecution(
      'extra:pedido-1:entra',
      'funnel',
      executionId,
      'ACKNOWLEDGED',
      null,
      NOW,
    )
    await repository.save(acknowledged)
    const final = await repository.findById(subscription.id)
    if (!final) throw new Error('Assinatura ausente')
    final.resolveRecurringAmount('extra:pedido-1:entra', 'funnel', 'CONFIRMED', null, NOW)
    await repository.save(final)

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
  async function setupService() {
    const storage = new DrizzleSubscriptionRepository(connection.db)
    const subscription = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(29700n),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-familia',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    const providerId = `provider-${subscription.id}`
    subscription.registerProviderSubscription(providerId)
    subscription.activate()
    await storage.save(subscription)
    const gateway = new FakePixGateway()
    gateway.subscriptionPlanIds.set(providerId, 'plan-familia')
    gateway.planIntervals.set('plan-familia', 1)
    gateway.recurringAmounts.set(providerId, 29700n)
    gateway.subscriptionNextExecution = '2026-12-20'
    gateway.setSubscriptionCharges(providerId, [
      { chargeId: 'charge-1', status: 'PAID', createdAt: new Date('2026-11-20T12:00:00.000Z') },
    ])
    const service = new RecurringAmountService(
      storage,
      new InMemorySubscriptionOperationRepository(),
      gateway,
      silentLogger,
      () => NOW,
    )
    return { storage, gateway, service, id: subscription.id, providerId }
  }
  const command = { key: 'extra-entra', amountCents: 34690, itemName: 'Família + extra' }
  const errorOf = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error: unknown) => error,
    )

  test('FAM40: W1 em voo, replay e C2 são cercados pelo CAS real da execução', async () => {
    const f = await setupService(),
      update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let puts = 0
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      if (++puts === 1) {
        entered.resolve()
        await release.promise
      }
      await update(id, amount)
    }
    const first = f.service.request('funnel', f.id, command)
    try {
      await entered.promise
      expect((await f.service.request('funnel', f.id, command)).state).toBe('requested')
      expect(puts).toBe(1)
      expect(
        await errorOf(
          f.service.request('funnel', f.id, { ...command, key: 'c2', amountCents: 39680 }),
        ),
      ).toBeInstanceOf(RecurringAmountConflictError)
      expect((await f.storage.findById(f.id))?.recurringAmountChanges[0]?.execution?.outcome).toBe(
        'EXECUTING',
      )
    } finally {
      release.resolve()
      await first
    }
    expect((await first).state).toBe('confirmed')
    expect(
      (await f.service.request('funnel', f.id, { ...command, key: 'c2', amountCents: 39680 }))
        .state,
    ).toBe('confirmed')
    expect(puts).toBe(2)
    expect(f.gateway.recurringAmounts.get(f.providerId)).toBe(39680n)
    expect((await f.storage.findById(f.id))?.recurringAmountChanges).toHaveLength(2)
  })

  test('FAM40: ACK persistido com resposta perdida nunca despacha outro PUT', async () => {
    const f = await setupService(),
      save = f.storage.save.bind(f.storage),
      update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    let lost = true,
      puts = 0
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      puts++
      await update(id, amount)
    }
    f.storage.save = async (subscription) => {
      await save(subscription)
      if (lost && subscription.recurringAmountChanges[0]?.execution?.outcome === 'ACKNOWLEDGED') {
        lost = false
        throw new Error('ACK de commit perdido')
      }
    }
    expect(await errorOf(f.service.request('funnel', f.id, command))).toBeInstanceOf(Error)
    expect((await f.storage.findById(f.id))?.recurringAmountChanges[0]?.execution?.outcome).toBe(
      'ACKNOWLEDGED',
    )
    expect((await f.service.request('funnel', f.id, command)).state).toBe('confirmed')
    expect(puts).toBe(1)
  })

  test('FAM40: payload concorrente divergente mantém conflito após CAS real', async () => {
    const f = await setupService(),
      save = f.storage.save.bind(f.storage)
    const version = (await f.storage.findById(f.id))?.version
    const ready = Promise.withResolvers<void>()
    let writers = 0,
      puts = 0
    const update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      puts++
      await update(id, amount)
    }
    f.storage.save = async (subscription) => {
      if (
        subscription.version === version &&
        subscription.recurringAmountChanges.length === 1 &&
        !subscription.recurringAmountChanges[0]?.execution
      ) {
        if (++writers === 2) ready.resolve()
        await ready.promise
      }
      await save(subscription)
    }
    const results = await Promise.allSettled(
      [command, { ...command, amountCents: 39680 }].map((body) =>
        f.service.request('funnel', f.id, body),
      ),
    )
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((result) => result.status === 'rejected')
    expect(rejected?.status === 'rejected' ? rejected.reason : null).toBeInstanceOf(
      RecurringAmountConflictError,
    )
    expect(puts).toBe(1)
  })

  test('FAM40: escrita de cancelamento passa durante leitura remota e impede PUT na releitura', async () => {
    const f = await setupService(),
      get = f.gateway.getSubscription.bind(f.gateway),
      update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    let reads = 0,
      puts = 0
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      puts++
      await update(id, amount)
    }
    f.gateway.getSubscription = async (id) => {
      const source = await get(id)
      if (++reads === 2) {
        const changed = await f.storage.findById(f.id)
        if (!changed) throw new Error('Assinatura ausente')
        changed.requestCancellation({ origin: 'CONSUMER', actorId: 'sintetico' }, NOW)
        await f.storage.save(changed)
      }
      return source
    }
    expect((await f.service.request('funnel', f.id, command)).state).toBe('abandoned')
    expect(puts).toBe(0)
    expect((await f.storage.findById(f.id))?.recurringAmountChanges[0]?.execution?.outcome).toBe(
      'NOT_SENT',
    )
  })
  test('FAM40: erro SQL ao gravar ACK reverte e não autoriza replay por GET/PUT', async () => {
    const f = await setupService(),
      update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    let puts = 0
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      puts++
      await update(id, amount)
    }
    await connection.sql.unsafe(
      `create function payments.test_recurring_ack_fault() returns trigger language plpgsql as $$begin if new.metadata#>>'{recurringAmountChanges,0,execution,outcome}'='ACKNOWLEDGED' then raise exception 'Falha sintética do ACK' using errcode='P0001';end if;return new;end$$;create trigger test_recurring_ack_fault before update on payments.subscriptions for each row execute function payments.test_recurring_ack_fault()`,
    )
    try {
      expect(await errorOf(f.service.request('funnel', f.id, command))).toBeInstanceOf(Error)
      const saved = await f.storage.findById(f.id)
      expect(saved?.recurringAmountChanges[0]?.execution?.outcome).toBe('EXECUTING')
      expect(saved?.amount.amountInCents).toBe(29700n)
      expect((await f.service.request('funnel', f.id, command)).state).toBe('requested')
      expect(
        await errorOf(f.service.request('funnel', f.id, { ...command, key: 'next' })),
      ).toBeInstanceOf(RecurringAmountConflictError)
      expect(puts).toBe(1)
    } finally {
      await connection.sql.unsafe(
        'drop trigger test_recurring_ack_fault on payments.subscriptions;drop function payments.test_recurring_ack_fault()',
      )
    }
  })
})
