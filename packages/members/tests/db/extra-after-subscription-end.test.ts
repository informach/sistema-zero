/**
 * MP-13 (Passo 2): a criança extra que acompanha a mensalidade da base, depois do encerramento a
 * pedido da assinatura, no PostgreSQL real (o mesmo caminho da P1-05:
 * `FulfillPurchasedComponentsService` + `DrizzlePurchaseFulfillmentRepository`).
 *
 * Antes, o encerramento subia a versão da base e o ciclo da extra pago ANTES dele, entregue DEPOIS,
 * ia para revisão (a versão cotada não batia) e o mês pago da extra se perdia. Agora a marca de
 * encerramento da base (a mesma da MP-56) é conferida pela base da extra, e a extra é refeita pelos
 * períodos pagos dela, terminando no fim pago, sem a carência, como a base.
 *
 * A base chega antes das extras (o funil só entrega o ciclo da extra com a entrega da base daquele
 * ciclo concluída); as entregas da extra e o encerramento vêm em todas as ordens, com reentregas.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
} from '@sistemazero/core/commerce/family-order'
import {
  familyGraceAccessEnd,
  PurchasedOfferComponentSchema,
  riderCycleComponent,
} from '@sistemazero/core/family-commerce'
import { and, eq } from 'drizzle-orm'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import { accessGrants } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const CYCLE_1 = { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-01-01T12:05:00.000Z' }
const CYCLE_2 = { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' }
const EXTRA_START = '2026-12-15T12:00:00.000Z'

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]]
  return items.flatMap((item, index) =>
    permutations(items.filter((_, i) => i !== index)).map((rest) => [item, ...rest]),
  )
}

const offer = () => ({
  productId: randomUUID(),
  offerId: randomUUID(),
  offerRevision: 3,
  termsVersion: 'termos-familia-v2',
  termsSha256: 'c'.repeat(64),
  acceptanceRecordRef: randomUUID(),
  acceptedAt: '2026-12-01T12:01:00.000Z',
})
const policies = {
  occurrencePriceAllocations: [],
  guaranteeDays: 7,
  refundPolicyVersion: 'refund-v1',
  profileAllocationPolicyVersion: 'allocation-v1',
  fulfillmentPolicyVersion: 'fulfillment-v1',
}

function baseComponent() {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Família completa mensal',
    grossCents: 29700,
    discountCents: 0,
    netCents: 29700,
    sourceOffer: offer(),
    delivery: {
      kind: 'resource_access',
      resources: [{ kind: 'journey', audience: 'kids' }],
      actions: ['start', 'continue', 'execute', 'read'],
      profileCapacity: 2,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: { kind: 'billing_cycle', intervalMonths: 1 },
    billingAgreementRef: randomUUID(),
    autoRenew: true,
    ...policies,
  })
}

function extraComponent(baseId: string) {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Criança extra mensal',
    grossCents: 4990,
    discountCents: 0,
    netCents: 4990,
    sourceOffer: offer(),
    delivery: {
      kind: 'family_profile_extension',
      parent: { kind: 'existing_family_license', licenseId: baseId, expectedLicenseVersion: 1 },
      additionalProfiles: 1,
      allocation: { kind: 'pending_selection' },
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'co_termed',
      parentComponentId: baseId,
      parentContractVersion: 1,
      endsAt: CYCLE_1.endsAt,
    },
    billingAgreementRef: null,
    autoRenew: false,
    ...policies,
  })
}

type Step =
  | { kind: 'cycle'; label: string; command: ComponentFulfillmentCommand }
  | {
      kind: 'end'
      label: string
      command: { operationId: string; orderId: string; componentId: string }
    }

describe.skipIf(!accessRightsDatabaseUrl)(
  'MP-13: a criança extra depois do encerramento a pedido (PostgreSQL real)',
  () => {
    let database: { connection: DbConnection; close(): Promise<void> }
    let service: FulfillPurchasedComponentsService
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      service = new FulfillPurchasedComponentsService({
        purchases: new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        clock: () => new Date('2026-12-15T12:01:00.000Z'),
      })
    }, 120_000)
    afterAll(async () => {
      if (database) await database.close()
    }, 30_000)

    /** A base com os dois ciclos entregues; a extra (dois ciclos) e o encerramento, por entregar. */
    async function household() {
      const familyId = randomUUID()
      const beneficiary = { kind: 'family' as const, familyId }
      const base = baseComponent()
      const baseOrder = randomUUID()
      const baseId = purchaseSourceId(baseOrder, base.id)
      const baseVersions: number[] = []
      for (const [index, period] of [CYCLE_1, CYCLE_2].entries()) {
        const receipt = await service.fulfill({
          operationId: randomUUID(),
          orderId: baseOrder,
          componentId: base.id,
          generation: index + 1,
          snapshotSha256: 'd'.repeat(64),
          component: base,
          parentComponent: null,
          beneficiary,
          fundedAt: period.startsAt,
          period,
        })
        if (receipt.status !== 'completed') throw new Error(`base: ${JSON.stringify(receipt)}`)
        baseVersions.push(receipt.source.version)
      }
      const extra = extraComponent(baseId)
      const extraOrder = randomUUID()
      const extraSteps: Step[] = [
        {
          kind: 'cycle',
          label: 'extra1',
          command: {
            operationId: randomUUID(),
            orderId: extraOrder,
            componentId: extra.id,
            generation: 1,
            snapshotSha256: 'e'.repeat(64),
            component: extra,
            parentComponent: null,
            beneficiary,
            fundedAt: EXTRA_START,
            period: { startsAt: EXTRA_START, endsAt: CYCLE_1.endsAt },
          },
        },
        {
          kind: 'cycle',
          label: 'extra2',
          command: {
            operationId: randomUUID(),
            orderId: extraOrder,
            componentId: extra.id,
            generation: 2,
            snapshotSha256: 'e'.repeat(64),
            // O que o funil manda: a versão da base no recibo da entrega do MESMO ciclo.
            component: riderCycleComponent(extra, {
              licenseVersion: baseVersions[1]!,
              periodEndsAt: CYCLE_2.endsAt,
            }),
            parentComponent: null,
            beneficiary,
            fundedAt: CYCLE_2.startsAt,
            period: CYCLE_2,
          },
        },
      ]
      const end: Step = {
        kind: 'end',
        label: 'renovação-parada',
        command: { operationId: randomUUID(), orderId: baseOrder, componentId: base.id },
      }
      return { extraOrder, extraId: extra.id, extraSteps, end }
    }

    async function deliver(queue: Step[]) {
      const log: string[] = []
      const receipts: ComponentFulfillmentReceipt[] = []
      const pending = [...queue]
      let stalled = 0
      while (pending.length) {
        const next = pending.shift()!
        try {
          if (next.kind === 'cycle') receipts.push(await service.fulfill(next.command))
          else await service.endSubscription(next.command)
          log.push(`${next.label}:ok`)
          stalled = 0
        } catch (error) {
          log.push(`${next.label}:${error instanceof Error ? error.message : String(error)}`)
          pending.push(next)
          if (++stalled > pending.length) {
            log.push(`não converge: ${pending.map((item) => item.label).join(', ')}`)
            break
          }
        }
      }
      return { log, receipts }
    }

    async function coverage(orderId: string, componentId: string) {
      const rows = await database.connection.db
        .select()
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, 'purchase'),
            eq(accessGrants.sourceId, purchaseSourceId(orderId, componentId)),
            eq(accessGrants.status, 'active'),
          ),
        )
      const spans = rows
        .map((row) => ({ start: row.startsAt.getTime(), end: row.endsAt?.getTime() ?? Infinity }))
        .sort((a, b) => a.start - b.start)
      const merged: { start: number; end: number }[] = []
      for (const span of spans) {
        const last = merged.at(-1)
        if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
        else merged.push({ ...span })
      }
      return merged.map((span) => ({
        startsAt: new Date(span.start).toISOString(),
        endsAt: Number.isFinite(span.end) ? new Date(span.end).toISOString() : null,
      }))
    }

    test('o ciclo da extra pago antes do encerramento e entregue depois entra, até o fim pago', async () => {
      const h = await household()
      const [extra1, extra2] = h.extraSteps as [Step, Step]
      const { receipts, log } = await deliver([extra1, h.end, extra2])
      expect(log).toEqual(['extra1:ok', 'renovação-parada:ok', 'extra2:ok'])
      expect(receipts.map((receipt) => receipt.status)).toEqual(['completed', 'completed'])
      // O mês pago da extra não se perde, e ela termina com a base: no fim pago, sem a carência.
      expect(await coverage(h.extraOrder, h.extraId)).toEqual([
        { startsAt: EXTRA_START, endsAt: CYCLE_2.endsAt },
      ])
    }, 120_000)

    test('todas as ordens da extra e do encerramento, com reentregas, convergem para o fim pago', async () => {
      const failures: string[] = []
      for (const order of permutations([0, 1, 2])) {
        const h = await household()
        const steps = [...h.extraSteps, h.end]
        const queue = order.map((index) => steps[index]!)
        // O outbox reentrega a mesma operação.
        queue.push(steps[order[0]!]!, steps[order[2]!]!)
        const { log, receipts } = await deliver(queue)
        const actual = await coverage(h.extraOrder, h.extraId)
        const expected = [{ startsAt: EXTRA_START, endsAt: CYCLE_2.endsAt }]
        if (
          JSON.stringify(actual) !== JSON.stringify(expected) ||
          receipts.some((receipt) => receipt.status !== 'completed')
        )
          failures.push(
            `[${queue.map((step) => step.label).join(' → ')}] cobertura ${JSON.stringify(actual)}; recibos ${JSON.stringify(receipts.map((r) => r.status))}; ${log.join(' | ')}`,
          )
      }
      if (failures.length) throw new Error(failures.join('\n'))
    }, 240_000)

    test('sem encerramento, nada muda: a extra segue a base com a carência de sempre', async () => {
      const h = await household()
      const { receipts } = await deliver([...h.extraSteps])
      expect(receipts.map((receipt) => receipt.status)).toEqual(['completed', 'completed'])
      expect(await coverage(h.extraOrder, h.extraId)).toEqual([
        { startsAt: EXTRA_START, endsAt: familyGraceAccessEnd(CYCLE_2.endsAt) },
      ])
    }, 120_000)

    test('a marca de encerramento de OUTRA base não libera a extra com a versão velha', async () => {
      const h = await household()
      const other = await household()
      await deliver([h.extraSteps[0]!, other.end])
      // A base desta extra não foi encerrada: a versão cotada velha continua indo para revisão.
      const stale = h.extraSteps[1]!
      if (stale.kind !== 'cycle') throw new Error('ciclo esperado')
      const component = stale.command.component
      if (
        component.delivery.kind !== 'family_profile_extension' ||
        component.delivery.parent.kind !== 'existing_family_license'
      )
        throw new Error('extra esperada')
      const receipt = await service.fulfill({
        ...stale.command,
        component: riderCycleComponent(PurchasedOfferComponentSchema.parse(component), {
          licenseVersion: component.delivery.parent.expectedLicenseVersion - 1,
          periodEndsAt: CYCLE_2.endsAt,
        }),
      })
      expect(receipt.status).toBe('needs_review')
    }, 120_000)
  },
)
