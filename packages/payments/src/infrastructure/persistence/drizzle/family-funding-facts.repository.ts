import {
  FAMILY_ORDER_FAMILY_ID_KEY,
  FAMILY_PAUSE_WINDOW_MS,
  type FamilyPauseFundingFact,
  type FamilyPauseFundingRequest,
  FamilyPauseFundingRequestSchema,
  FamilyPauseFundingResponseSchema,
} from '@sistemazero/core/family-commerce/pause-return'
import { inArray, sql } from 'drizzle-orm'
import { PaymentAggregate } from '../../../domain/payment/payment.aggregate'
import {
  type FamilyFundingFactsReader,
  FamilyPauseFactsUnavailableError,
} from '../../../domain/subscription-pause/family-funding-facts.port'
import type { Database } from './db'
import { rowToSnapshot } from './payment.repository'
import { payments, subscriptions } from './schema'

/** Fatos mínimos, sem nomes/contatos/cartões. Toda a lista usa uma RR e a janela original. */
export class DrizzleFamilyFundingFactsReader implements FamilyFundingFactsReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async read(raw: FamilyPauseFundingRequest) {
    const start = this.clock().getTime(),
      monotonic = performance.now()
    const deadline = start + FAMILY_PAUSE_WINDOW_MS
    let lastObserved = start
    const current = () => {
      const now = this.clock().getTime()
      if (
        !Number.isFinite(now) ||
        now < lastObserved ||
        now >= deadline ||
        performance.now() - monotonic >= FAMILY_PAUSE_WINDOW_MS
      )
        throw new FamilyPauseFactsUnavailableError()
      lastObserved = now
      return Math.max(
        1,
        Math.floor(
          Math.min(deadline - now, FAMILY_PAUSE_WINDOW_MS - (performance.now() - monotonic)),
        ),
      )
    }
    try {
      const input = FamilyPauseFundingRequestSchema.parse(raw)
      const facts = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const ms = String(current())
            await tx.execute(
              sql`select set_config('statement_timeout', ${ms}, true), set_config('lock_timeout', ${ms}, true)`,
            )
            current()
          }
          const paymentIds = input.targets.flatMap((target) =>
            target.kind === 'subscription'
              ? []
              : [target.kind === 'payment' ? target.paymentId : target.sourcePaymentId],
          )
          const subscriptionIds = input.targets.flatMap((target) =>
            target.kind === 'subscription' ? [target.subscriptionId] : [],
          )
          await budget()
          const paymentRows = paymentIds.length
            ? await tx.select().from(payments).where(inArray(payments.id, paymentIds))
            : []
          await budget()
          const subscriptionRows = subscriptionIds.length
            ? await tx
                .select()
                .from(subscriptions)
                .where(inArray(subscriptions.id, subscriptionIds))
            : []
          const byPayment = new Map(paymentRows.map((row) => [row.id, row]))
          const bySubscription = new Map(subscriptionRows.map((row) => [row.id, row]))
          const result: FamilyPauseFundingFact[] = input.targets.map((target) => {
            const fact: FamilyPauseFundingFact = {
              target,
              resolution: 'absent',
              paymentStatus: null,
              paymentAmountCents: null,
              refundState: null,
              paidAt: null,
              period: null,
              creditState: null,
              creditAppliedAt: null,
              subscriptionStatus: null,
            }
            if (target.kind === 'subscription') {
              const row = bySubscription.get(target.subscriptionId)
              if (!row) return fact
              fact.resolution =
                row.consumerId === input.consumerId &&
                row.metadata.familyOrderId === target.orderId &&
                row.metadata.chargeId === target.chargeId &&
                row.metadata[FAMILY_ORDER_FAMILY_ID_KEY] === input.familyId
                  ? 'found'
                  : 'unqualified'
              if (fact.resolution === 'found') fact.subscriptionStatus = row.status
              return fact
            }
            const row = byPayment.get(
              target.kind === 'payment' ? target.paymentId : target.sourcePaymentId,
            )
            if (!row) return fact
            fact.resolution = 'unqualified'
            if (row.consumerId !== input.consumerId) return fact
            const payment = PaymentAggregate.restore(rowToSnapshot(row))
            if (target.kind === 'payment') {
              if (
                payment.metadata.familyOrderId !== target.orderId ||
                payment.metadata.chargeId !== target.chargeId ||
                payment.subscriptionId !== target.subscriptionId ||
                payment.metadata[FAMILY_ORDER_FAMILY_ID_KEY] !== input.familyId
              )
                return fact
            } else {
              const claim = payment.courseCreditById(target.claimId)
              if (
                !claim ||
                claim.consumerId !== input.consumerId ||
                claim.orderId !== target.orderId ||
                claim.familyId !== input.familyId ||
                claim.amountInCents !== String(target.amountCents)
              )
                return fact
              fact.creditState = claim.state
              fact.creditAppliedAt = claim.state === 'APPLIED' ? claim.observedAt : null
            }
            fact.resolution = 'found'
            fact.paymentStatus = payment.status
            fact.paymentAmountCents = Number(payment.amount.amountInCents)
            fact.refundState = payment.refundOperation?.state ?? null
            fact.paidAt = payment.paidAt?.toISOString() ?? null
            fact.period =
              payment.cycleAccess?.kind === 'VERIFIED_PERIOD' ? payment.cycleAccess.period : null
            return fact
          })
          current()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      current()
      const response = FamilyPauseFundingResponseSchema.parse({
        request: input,
        facts,
        checkedAt: new Date(start).toISOString(),
        validUntil: new Date(deadline).toISOString(),
      })
      current()
      return response
    } catch {
      throw new FamilyPauseFactsUnavailableError()
    }
  }
}
