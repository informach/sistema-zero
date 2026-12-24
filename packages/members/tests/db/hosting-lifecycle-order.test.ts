/**
 * MP-56: qualquer ordem e repetição das entregas do ciclo de vida da assinatura da Família
 * converge para a maior versão efetiva, no PostgreSQL real (o mesmo caminho da P1-05:
 * `FulfillPurchasedComponentsService` + `DrizzlePurchaseFulfillmentRepository`).
 *
 * Eventos concretos: três ciclos pagos (compra, renovação, renovação; contíguos ou com um buraco
 * maior que a carência) e o encerramento a pedido (renovação parada) DEPOIS do último ciclo pago.
 * Cada entrega pode chegar repetida (a mesma operação) e fora de ordem; a que conflita volta para
 * o fim da fila (o funil reentrega), como o "outbox reentregue".
 *
 * O oráculo é puro: a cobertura é a união de [início, fim pago + carência) de cada ciclo; com a
 * renovação parada, o acesso termina no fim pago (sem a carência). A regra do jogo hospedado
 * (`resolveHostedPlayRule`) sobre as concessões ativas tem de dar o mesmo que sobre o oráculo.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import {
  familyGraceAccessEnd,
  PurchasedOfferComponentSchema,
} from '@sistemazero/core/family-commerce'
import { resolveHostedPlayRule } from '@sistemazero/core/multiplayer/hosted-play'
import { and, eq } from 'drizzle-orm'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import { accessGrants } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const BASE_SEED = (() => {
  const raw = process.env.MP56_SEED
  return raw ? Number(raw) >>> 0 : 0x5620_2612
})()

/** O mesmo gerador reproduzível das provas do Multiplayer (mulberry32). */
function rng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b_79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]]
  return items.flatMap((item, index) =>
    permutations(items.filter((_, i) => i !== index)).map((rest) => [item, ...rest]),
  )
}

const FUNDED_AT = '2026-12-01T12:05:00.000Z'
const CYCLES = {
  contiguous: [
    { startsAt: FUNDED_AT, endsAt: '2027-01-01T12:05:00.000Z' },
    { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
    { startsAt: '2027-02-01T12:05:00.000Z', endsAt: '2027-03-01T12:05:00.000Z' },
  ],
  // A cobrança do terceiro ciclo voltou depois de um buraco maior que a carência.
  gap: [
    { startsAt: FUNDED_AT, endsAt: '2027-01-01T12:05:00.000Z' },
    { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
    { startsAt: '2027-03-20T12:05:00.000Z', endsAt: '2027-04-20T12:05:00.000Z' },
  ],
} as const

function component() {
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
      resources: [{ kind: 'journey', audience: 'kids' }],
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
}

type Delivery =
  | { kind: 'cycle'; label: string; command: ComponentFulfillmentCommand }
  | {
      kind: 'end'
      label: string
      command: { operationId: string; orderId: string; componentId: string }
    }

type Interval = { startsAt: string; endsAt: string | null }

/** O oráculo: a união dos ciclos com a carência; renovação parada corta no fim pago. */
function expected(cycles: readonly Interval[], stopped: boolean): Interval[] {
  const paidEnd = Math.max(...cycles.map((cycle) => Date.parse(cycle.endsAt!)))
  const spans = cycles
    .map((cycle) => ({
      start: Date.parse(cycle.startsAt),
      end: stopped
        ? Math.min(Date.parse(familyGraceAccessEnd(cycle.endsAt!)), paidEnd)
        : Date.parse(familyGraceAccessEnd(cycle.endsAt!)),
    }))
    .sort((a, b) => a.start - b.start)
  const merged: { start: number; end: number }[] = []
  for (const span of spans) {
    const last = merged.at(-1)
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
    else merged.push({ ...span })
  }
  return merged.map((span) => ({
    startsAt: new Date(span.start).toISOString(),
    endsAt: new Date(span.end).toISOString(),
  }))
}

function mergedOf(rows: readonly { startsAt: Date; endsAt: Date | null }[]): Interval[] {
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

/** Instantes de conferência da regra: começo, fins pagos, fins com carência e T + 12 meses. */
function checkpoints(intervals: readonly Interval[]): string[] {
  const points = new Set<number>()
  for (const interval of intervals) {
    points.add(Date.parse(interval.startsAt))
    if (interval.endsAt) {
      const end = Date.parse(interval.endsAt)
      for (const at of [end - 1, end, end + 1, end + 400 * 86_400_000]) points.add(at)
    }
  }
  return [...points].sort((a, b) => a - b).map((at) => new Date(at).toISOString())
}

const asRule = (intervals: readonly Interval[], now: string) =>
  resolveHostedPlayRule({
    now,
    intervals: intervals.map((interval, index) => ({
      ...interval,
      sourceId: `grant:${index}`,
      sourceVersion: 1,
      benefits: { singlePlayer: true, multiplayer: true },
    })),
  })

describe.skipIf(!accessRightsDatabaseUrl)(
  'MP-56: ordem e repetição do ciclo de vida da assinatura (PostgreSQL real)',
  () => {
    let database: { connection: DbConnection; close(): Promise<void> }
    let service: FulfillPurchasedComponentsService
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      service = new FulfillPurchasedComponentsService({
        purchases: new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        clock: () => new Date('2026-12-01T12:06:00.000Z'),
      })
    }, 120_000)
    afterAll(async () => {
      if (database) await database.close()
    }, 30_000)

    function story(cycles: readonly Interval[], stopped: boolean): Delivery[] {
      const item = component()
      const orderId = randomUUID()
      const familyId = randomUUID()
      const deliveries: Delivery[] = cycles.map((period, index) => ({
        kind: 'cycle',
        label: `ciclo${index + 1}`,
        command: {
          operationId: randomUUID(),
          orderId,
          componentId: item.id,
          generation: index + 1,
          snapshotSha256: 'd'.repeat(64),
          component: item,
          parentComponent: null,
          beneficiary: { kind: 'family', familyId },
          fundedAt: period.startsAt,
          period: { startsAt: period.startsAt, endsAt: period.endsAt },
        },
      }))
      if (stopped)
        deliveries.push({
          kind: 'end',
          label: 'renovação-parada',
          command: { operationId: randomUUID(), orderId, componentId: item.id },
        })
      return deliveries
    }

    /** Entrega como o funil: o que conflita volta para o fim da fila; sem progresso, não converge. */
    async function deliver(queue: Delivery[]): Promise<string[]> {
      const log: string[] = []
      const pending = [...queue]
      let stalled = 0
      while (pending.length) {
        const next = pending.shift()!
        try {
          if (next.kind === 'cycle') await service.fulfill(next.command)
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
      return log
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
      return mergedOf(rows)
    }

    for (const [variant, cycles] of Object.entries(CYCLES))
      for (const stopped of [true, false])
        test(`${variant}${stopped ? ', renovação parada' : ''}: todas as ordens e repetições convergem`, async () => {
          const random = rng(BASE_SEED ^ (variant === 'gap' ? 0x9e37 : 0x79b9) ^ (stopped ? 1 : 0))
          const oracle = expected(cycles, stopped)
          const sample = story(cycles, stopped)
          const failures: string[] = []
          for (const order of permutations(sample.map((_, index) => index))) {
            const deliveries = story(cycles, stopped)
            const queue = order.map((index) => deliveries[index]!)
            // Reentrega da mesma operação (o outbox mandou de novo), em lugar sorteado.
            for (let n = 0; n < 2; n++)
              queue.splice(
                Math.floor(random() * (queue.length + 1)),
                0,
                deliveries[Math.floor(random() * deliveries.length)]!,
              )
            const log = await deliver(queue)
            const first = deliveries[0]!.command
            const actual = await coverage(first.orderId, first.componentId)
            const label = queue.map((item) => item.label).join(' → ')
            if (JSON.stringify(actual) !== JSON.stringify(oracle)) {
              failures.push(
                `[${label}] cobertura ${JSON.stringify(actual)} ≠ oráculo ${JSON.stringify(oracle)}; entregas: ${log.join(' | ')}`,
              )
              continue
            }
            for (const now of checkpoints(oracle))
              expect({ order: label, now, rule: asRule(actual, now) }).toEqual({
                order: label,
                now,
                rule: asRule(oracle, now),
              })
          }
          if (failures.length)
            throw new Error(
              `${failures.length} ordens não convergem (semente ${BASE_SEED}):\n${failures.join('\n')}`,
            )
        }, 240_000)
  },
)
