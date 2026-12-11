import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import type { FamilyRenewalTarget } from '@sistemazero/core/commerce/family-renewal'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRenewalFactsReader } from '../../src/infrastructure/persistence/drizzle/family-renewal-facts.repository'
import { schema } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_family_renewal_test')
const consumerId = `qa-family-renewal-${crypto.randomUUID()}`
const familyId = crypto.randomUUID()
describe.skipIf(!url)('fatos de renovação familiar — PostgreSQL real', () => {
  let connection: DbConnection
  let subscriptions: DrizzleSubscriptionRepository
  beforeAll(async () => {
    if (!url) throw new Error('Banco de QA ausente')
    connection = createDbConnection(url)
    await migrate(connection.db, {
      migrationsFolder: `${import.meta.dir}/../../src/infrastructure/persistence/drizzle/migrations`,
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    subscriptions = new DrizzleSubscriptionRepository(connection.db)
  })
  afterAll(async () => connection?.close())
  afterEach(async () => {
    await connection.sql`delete from payments.subscription_cancellation_audit where consumer_id=${consumerId}`
    await connection.sql`delete from payments.outbox where payload->>'consumerId'=${consumerId}`
    await connection.sql`delete from payments.subscriptions where consumer_id=${consumerId}`
  })
  async function fixture(contractFamilyId = familyId, orderId: string = crypto.randomUUID()) {
    const target = {
      orderId,
      chargeId: crypto.randomUUID(),
      subscriptionId: crypto.randomUUID(),
    }
    const item = SubscriptionAggregate.create({
      id: target.subscriptionId,
      consumerId,
      amount: Money.fromCents(29700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'qa-family-plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: {
        familyId: contractFamilyId,
        familyOrderId: target.orderId,
        chargeId: target.chargeId,
        billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      },
    })
    item.registerProviderSubscription(`qa-family-${crypto.randomUUID()}`)
    item.activate()
    await subscriptions.save(item)
    const persisted = await subscriptions.findById(item.id)
    if (!persisted) throw new Error('Assinatura da fixture não foi persistida')
    return { target, item: persisted }
  }
  const request = (targets: FamilyRenewalTarget[]) =>
    ({ purpose: 'family_renewal_facts_v1', familyId, targets }) as const

  function countedReader() {
    let queries = 0
    const db = drizzle(connection.sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          if (/select .*from "payments"\."subscriptions"/iu.test(query)) queries++
        },
      },
    })
    return { reader: new DrizzleFamilyRenewalFactsReader(db), queries: () => queries }
  }

  test('25 contratos usam uma única consulta de assinaturas, sem expor dados financeiros', async () => {
    const targets: FamilyRenewalTarget[] = []
    for (let index = 0; index < 25; index++)
      targets.push(
        (
          await fixture(
            familyId,
            index === 0 ? '42424242-4242-4242-8242-424242424242' : crypto.randomUUID(),
          )
        ).target,
      )
    const counted = countedReader()
    const result = await counted.reader.read(consumerId, request(targets))
    expect(counted.queries()).toBe(1)
    expect(result.facts.map((fact) => fact.target)).toEqual(targets)
    expect(
      result.facts.every((fact) => fact.resolution === 'found' && fact.status === 'renewing'),
    ).toBe(true)
    expect(Object.keys(result).sort()).toEqual(['facts', 'request', 'window'])
    expect(Object.keys(result.window).sort()).toEqual(['checkedAt', 'validUntil'])
    for (const fact of result.facts)
      expect(Object.keys(fact).sort()).toEqual(['resolution', 'status', 'target'])
  })
  test('consumidor, família, pedido e cobrança fazem parte do escopo; ausência não vaza existência', async () => {
    const { target } = await fixture()
    const reader = new DrizzleFamilyRenewalFactsReader(connection.db)
    for (const input of [
      { ...request([target]), familyId: crypto.randomUUID() },
      request([{ ...target, orderId: crypto.randomUUID() }]),
      request([{ ...target, chargeId: crypto.randomUUID() }]),
      request([{ ...target, subscriptionId: crypto.randomUUID() }]),
    ])
      expect((await reader.read(consumerId, input)).facts[0]).toMatchObject({
        resolution: 'unqualified',
        status: null,
      })
    expect((await reader.read('outro', request([target]))).facts[0]).toMatchObject({
      resolution: 'unqualified',
      status: null,
    })
  })
  test('25 famílias compartilham uma consulta e cada alvo mantém o próprio escopo', async () => {
    const contracts: { familyId: string; target: FamilyRenewalTarget }[] = []
    for (let index = 0; index < 25; index++) {
      const id = crypto.randomUUID()
      contracts.push({ familyId: id, target: (await fixture(id)).target })
    }
    const counted = countedReader()
    const input = { purpose: 'family_renewal_multi_family_facts_v1' as const, contracts }
    const result = await counted.reader.read(consumerId, input)
    expect(counted.queries()).toBe(1)
    expect(result.facts.every((fact) => fact.resolution === 'found')).toBe(true)
    const swapped = await counted.reader.read(consumerId, {
      ...input,
      contracts: contracts.map((contract) => ({ ...contract, familyId })),
    })
    expect(swapped.facts.every((fact) => fact.resolution === 'unqualified')).toBe(true)
    expect(
      (await counted.reader.read('outro', input)).facts.every(
        (fact) => fact.resolution === 'unqualified',
      ),
    ).toBe(true)
  })
  test('pedido de cancelamento pendente não é apresentado como renovação ativa', async () => {
    const { target, item } = await fixture()
    item.requestCancellation({ origin: 'CUSTOMER', actorId: crypto.randomUUID() })
    await subscriptions.save(item)
    const result = await new DrizzleFamilyRenewalFactsReader(connection.db).read(
      consumerId,
      request([target]),
    )
    expect(result.facts[0]).toMatchObject({ resolution: 'found', status: 'cancellation_pending' })
  })
})
