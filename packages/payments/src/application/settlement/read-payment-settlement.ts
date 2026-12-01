import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import {
  ProviderCreationEvidenceError,
  type ProviderCreationReader,
  ProviderFinancialReviewRequiredError,
  ProviderSettlementAmountMismatchError,
} from '../../domain/ports/provider-creation-observation'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'
import { observeSettlementCharge, settlementChargeFromObservation } from './read-settlement-charge'

/** The original source is loaded before GET and checked again afterwards. No network under SQL locks. */
export async function readPaymentSettlement(
  payments: Pick<PaymentRepository, 'findById' | 'save'>,
  provider: ProviderCreationReader,
  original: PaymentAggregate,
  options: { clock?: () => Date; expectedLocalReference?: string } = {},
) {
  return readOwnedSettlement(payments, provider, original, options, 1)
}

/** At most one extra GET, after committing a newly observed negative. Never rebase its first proof. */
async function readOwnedSettlement(
  payments: Pick<PaymentRepository, 'findById' | 'save'>,
  provider: ProviderCreationReader,
  original: PaymentAggregate,
  options: { clock?: () => Date; expectedLocalReference?: string },
  remainingRefundRead: 0 | 1,
): Promise<OwnedSettlement> {
  const clock = options.clock ?? (() => new Date(Date.now()))
  const initial = await payments.findById(original.id)
  if (!initial || !sameSource(initial, original) || initial.version !== original.version)
    throw new ConcurrencyConflictError(original.id)
  if (initial.provider !== provider.provider || !initial.providerPaymentId)
    throw new ProviderCreationEvidenceError()
  if (initial.status === 'REFUNDED') return { kind: 'REFUNDED' as const, payment: initial }
  const frame = await observeSettlementCharge(
    provider,
    {
      method: initial.method.type,
      id: initial.method.type === 'PIX' ? (initial.txid ?? '') : initial.providerPaymentId,
    },
    clock,
  )
  if (
    options.expectedLocalReference !== undefined &&
    frame.proof.localReference !== null &&
    frame.proof.localReference !== options.expectedLocalReference
  )
    throw new ProviderCreationEvidenceError()
  let current = await payments.findById(original.id)
  frame.assertFresh()
  if (!current || !sameSource(current, initial)) throw new ConcurrencyConflictError(original.id)
  if (current.status === 'REFUNDED') return { kind: 'REFUNDED' as const, payment: current }
  if (current.version !== initial.version) throw new ConcurrencyConflictError(original.id)
  if (frame.proof.reviewReason) {
    const changed = current.recordProviderFinancialReview({
      observation: frame.proof,
      observedAt: frame.observedAt,
    })
    if (changed) await payments.save(current)
    if (
      frame.proof.reviewReason === 'REFUND_OBSERVED' &&
      frame.proof.fullRefundEvidence &&
      current.status === 'PAID'
    ) {
      if (changed) {
        if (remainingRefundRead) {
          const next = await payments.findById(original.id)
          if (!next || !sameSource(next, initial) || next.version !== initial.version + 1)
            throw new ConcurrencyConflictError(original.id)
          return readOwnedSettlement(payments, provider, next, options, 0)
        }
      } else {
        frame.assertFresh()
        current.confirmProviderFullRefund({
          evidence: frame.proof.fullRefundEvidence,
          expectedVersion: initial.version,
          readStartedAt: new Date(frame.readStartedAt),
          observedAt: frame.observedAt,
          confirmedAt: clock(),
        })
        await payments.save(current, { providerReadStartedAt: new Date(frame.readStartedAt) })
        const refunded = await payments.findById(original.id)
        if (!refunded || !sameSource(refunded, initial) || refunded.status !== 'REFUNDED')
          throw new ConcurrencyConflictError(original.id)
        return { kind: 'REFUNDED', payment: refunded }
      }
    }
    throw new ProviderFinancialReviewRequiredError(frame.proof.reviewReason)
  }
  const charge = settlementChargeFromObservation(frame.proof)
  if (charge.amountInCents !== current.amount.amountInCents) {
    if (charge.status === 'PAID') {
      if (
        current.flagAmountMismatch({
          expectedInCents: current.amount.amountInCents,
          paidInCents: charge.amountInCents,
        })
      )
        await payments.save(current)
      throw new ProviderSettlementAmountMismatchError()
    }
    throw new ProviderCreationEvidenceError()
  }
  if (
    charge.status === 'PAID' &&
    current.providerFinancialReview &&
    current.resolveManualProviderFinancialReview({
      observation: frame.proof,
      expectedVersion: initial.version,
      readStartedAt: new Date(frame.readStartedAt),
      observedAt: frame.observedAt,
    })
  ) {
    await payments.save(current, { providerReadStartedAt: new Date(frame.readStartedAt) })
    current = await payments.findById(original.id)
    frame.assertFresh()
    if (!current || !sameSource(current, initial)) throw new ConcurrencyConflictError(original.id)
    if (current.status === 'REFUNDED') return { kind: 'REFUNDED' as const, payment: current }
    if (current.version !== initial.version + 1) throw new ConcurrencyConflictError(original.id)
  }
  const open = current.providerFinancialReview?.occurrences.find((item) => item.resolution === null)
  if (open) throw new ProviderFinancialReviewRequiredError(open.reason)
  frame.assertFresh()
  const observedPayment = current
  return {
    kind: 'OBSERVED' as const,
    payment: current,
    charge,
    assertFresh: frame.assertFresh,
    readStartedAt: frame.readStartedAt,
    /** The provider lease is applied inside the existing SQL UoW, including its deferred checks. */
    save: async () => {
      frame.assertFresh()
      await payments.save(observedPayment, { providerReadStartedAt: new Date(frame.readStartedAt) })
    },
  }
}

type OwnedSettlement =
  | { kind: 'REFUNDED'; payment: PaymentAggregate }
  | {
      kind: 'OBSERVED'
      payment: PaymentAggregate
      charge: ReturnType<typeof settlementChargeFromObservation>
      assertFresh(): void
      readStartedAt: number
      save(): Promise<void>
    }

function sameSource(a: PaymentAggregate, b: PaymentAggregate): boolean {
  return (
    a.id === b.id &&
    a.consumerId === b.consumerId &&
    a.provider === b.provider &&
    a.method.type === b.method.type &&
    a.providerPaymentId === b.providerPaymentId &&
    a.txid === b.txid &&
    a.subscriptionId === b.subscriptionId &&
    a.amount.amountInCents === b.amount.amountInCents &&
    a.amount.currency === b.amount.currency
  )
}
