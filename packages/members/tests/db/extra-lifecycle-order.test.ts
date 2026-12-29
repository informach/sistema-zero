/**
 * MP-56 (o que faltava): a ordem dos ciclos da criança extra depois do encerramento a pedido da
 * assinatura da Família, no PostgreSQL real (o caminho da P1-05: `FulfillPurchasedComponentsService`
 * + `DrizzlePurchaseFulfillmentRepository`), com o mesmo jeito de prova da
 * `hosting-lifecycle-order.test.ts`: todas as ordens, reentregas sorteadas por semente, o que
 * conflita volta para o fim da fila (o funil reentrega) e um oráculo puro.
 *
 * A família: a base mensal com três ciclos pagos (contíguos ou com um buraco maior que a carência)
 * e a criança extra que entra no meio do primeiro ciclo e acompanha a mensalidade (um ciclo dela
 * para cada ciclo da base, cotado na versão da base do recibo do MESMO ciclo, como o funil manda:
 * `riderCycleComponent`). O encerramento a pedido vem depois do último ciclo pago. A base do ciclo 1
 * e a extra do ciclo 1 chegam primeiro (a extra é comprada sobre a base entregue); depois, os ciclos 2
 * e 3 da base, os da extra e o encerramento chegam em TODAS as ordens em que o ciclo da extra vem
 * depois do ciclo da base do mesmo mês (o funil só manda a extra com o recibo da base dela).
 *
 * O oráculo da extra é o da base com os períodos dela: cada período pago vale até o fim pago mais a
 * carência (a extra que acompanha a mensalidade tem a carência da base, como na entrega de sempre) e
 * o encerramento corta tudo no maior fim pago. Em cada instante de conferência, a extra nunca cobre o
 * que a base não cobre (não reabre nem estende), e todo ciclo da extra pago antes do encerramento
 * entra (nenhum vai para revisão).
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

const EXTRA_START = '2026-12-15T12:00:00.000Z'
const CYCLES = {
  contiguous: [
    { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-01-01T12:05:00.000Z' },
    { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
    { startsAt: '2027-02-01T12:05:00.000Z', endsAt: '2027-03-01T12:05:00.000Z' },
  ],
  // O terceiro ciclo voltou depois de um buraco maior que a carência.
  gap: [
    { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-01-01T12:05:00.000Z' },
    { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
    { startsAt: '2027-03-20T12:05:00.000Z', endsAt: '2027-04-20T12:05:00.000Z' },
  ],
} as const

type Period = { startsAt: string; endsAt: string }
type Interval = { startsAt: string; endsAt: string | null }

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

function extraComponent(baseId: string, firstEndsAt: string) {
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
      endsAt: firstEndsAt,
    },
    billingAgreementRef: null,
    autoRenew: false,
    ...policies,
  })
}

/** O oráculo: a união dos períodos com a carência, cortada no maior fim pago (renovação parada). */
function expected(periods: readonly Period[]): Interval[] {
  const paidEnd = Math.max(...periods.map((period) => Date.parse(period.endsAt)))
  const spans = periods
    .map((period) => ({
      start: Date.parse(period.startsAt),
      end: Math.min(Date.parse(familyGraceAccessEnd(period.endsAt)), paidEnd),
    }))
    .sort((a, b) => a.start - b.start)
  return merge(spans)
}

function merge(spans: { start: number; end: number }[]): Interval[] {
  const merged: { start: number; end: number }[] = []
  for (const span of [...spans].sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1)
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
    else merged.push({ ...span })
  }
  return merged.map((span) => ({
    startsAt: new Date(span.start).toISOString(),
    endsAt: Number.isFinite(span.end) ? new Date(span.end).toISOString() : null,
  }))
}

const covers = (intervals: readonly Interval[], at: number) =>
  intervals.some(
    (interval) =>
      Date.parse(interval.startsAt) <= at &&
      (interval.endsAt === null || at < Date.parse(interval.endsAt)),
  )

/** Começos e fins (±1 ms) de tudo o que a base e a extra cobrem, e um ano depois do último fim. */
function checkpoints(...sets: readonly (readonly Interval[])[]): number[] {
  const points = new Set<number>()
  for (const intervals of sets)
    for (const interval of intervals) {
      const start = Date.parse(interval.startsAt)
      for (const at of [start - 1, start, start + 1]) points.add(at)
      if (interval.endsAt) {
        const end = Date.parse(interval.endsAt)
        for (const at of [end - 1, end, end + 1, end + 365 * 86_400_000]) points.add(at)
      }
    }
  return [...points].sort((a, b) => a - b)
}

type Step = { label: string; run(): Promise<ComponentFulfillmentReceipt | 'ended'> }

/** 30 ordens com a extra depois da base do mesmo ciclo, menos as 7 da extra 2 entre a base 3 e o encerramento. */
const VALID_ORDERS = 23

describe.skipIf(!accessRightsDatabaseUrl)(
  'MP-56: ordem dos ciclos da criança extra depois do encerramento (PostgreSQL real)',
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
      return merge(
        rows.map((row) => ({
          start: row.startsAt.getTime(),
          end: row.endsAt?.getTime() ?? Number.POSITIVE_INFINITY,
        })),
      )
    }

    /**
     * Uma família nova: devolve os passos (base 2 e 3, extra 2 e 3 e o encerramento) e a entrega
     * já feita da base 1 e da extra 1. O comando da extra do ciclo n é montado na primeira vez que
     * sai da fila, com a versão do recibo da base do ciclo n; a reentrega manda o MESMO comando.
     */
    async function household(cycles: readonly Period[]) {
      const familyId = randomUUID()
      const beneficiary = { kind: 'family' as const, familyId }
      const base = baseComponent()
      const baseOrder = randomUUID()
      const baseId = purchaseSourceId(baseOrder, base.id)
      const extra = extraComponent(baseId, cycles[0]!.endsAt)
      const extraOrder = randomUUID()
      const baseVersions = new Map<number, number>()
      const baseCommands = cycles.map(
        (period, index): ComponentFulfillmentCommand => ({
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
        }),
      )
      const extraOperations = cycles.map(() => randomUUID())
      const extraCommands = new Map<number, ComponentFulfillmentCommand>()
      const extraPeriods = cycles.map((period, index) =>
        index === 0 ? { startsAt: EXTRA_START, endsAt: period.endsAt } : period,
      )
      const extraCommand = (cycle: number): ComponentFulfillmentCommand => {
        const known = extraCommands.get(cycle)
        if (known) return known
        const period = extraPeriods[cycle - 1]!
        const version = baseVersions.get(cycle)
        if (cycle > 1 && version === undefined)
          throw new Error(`extra${cycle} antes da base${cycle}: a fila do teste está errada`)
        const command: ComponentFulfillmentCommand = {
          operationId: extraOperations[cycle - 1]!,
          orderId: extraOrder,
          componentId: extra.id,
          generation: cycle,
          snapshotSha256: 'e'.repeat(64),
          component:
            cycle === 1
              ? extra
              : riderCycleComponent(extra, {
                  licenseVersion: version as number,
                  periodEndsAt: period.endsAt,
                }),
          parentComponent: null,
          beneficiary,
          fundedAt: period.startsAt,
          period,
        }
        extraCommands.set(cycle, command)
        return command
      }
      const baseStep = (cycle: number): Step => ({
        label: `base${cycle}`,
        async run() {
          const receipt = await service.fulfill(baseCommands[cycle - 1]!)
          if (receipt.status === 'completed' && !baseVersions.has(cycle))
            baseVersions.set(cycle, receipt.source.version)
          return receipt
        },
      })
      const extraStep = (cycle: number): Step => ({
        label: `extra${cycle}`,
        run: () => service.fulfill(extraCommand(cycle)),
      })
      const endOperation = randomUUID()
      const end: Step = {
        label: 'renovação-parada',
        async run() {
          await service.endSubscription({
            operationId: endOperation,
            orderId: baseOrder,
            componentId: base.id,
          })
          return 'ended'
        },
      }
      const first = await deliver([baseStep(1), extraStep(1)])
      if (first.receipts.some((receipt) => receipt.status !== 'completed'))
        throw new Error(`começo da família: ${first.log.join(' | ')}`)
      return {
        steps: {
          base2: baseStep(2),
          base3: baseStep(3),
          extra2: extraStep(2),
          extra3: extraStep(3),
          end,
        },
        extra1: extraStep(1),
        base1: baseStep(1),
        base: { orderId: baseOrder, componentId: base.id },
        extra: { orderId: extraOrder, componentId: extra.id },
        extraPeriods,
        extraCommand,
        baseVersions,
      }
    }

    async function deliver(queue: Step[]) {
      const log: string[] = []
      const receipts: ComponentFulfillmentReceipt[] = []
      const pending = [...queue]
      let stalled = 0
      while (pending.length) {
        const next = pending.shift()!
        try {
          const result = await next.run()
          if (result !== 'ended') receipts.push(result)
          log.push(`${next.label}:${result === 'ended' ? 'ok' : result.status}`)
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

    const ORDERED = ['base2', 'base3', 'extra2', 'extra3', 'renovação-parada'] as const
    const KEYS = ['base2', 'base3', 'extra2', 'extra3', 'end'] as const
    // O funil só manda a extra do ciclo n com a base do ciclo n entregue. A extra do ciclo 2 que
    // chega depois da base do ciclo 3 e ANTES do encerramento não é "depois do encerramento": sem a
    // marca, a versão da base precisa ser a cotada e ela vai para revisão, como sempre foi (o funil
    // entrega a extra junto com a base do mesmo ciclo; o mês seguinte só vem um mês depois).
    const valid = permutations([0, 1, 2, 3, 4]).filter(
      (order) =>
        order.indexOf(2) > order.indexOf(0) &&
        order.indexOf(3) > order.indexOf(1) &&
        !(order.indexOf(2) > order.indexOf(1) && order.indexOf(2) < order.indexOf(4)),
    )

    for (const [variant, cycles] of Object.entries(CYCLES))
      test(`${variant}: todas as ordens e reentregas da extra e do encerramento convergem, sem reabrir nem estender`, async () => {
        const random = rng(BASE_SEED ^ (variant === 'gap' ? 0x56e7 : 0x56e3))
        const failures: string[] = []
        expect(valid).toHaveLength(VALID_ORDERS)
        for (const order of valid) {
          const h = await household(cycles)
          const queue: Step[] = order.map((index) => h.steps[KEYS[index]!])
          // Reentregas da mesma operação, cada uma depois da primeira entrega dela (o outbox manda
          // de novo; a extra do ciclo 1 e a base do ciclo 1 também).
          for (let n = 0; n < 2; n++) {
            const pool: Step[] = [...queue, h.base1, h.extra1]
            const pick = pool[Math.floor(random() * pool.length)]!
            const after = Math.max(queue.indexOf(pick), -1)
            queue.splice(after + 1 + Math.floor(random() * (queue.length - after)), 0, pick)
          }
          const label = queue.map((step) => step.label).join(' → ')
          const { log, receipts } = await deliver(queue)
          const baseOracle = expected(cycles)
          const extraOracle = expected(h.extraPeriods)
          const base = await coverage(h.base.orderId, h.base.componentId)
          const extra = await coverage(h.extra.orderId, h.extra.componentId)
          const problems: string[] = []
          if (receipts.some((receipt) => receipt.status !== 'completed'))
            problems.push(`recibos ${JSON.stringify(receipts.map((receipt) => receipt.status))}`)
          if (JSON.stringify(base) !== JSON.stringify(baseOracle))
            problems.push(`base ${JSON.stringify(base)} ≠ ${JSON.stringify(baseOracle)}`)
          if (JSON.stringify(extra) !== JSON.stringify(extraOracle))
            problems.push(`extra ${JSON.stringify(extra)} ≠ ${JSON.stringify(extraOracle)}`)
          for (const at of checkpoints(base, extra))
            if (covers(extra, at) && !covers(base, at)) {
              problems.push(`a extra cobre ${new Date(at).toISOString()} sem a base`)
              break
            }
          if (problems.length)
            failures.push(`[${label}] ${problems.join('; ')}; ${log.join(' | ')}`)
        }
        if (failures.length)
          throw new Error(
            `${failures.length} de ${valid.length} ordens divergem (semente ${BASE_SEED}, ${ORDERED.join('/')}):\n${failures.join('\n')}`,
          )
      }, 300_000)

    test('a cobrança da extra de um mês que a base não pagou não entra depois do encerramento', async () => {
      const cycles = CYCLES.contiguous
      const h = await household(cycles)
      const all = await deliver([
        h.steps.base2,
        h.steps.extra2,
        h.steps.base3,
        h.steps.extra3,
        h.steps.end,
      ])
      expect(all.log.every((line) => line.endsWith(':completed') || line.endsWith(':ok'))).toBe(
        true,
      )
      const before = await coverage(h.extra.orderId, h.extra.componentId)
      // Um quarto mês que a base nunca pagou, cotado na versão de agora da base: vai para revisão.
      const fourth = { startsAt: cycles[2].endsAt, endsAt: '2027-04-01T12:05:00.000Z' }
      const late = h.extraCommand(3)
      const receipt = await service.fulfill({
        ...late,
        operationId: randomUUID(),
        generation: 4,
        // A versão do recibo da base do ciclo 3: anterior à de agora, aceita só pelo encerramento.
        component: riderCycleComponent(late.component, {
          licenseVersion: h.baseVersions.get(3) as number,
          periodEndsAt: fourth.endsAt,
        }),
        fundedAt: fourth.startsAt,
        period: fourth,
      })
      expect(receipt.status).toBe('needs_review')
      expect(await coverage(h.extra.orderId, h.extra.componentId)).toEqual(before)
      expect(before).toEqual(expected(h.extraPeriods))
    }, 120_000)
  },
)
