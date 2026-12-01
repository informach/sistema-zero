import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { PurchasedOfferComponentSchema } from '@sistemazero/core/family-commerce'
import { and, eq } from 'drizzle-orm'
import type { z } from 'zod'
import {
  FulfillPurchasedComponentsService,
  purchaseSourceId,
} from '../../src/application/commerce/fulfill-purchased-components.service'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePurchaseSourceReader } from '../../src/infrastructure/persistence/drizzle/purchase-source.reader'
import {
  accessGrants,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

type ComponentInput = z.input<typeof PurchasedOfferComponentSchema>
const fundedAt = '2026-12-01T12:05:00.000Z'
const agreement = randomUUID()

function component(patch: Partial<ComponentInput>) {
  return PurchasedOfferComponentSchema.parse({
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
    billingAgreementRef: agreement,
    autoRenew: true,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
    ...patch,
  })
}

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-05: entrega de componentes no PostgreSQL real',
  () => {
    let database: { connection: DbConnection; close(): Promise<void> }
    let service: FulfillPurchasedComponentsService
    const clock = () => new Date('2026-12-01T12:06:00.000Z')

    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      service = new FulfillPurchasedComponentsService({
        rights: new DrizzleAccessRightsRepository(database.connection.db),
        sources: new DrizzlePurchaseSourceReader(database.connection.db),
        clock,
      })
    }, 120_000)
    afterAll(async () => {
      if (database) await database.close()
    }, 30_000)

    function command(
      item: ReturnType<typeof component>,
      patch: Partial<ComponentFulfillmentCommand> = {},
    ): ComponentFulfillmentCommand {
      return {
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: item.id,
        generation: 1,
        snapshotSha256: 'd'.repeat(64),
        component: item,
        parentComponent: null,
        beneficiary: { kind: 'family', familyId: randomUUID() },
        fundedAt,
        period: { startsAt: fundedAt, endsAt: '2027-01-01T12:05:00.000Z' },
        ...patch,
      }
    }

    async function grantsOf(orderId: string, componentId: string) {
      return database.connection.db
        .select()
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, 'purchase'),
            eq(accessGrants.sourceId, purchaseSourceId(orderId, componentId)),
          ),
        )
    }

    test('entrega repetida: uma licença, termos e vigência do snapshot preservados', async () => {
      const plan = component({})
      const first = command(plan)
      const receipt = await service.fulfill(first)
      expect(await service.fulfill(first)).toEqual(receipt)
      expect(receipt).toMatchObject({ status: 'completed', source: { version: 1 } })
      const grants = await grantsOf(first.orderId, plan.id)
      expect(grants).toHaveLength(2)
      expect(grants.every((grant) => grant.status === 'active')).toBe(true)
      expect(grants.map((grant) => grant.endsAt?.toISOString())).toEqual([
        '2027-01-01T12:05:00.000Z',
        '2027-01-01T12:05:00.000Z',
      ])
      // O mesmo operationId com outro período não vira segunda licença: conflita.
      expect(
        await failure(
          service.fulfill({
            ...first,
            period: { startsAt: fundedAt, endsAt: '2027-02-01T12:05:00.000Z' },
          }),
        ),
      ).toBe('Esta operação já foi usada com outro comando.')
    }, 30_000)

    test('vigência anual divergente é recusada antes de criar fonte ou grant', async () => {
      const item = component({
          duration: { kind: 'calendar_months', months: 12 },
          billingAgreementRef: null,
          autoRenew: false,
        }),
        first = command(item, {
          period: { startsAt: fundedAt, endsAt: '2027-12-01T12:05:00.000Z' },
        })
      for (const endsAt of [null, '2027-01-01T12:05:00.000Z']) {
        expect(
          await failure(service.fulfill({ ...first, period: { startsAt: fundedAt, endsAt } })),
        ).toContain('Vigência divergente')
        expect(await grantsOf(first.orderId, item.id)).toHaveLength(0)
        expect(
          await new DrizzlePurchaseSourceReader(database.connection.db).current(
            purchaseSourceId(first.orderId, item.id),
          ),
        ).toBeNull()
      }
      expect((await service.fulfill(first)).status).toBe('completed')
      expect(
        (await grantsOf(first.orderId, item.id)).every(
          (grant) => grant.endsAt?.toISOString() === first.period.endsAt,
        ),
      ).toBe(true)
    }, 30_000)

    test('renovação verificada é a geração seguinte; fora de ordem conflita e é retomada', async () => {
      const plan = component({})
      const first = command(plan)
      await service.fulfill(first)
      const third = {
        ...first,
        operationId: randomUUID(),
        generation: 3,
        period: { startsAt: '2027-02-01T12:05:00.000Z', endsAt: '2027-03-01T12:05:00.000Z' },
      }
      expect(await failure(service.fulfill(third))).toBe(
        'A fonte foi alterada; atualize a revisão antes de tentar novamente.',
      )
      const second = {
        ...first,
        operationId: randomUUID(),
        generation: 2,
        period: { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
      }
      expect((await service.fulfill(second)).status).toBe('completed')
      expect((await service.fulfill(third)).status).toBe('completed')
      const active = (await grantsOf(first.orderId, plan.id)).filter(
        (grant) => grant.status === 'active',
      )
      expect(active.map((grant) => grant.endsAt?.toISOString())).toEqual([
        '2027-03-01T12:05:00.000Z',
        '2027-03-01T12:05:00.000Z',
      ])
    }, 30_000)

    test('oficina fica aguardando a P1-16, sem licença', async () => {
      const occurrence = randomUUID()
      const workshop = component({
        description: 'Oficina oficial online',
        grossCents: 8990,
        netCents: 8990,
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'workshop_occurrence', occurrenceId: occurrence }],
          actions: ['start', 'read'],
          profileCapacity: null,
        },
        duration: {
          kind: 'workshop_occurrences',
          offeringId: randomUUID(),
          occurrenceIds: [occurrence],
          preparationStartsAt: '2026-12-10T12:00:00.000Z',
          continuationEndsAt: '2027-01-09T12:00:00.000Z',
          exportEndsAt: '2027-03-10T12:00:00.000Z',
        },
        occurrencePriceAllocations: [{ occurrenceId: occurrence, netCents: 8990 }],
        billingAgreementRef: null,
        autoRenew: false,
      })
      const pending = command(workshop, {
        beneficiary: { kind: 'profile', profileId: randomUUID() },
      })
      expect(await service.fulfill(pending)).toMatchObject({
        status: 'awaiting_dependency',
        dependency: 'P1-16',
      })
      expect(await grantsOf(pending.orderId, workshop.id)).toHaveLength(0)
    }, 30_000)

    test('escolha tardia: perfis até a capacidade; terceiro negado; outra família recusada', async () => {
      const plan = component({})
      const delivered = command(plan)
      await service.fulfill(delivered)
      const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()]
      const select = (profileIds: string[], beneficiary = delivered.beneficiary) =>
        service.selectProfiles({
          operationId: randomUUID(),
          orderId: delivered.orderId,
          componentId: plan.id,
          beneficiary,
          profileIds,
        })
      expect(await failure(select([a], { kind: 'family', familyId: randomUUID() }))).toBe(
        'A compra ainda não está entregue para esta família.',
      )
      const receipt = await select([a, b])
      expect(receipt).toMatchObject({ capacity: 2, allocated: 2 })
      expect(await failure(select([c]))).toBe('Todas as vagas desta fonte estão alocadas.')
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, purchaseSourceId(delivered.orderId, plan.id)))
      expect(allocations.filter((row) => row.state === 'active')).toHaveLength(2)
    }, 30_000)

    test('perfil extra: fonte própria com os recursos do plano principal e perfil escolhido', async () => {
      const plan = component({})
      const profile = randomUUID()
      const extra = component({
        description: 'Perfil extra',
        grossCents: 3990,
        netCents: 3990,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'purchase_component', componentId: plan.id },
          additionalProfiles: 1,
          allocation: { kind: 'selected_profiles', profileIds: [profile] },
        },
      })
      const delivered = command(extra, { parentComponent: plan })
      const receipt = await service.fulfill(delivered)
      expect(receipt).toMatchObject({ status: 'completed' })
      if (receipt.status === 'completed') expect(receipt.allocationIds).toHaveLength(1)
      const grants = await grantsOf(delivered.orderId, extra.id)
      expect(grants.map((grant) => grant.resource)).toEqual([
        { kind: 'journey', audience: 'kids' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ])
    }, 30_000)
  },
)
