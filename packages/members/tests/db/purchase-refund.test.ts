/**
 * Decisão 5 (24/12/2026): o estorno TOTAL do pagamento que financiou uma entrega do pedido
 * familiar, no PostgreSQL real (`ACCESS_RIGHTS_TEST_DATABASE_URL`, `ci-banco`). Revoga só o que a
 * entrega concedeu, na hora; repetido ou fora de ordem não concede nem quebra nada.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  ComponentFulfillmentCommand,
  PurchaseRefundCommand,
} from '@sistemazero/core/commerce/family-order'
import {
  familyGraceAccessEnd,
  PurchasedOfferComponentSchema,
} from '@sistemazero/core/family-commerce'
import { and, eq } from 'drizzle-orm'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import {
  accessGrantSources,
  accessGrants,
  accessSourceEndings,
  purchaseRefunds,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const JAN = { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' }
const FEB = { startsAt: '2027-02-01T12:05:00.000Z', endsAt: '2027-03-01T12:05:00.000Z' }

const monthly = () =>
  PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Família completa mensal',
    grossCents: 9700,
    discountCents: 0,
    netCents: 9700,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 3,
      termsVersion: 'termos-familia-v2',
      termsSha256: 'c'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: '2026-12-01T12:01:00.000Z',
    },
    delivery: {
      kind: 'resource_access',
      resources: [
        { kind: 'journey', audience: 'kids' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ],
      actions: ['start', 'continue', 'execute', 'read'],
      profileCapacity: 2,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: { kind: 'billing_cycle', intervalMonths: 1 },
    occurrencePriceAllocations: [],
    billingAgreementRef: randomUUID(),
    autoRenew: true,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
  })

describe.skipIf(!accessRightsDatabaseUrl)('decisão 5: estorno no PostgreSQL real', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let now = new Date(JAN.startsAt)
  let service: FulfillPurchasedComponentsService

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    service = new FulfillPurchasedComponentsService({
      purchases: new DrizzlePurchaseFulfillmentRepository(database.connection.db),
      clock: () => now,
    })
  }, 120_000)
  afterAll(async () => {
    if (database) await database.close()
  }, 30_000)

  function cycle(
    base: Omit<ComponentFulfillmentCommand, 'operationId' | 'generation' | 'period' | 'fundedAt'>,
    generation: number,
    period: { startsAt: string; endsAt: string },
  ): ComponentFulfillmentCommand {
    return { ...base, operationId: randomUUID(), generation, fundedAt: period.startsAt, period }
  }
  function order() {
    const item = monthly()
    return {
      orderId: randomUUID(),
      componentId: item.id,
      snapshotSha256: 'd'.repeat(64),
      component: item,
      parentComponent: null,
      beneficiary: { kind: 'family' as const, familyId: randomUUID() },
    }
  }
  const refundOf = (
    delivery: ComponentFulfillmentCommand,
    period: { startsAt: string; endsAt: string | null } = delivery.period,
  ): PurchaseRefundCommand => ({
    operationId: randomUUID(),
    orderId: delivery.orderId,
    componentId: delivery.componentId,
    fulfillmentOperationId: delivery.operationId,
    period,
    notifyAccountIds: [],
  })
  const sourceOf = async (delivery: ComponentFulfillmentCommand) => {
    const id = purchaseSourceId(delivery.orderId, delivery.componentId)
    const [source] = await database.connection.db
      .select()
      .from(accessGrantSources)
      .where(and(eq(accessGrantSources.kind, 'purchase'), eq(accessGrantSources.id, id)))
    const active = await database.connection.db
      .select()
      .from(accessGrants)
      .where(
        and(
          eq(accessGrants.sourceKind, 'purchase'),
          eq(accessGrants.sourceId, id),
          eq(accessGrants.status, 'active'),
        ),
      )
    return { source, active: active.map((grant) => grant.endsAt?.toISOString() ?? null).sort() }
  }

  test('ciclo com outro pago depois dele: nada muda e vai para conferência', async () => {
    const base = order()
    const jan = cycle(base, 1, JAN)
    const feb = cycle(base, 2, FEB)
    now = new Date('2027-01-02T00:00:00.000Z')
    await service.fulfill(jan)
    await service.fulfill(feb)
    const before = await sourceOf(feb)
    now = new Date('2027-01-10T00:00:00.000Z')
    const receipt = await service.refundPurchase(refundOf(jan))
    expect(receipt.status).toBe('needs_review')
    expect(await sourceOf(feb)).toEqual(before)
  }, 30_000)

  test('único ciclo estornado no meio: a fonte é revogada na hora; repetir não muda mais nada', async () => {
    const base = order()
    const jan = cycle(base, 1, JAN)
    now = new Date('2027-01-02T00:00:00.000Z')
    await service.fulfill(jan)
    now = new Date('2027-01-05T00:00:00.000Z')
    const command = refundOf(jan)
    const receipt = await service.refundPurchase(command)
    expect(receipt).toMatchObject({
      status: 'completed',
      effect: 'revoked',
      source: { version: 2 },
    })
    const after = await sourceOf(jan)
    expect(after.source?.state).toBe('revoked')
    expect(after.active).toEqual([])
    const [ending] = await database.connection.db
      .select()
      .from(accessSourceEndings)
      .where(eq(accessSourceEndings.sourceId, purchaseSourceId(jan.orderId, jan.componentId)))
    expect(ending).toMatchObject({ cause: 'commercial_end', endedAt: now })
    // O mesmo comando repete o recibo; outra operação sobre a mesma entrega não muda nada.
    expect(await service.refundPurchase(command)).toEqual(receipt)
    expect(await service.refundPurchase(refundOf(jan))).toMatchObject({
      status: 'completed',
      effect: 'unchanged',
      source: { version: 2 },
    })
    expect(await sourceOf(jan)).toEqual(after)
  }, 30_000)

  test('último ciclo estornado: o anterior fica, o acesso termina agora', async () => {
    const base = order()
    const jan = cycle(base, 1, JAN)
    const feb = cycle(base, 2, FEB)
    now = new Date('2027-01-02T00:00:00.000Z')
    await service.fulfill(jan)
    await service.fulfill(feb)
    expect((await sourceOf(feb)).active).toEqual([
      familyGraceAccessEnd(FEB.endsAt),
      familyGraceAccessEnd(FEB.endsAt),
    ])
    now = new Date('2027-02-03T00:00:00.000Z')
    const receipt = await service.refundPurchase(refundOf(feb))
    expect(receipt).toMatchObject({ status: 'completed', effect: 'cut', source: { version: 3 } })
    const after = await sourceOf(feb)
    expect(after.source?.state).toBe('confirmed')
    expect(after.active).toEqual([now.toISOString(), now.toISOString()])
  }, 30_000)

  test('estorno ANTES da entrega: a marca fica e a entrega depois não concede nada', async () => {
    const base = order()
    const jan = cycle(base, 1, JAN)
    now = new Date('2027-01-02T00:00:00.000Z')
    expect(await service.refundPurchase(refundOf(jan))).toMatchObject({ status: 'not_delivered' })
    const late = await service.fulfill(jan)
    expect(late).toMatchObject({ status: 'needs_review' })
    expect((await sourceOf(jan)).source).toBeUndefined()
    const [mark] = await database.connection.db
      .select()
      .from(purchaseRefunds)
      .where(eq(purchaseRefunds.fulfillmentOperationId, jan.operationId))
    expect(mark?.effect).toBe('not_delivered')
    // Repetir a entrega continua não concedendo (o recibo de revisão não entra no ledger).
    expect(await service.fulfill(jan)).toMatchObject({ status: 'needs_review' })
  }, 30_000)
})
