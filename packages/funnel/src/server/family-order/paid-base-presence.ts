import { randomUUID } from 'node:crypto'
import { componentPeriod, FamilyEarlyExitLineSchema } from '@sistemazero/core/commerce/family-order'
import {
  isFamilyBaseDelivery,
  type PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import {
  type FamilyPauseFundingFact,
  type FamilyPauseFundingRequest,
  type FamilyPauseFundingResponse,
  FamilyPauseFundingResponseSchema,
  type FamilyPauseFundingTarget,
  type FamilyPauseReturnRequest,
  FamilyPauseReturnRequestSchema,
  FamilyPauseReturnResponseSchema,
} from '@sistemazero/core/family-commerce/pause-return'
import { and, asc, eq, gt, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { componentEarlyExits, familyOrders } from '../../db/schema'
import {
  FamilyPauseReturnUnavailableError,
  type PauseReturnWindow,
  pauseReturnWindow,
} from './pause-return-window'
import { planOperations } from './plan'
import { readOrderSnapshot } from './snapshot'
import { captureFamilyOrderState, type OrderDetail, readFamilyOrderDetails } from './store'

export interface PauseFundingSource {
  read(
    request: FamilyPauseFundingRequest,
    window: PauseReturnWindow,
  ): Promise<FamilyPauseFundingResponse>
}
type Period = { startsAt: string; endsAt: string | null }
type Candidate = {
  detail: OrderDetail
  component: PurchasedOfferComponent
  period: Period
  targets: FamilyPauseFundingTarget[]
  paymentPeriod: Period | null
  cyclePaidAt: Date | null
}

/** Lê os pedidos originais e o dinheiro atual, sem conceder licença nem inferir família pelo email. */
export function createPaidFamilyBasePresence(
  db: Database,
  source: PauseFundingSource,
  clock: () => Date = () => new Date(),
) {
  const readExits = async (
    reader: Pick<Database, 'select'>,
    familyId: string,
    beforeSql: () => Promise<void>,
  ) => {
    await beforeSql()
    // Fonte durável do protocolo de encerramento; pagamento parcial não muda PAID.
    return reader
      .select({
        operationId: componentEarlyExits.operationId,
        orderId: componentEarlyExits.orderId,
        componentId: componentEarlyExits.componentId,
        endsAt: componentEarlyExits.endsAt,
        state: componentEarlyExits.state,
        lines: componentEarlyExits.lines,
        revision: sql<string>`xmin::text`,
      })
      .from(componentEarlyExits)
      .where(eq(componentEarlyExits.familyId, familyId))
      .orderBy(asc(componentEarlyExits.operationId))
  }
  return {
    async read(raw: FamilyPauseReturnRequest, window = pauseReturnWindow(clock)) {
      try {
        const request = FamilyPauseReturnRequestSchema.parse(raw)
        const captured = await db.transaction(
          async (tx) => {
            const beforeSql = async () => {
              const ms = String(window.remainingMs())
              await tx.execute(
                sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true)`,
              )
              window.assertCurrent()
            }
            await beforeSql()
            const fingerprint = await captureFamilyOrderState(tx, request.familyId)
            const details: OrderDetail[] = []
            let after: string | null = null
            for (;;) {
              await beforeSql()
              const rows = await tx
                .select({ id: familyOrders.id })
                .from(familyOrders)
                .where(
                  and(
                    eq(familyOrders.familyId, request.familyId),
                    after ? gt(familyOrders.id, after) : undefined,
                  ),
                )
                .orderBy(asc(familyOrders.id))
                .limit(100)
              const page = await readFamilyOrderDetails(
                tx,
                rows.map((row) => row.id),
                beforeSql,
              )
              if (page.length !== rows.length) throw new FamilyPauseReturnUnavailableError()
              details.push(...page)
              window.assertCurrent()
              if (rows.length < 100) break
              after = rows[rows.length - 1]?.id ?? null
              if (!after) throw new FamilyPauseReturnUnavailableError()
            }
            const exits = await readExits(tx, request.familyId, beforeSql)
            return { fingerprint, details, exits }
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        window.assertCurrent()
        const original = captured.details.find((item) => item.order.id === request.sourceOrderId)
        const originalSnapshot = original ? readOrderSnapshot(original.order) : null
        if (
          !original ||
          !originalSnapshot?.ok ||
          !original.charges.some(
            (charge) =>
              charge.subscriptionId === request.sourceSubscriptionId &&
              charge.componentIds.some((id) =>
                originalSnapshot.snapshot.components.some(
                  (component) =>
                    component.id === id &&
                    isFamilyBaseDelivery(component.delivery) &&
                    component.duration.kind === 'billing_cycle',
                ),
              ),
          )
        )
          throw new FamilyPauseReturnUnavailableError()
        const originalCharge = original.charges.find(
          (charge) => charge.subscriptionId === request.sourceSubscriptionId,
        )
        if (!originalCharge) throw new FamilyPauseReturnUnavailableError()
        const originalTarget = {
          kind: 'subscription',
          subscriptionId: request.sourceSubscriptionId,
          orderId: request.sourceOrderId,
          chargeId: originalCharge.id,
        } as const
        const candidates: Candidate[] = [],
          subscriptionsToCheck: Extract<FamilyPauseFundingTarget, { kind: 'subscription' }>[] = []
        let uncertain = false
        for (const detail of captured.details) {
          window.assertCurrent()
          if (detail.order.id === request.sourceOrderId) continue
          const read = readOrderSnapshot(detail.order)
          if (!read.ok) {
            uncertain = true
            continue
          }
          const planned = planOperations({
            snapshot: read.snapshot,
            components: detail.components,
            fundings: detail.fundings,
            charges: detail.charges,
            cycles: detail.cycles,
            operations: detail.operations,
          })
          for (const component of read.snapshot.components) {
            if (!isFamilyBaseDelivery(component.delivery)) continue
            let stopped = false,
              exitUncertain = false,
              exitEnd: number | null = null
            for (const exit of captured.exits) {
              const parsed = FamilyEarlyExitLineSchema.array().safeParse(exit.lines)
              if (!parsed.success) throw new FamilyPauseReturnUnavailableError()
              if (exit.state === 'not_active') {
                if (parsed.data.length) throw new FamilyPauseReturnUnavailableError()
                continue // Nada foi encerrado: a data do pedido não é prova de corte da base.
              }
              const direct = exit.orderId === detail.order.id && exit.componentId === component.id
              const line = parsed.data.find(
                (item) =>
                  item.role === 'base' &&
                  item.orderId === detail.order.id &&
                  item.componentId === component.id,
              )
              if (!direct && !line) continue
              const end = exit.endsAt.getTime()
              const proven =
                line &&
                detail.operations.some(
                  (operation) =>
                    operation.componentId === component.id &&
                    operation.state === 'completed' &&
                    operation.receipt?.status === 'completed' &&
                    operation.receipt.source.id === line.sourceId,
                )
              if (!Number.isFinite(end) || exit.state === 'requested' || !proven) {
                exitUncertain = true
                continue
              }
              if (end <= clock().getTime()) stopped = true
              else exitEnd = Math.min(exitEnd ?? end, end)
            }
            if (exitUncertain) {
              uncertain = true
              continue
            }
            if (stopped) continue
            const row = detail.components.find((item) => item.componentId === component.id)
            if (!row) {
              uncertain = true
              continue
            }
            const own = detail.fundings.filter((item) => item.componentId === component.id)
            const charges = detail.charges.filter((charge) =>
              charge.componentIds.includes(component.id),
            )
            if (row.fundingState !== 'funded') {
              if (
                charges.some((charge) => charge.attemptedAt && charge.state !== 'failed') ||
                detail.order.creditState === 'reserved'
              )
                uncertain = true
              continue
            }
            if (
              !row.fundedAt ||
              row.reviewReason ||
              row.netCents !== component.netCents ||
              row.offerId !== component.sourceOffer.offerId ||
              row.offerRevision !== component.sourceOffer.offerRevision ||
              row.termsSha256 !== component.sourceOffer.termsSha256 ||
              row.termsVersion !== component.sourceOffer.termsVersion ||
              !own.length ||
              own.some((funding) => funding.state !== 'confirmed' || !funding.confirmedAt) ||
              own.reduce((sum, f) => sum + f.amountCents, 0) !== row.netCents ||
              Math.max(...own.map((f) => f.confirmedAt?.getTime() ?? 0)) !== row.fundedAt.getTime()
            ) {
              uncertain = true
              continue
            }
            const credits: FamilyPauseFundingTarget[] = []
            for (const funding of own.filter((item) => item.sourceKind === 'credit')) {
              if (
                !detail.order.creditSourcePaymentId ||
                !funding.creditApplicationId ||
                detail.order.creditState !== 'applied'
              ) {
                uncertain = true
                continue
              }
              credits.push({
                kind: 'credit',
                sourcePaymentId: detail.order.creditSourcePaymentId,
                claimId: funding.creditApplicationId,
                orderId: detail.order.id,
                amountCents: funding.amountCents,
              })
            }
            if (credits.length !== own.filter((item) => item.sourceKind === 'credit').length)
              continue
            if (component.duration.kind === 'billing_cycle') {
              const charge = charges.find((item) => item.kind === 'subscription')
              if (!charge?.subscriptionId) {
                uncertain = true
                continue
              }
              const sub = {
                kind: 'subscription',
                subscriptionId: charge.subscriptionId,
                orderId: detail.order.id,
                chargeId: charge.id,
              } as const
              subscriptionsToCheck.push(sub)
              const cycles = detail.cycles.filter((cycle) => cycle.chargeId === charge.id)
              for (const cycle of cycles) {
                if (cycle.state !== 'verified' || !cycle.period) {
                  uncertain = true
                  continue
                }
                const period = componentPeriod(component, cycle.paidAt.toISOString(), cycle.period)
                if (!period) {
                  uncertain = true
                  continue
                }
                candidates.push({
                  detail,
                  component,
                  period:
                    exitEnd !== null && period.endsAt && exitEnd < Date.parse(period.endsAt)
                      ? { ...period, endsAt: new Date(exitEnd).toISOString() }
                      : period,
                  paymentPeriod: period,
                  cyclePaidAt: cycle.paidAt,
                  targets: [
                    {
                      kind: 'payment',
                      paymentId: cycle.paymentId,
                      orderId: detail.order.id,
                      chargeId: charge.id,
                      subscriptionId: charge.subscriptionId,
                    },
                    sub,
                    ...(cycle.paymentId === charge.paymentId ? credits : []),
                  ],
                })
              }
            } else {
              const frozen = detail.operations.filter(
                (operation) => operation.componentId === component.id,
              )
              const operation =
                frozen.length === 1
                  ? frozen[0]
                  : frozen.length === 0
                    ? planned.operations.find((operation) => operation.componentId === component.id)
                    : null
              const period = operation?.period
              if (
                !operation ||
                ('state' in operation && operation.state === 'needs_review') ||
                !period ||
                !period.endsAt ||
                !Number.isFinite(Date.parse(period.startsAt)) ||
                !Number.isFinite(Date.parse(period.endsAt)) ||
                Date.parse(period.endsAt) <= Date.parse(period.startsAt)
              ) {
                uncertain = true
                continue
              }
              const targets = [...credits]
              for (const funding of own.filter((item) => item.sourceKind === 'payment')) {
                const charge = charges.find((item) => item.id === funding.chargeId)
                if (!charge || !funding.paymentId) {
                  uncertain = true
                  continue
                }
                targets.push({
                  kind: 'payment',
                  paymentId: funding.paymentId,
                  orderId: detail.order.id,
                  chargeId: charge.id,
                  subscriptionId: charge.subscriptionId,
                })
              }
              if (targets.length !== own.length) {
                uncertain = true
                continue
              }
              candidates.push({
                detail,
                component,
                period:
                  exitEnd !== null && exitEnd < Date.parse(period.endsAt)
                    ? { ...period, endsAt: new Date(exitEnd).toISOString() }
                    : period,
                paymentPeriod: null,
                cyclePaidAt: null,
                targets,
              })
            }
          }
        }
        const targets = [
          ...new Map(
            [
              originalTarget,
              ...candidates.flatMap((item) => item.targets),
              ...subscriptionsToCheck,
            ].map((target) => [JSON.stringify(target), target]),
          ).values(),
        ]
        const facts = new Map<string, FamilyPauseFundingFact>()
        const pages = Array.from({ length: Math.ceil(targets.length / 50) }, (_, i) =>
          targets.slice(i * 50, i * 50 + 50),
        )
        let page = 0
        await Promise.all(
          Array.from({ length: Math.min(4, pages.length) }, async () => {
            for (;;) {
              const batch = pages[page++]
              if (!batch) return
              window.assertCurrent()
              const input = {
                purpose: 'family_pause_funding_v1',
                operationId: randomUUID(),
                consumerId: request.consumerId,
                familyId: request.familyId,
                targets: batch,
              } as const
              const answer = FamilyPauseFundingResponseSchema.parse(
                await source.read(input, window),
              )
              if (JSON.stringify(answer.request) !== JSON.stringify(input))
                throw new FamilyPauseReturnUnavailableError()
              window.narrow(answer.checkedAt, answer.validUntil)
              for (const fact of answer.facts) facts.set(JSON.stringify(fact.target), fact)
            }
          }),
        )
        const now = clock().getTime()
        const originalFact = facts.get(JSON.stringify(originalTarget))
        if (
          originalFact?.resolution !== 'found' ||
          !['CANCELED', 'EXPIRED'].includes(originalFact.subscriptionStatus ?? '')
        )
          throw new FamilyPauseReturnUnavailableError()
        let returned = false,
          witnessEnd = 0,
          nextFundedStart = Number.POSITIVE_INFINITY
        const fundedSubscriptions = new Set<string>()
        for (const candidate of candidates) {
          const applicable =
            Date.parse(candidate.period.startsAt) <= now &&
            candidate.period.endsAt !== null &&
            Date.parse(candidate.period.endsAt) > now
          let known = true,
            refunded = false
          for (const target of candidate.targets) {
            const fact = facts.get(JSON.stringify(target))
            if (fact?.resolution !== 'found') {
              known = false
              continue
            }
            if (target.kind === 'credit') {
              if (fact.creditState !== 'APPLIED' || !fact.creditAppliedAt) known = false
              const funding = candidate.detail.fundings.find(
                (f) =>
                  f.componentId === candidate.component.id &&
                  f.creditApplicationId === target.claimId,
              )
              if (
                !funding?.confirmedAt ||
                Date.parse(fact.creditAppliedAt ?? '') !== funding.confirmedAt.getTime()
              )
                known = false
            } else if (target.kind === 'payment') {
              const charge = candidate.detail.charges.find((c) => c.id === target.chargeId)
              const expectedAmount =
                charge?.kind === 'subscription' &&
                charge.paymentId === target.paymentId &&
                charge.firstChargeCents !== null
                  ? charge.firstChargeCents
                  : charge?.amountCents
              if (fact.paymentAmountCents !== expectedAmount) known = false
              const expectedPaidAt =
                candidate.cyclePaidAt ??
                candidate.detail.fundings.find(
                  (funding) =>
                    funding.componentId === candidate.component.id &&
                    funding.chargeId === target.chargeId &&
                    funding.paymentId === target.paymentId,
                )?.confirmedAt
              if (!expectedPaidAt || Date.parse(fact.paidAt ?? '') !== expectedPaidAt.getTime())
                known = false
              if (fact.paymentStatus === 'REFUNDED') {
                refunded = true
                continue
              }
              if (
                fact.paymentStatus !== 'PAID' ||
                (fact.refundState && fact.refundState !== 'REJECTED') ||
                !fact.paidAt
              ) {
                known = false
                continue
              }
              if (
                candidate.paymentPeriod &&
                JSON.stringify(fact.period) !== JSON.stringify(candidate.paymentPeriod)
              )
                known = false
            } else if (fact.subscriptionStatus === 'PENDING') known = false
          }
          if (known && !refunded && applicable) {
            returned = true
            witnessEnd = Math.max(witnessEnd, Date.parse(candidate.period.endsAt ?? ''))
            for (const target of candidate.targets)
              if (target.kind === 'subscription') fundedSubscriptions.add(target.subscriptionId)
          }
          if (known && !refunded && Date.parse(candidate.period.startsAt) > now)
            nextFundedStart = Math.min(nextFundedStart, Date.parse(candidate.period.startsAt))
          if (!known) uncertain = true
        }
        for (const target of subscriptionsToCheck) {
          const fact = facts.get(JSON.stringify(target))
          if (fact?.resolution !== 'found' || fact.subscriptionStatus === 'PENDING')
            uncertain = true
          if (
            fact?.subscriptionStatus === 'ACTIVE' &&
            !fundedSubscriptions.has(target.subscriptionId)
          )
            uncertain = true
        }
        if (!returned && uncertain) throw new FamilyPauseReturnUnavailableError()
        if (returned) window.clipUntil(new Date(witnessEnd).toISOString())
        else if (Number.isFinite(nextFundedStart))
          window.clipUntil(new Date(nextFundedStart).toISOString())
        await db.transaction(
          async (tx) => {
            const beforeSql = async () => {
              const ms = String(window.remainingMs())
              await tx.execute(
                sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true)`,
              )
              window.assertCurrent()
            }
            await beforeSql()
            if ((await captureFamilyOrderState(tx, request.familyId)) !== captured.fingerprint)
              throw new FamilyPauseReturnUnavailableError()
            if (
              JSON.stringify(await readExits(tx, request.familyId, beforeSql)) !==
              JSON.stringify(captured.exits)
            )
              throw new FamilyPauseReturnUnavailableError()
            window.assertCurrent()
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        const answer = FamilyPauseReturnResponseSchema.parse({
          request,
          complete: true,
          hasFundedBase: returned,
          checkedAt: window.checkedAt,
          validUntil: window.validUntil,
        })
        window.assertCurrent()
        return answer
      } catch {
        throw new FamilyPauseReturnUnavailableError()
      }
    },
  }
}
