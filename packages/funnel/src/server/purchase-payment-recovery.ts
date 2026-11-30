import { PurchaseContractReferenceSchema } from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { FunnelRepo } from '../db/repo'
import { AcceptedPurchaseConflictError } from './accepted-purchase'
import { purchasedOfferFingerprint } from './purchased-offer-snapshot'

export class PurchasePaymentRecoveryError extends Error {
  constructor(readonly status: 400 | 403 | 409 | 502 | 503) {
    super('Não foi possível conferir o contrato deste pagamento.')
  }
}

/** Caller authenticates the financial webhook before invoking this correlation step. */
export async function recoverAcceptedPayment(input: {
  repo: Pick<
    FunnelRepo,
    'acceptedPurchase' | 'recordAcceptedPurchaseSource' | 'recordAcceptedCyclePayment'
  >
  expectedConsumerId?: string
  consumerId: unknown
  reference: unknown
  paymentId: unknown
  subscriptionId: unknown
  paidAt: unknown
}) {
  if (input.reference === undefined) return null // Historical notices have no reference.
  if (!input.expectedConsumerId) throw new PurchasePaymentRecoveryError(503)
  if (input.consumerId !== input.expectedConsumerId) throw new PurchasePaymentRecoveryError(403)
  const reference = PurchaseContractReferenceSchema.safeParse(input.reference),
    payment = IdentityUuidSchema.safeParse(input.paymentId),
    paidAt = z.iso.datetime({ offset: true }).safeParse(input.paidAt),
    subscription =
      input.subscriptionId == null ? null : IdentityUuidSchema.safeParse(input.subscriptionId)
  if (
    !reference.success ||
    !payment.success ||
    !paidAt.success ||
    (subscription && !subscription.success)
  )
    throw new PurchasePaymentRecoveryError(400)
  const stored = await input.repo.acceptedPurchase(reference.data.id)
  if (!stored) throw new PurchasePaymentRecoveryError(502)
  if ((await purchasedOfferFingerprint(stored.context.offerSnapshot)) !== reference.data.hash)
    throw new PurchasePaymentRecoveryError(409)
  const subscriptionId = subscription?.success ? subscription.data : null
  if ((stored.kind === 'subscription') !== (subscriptionId !== null))
    throw new PurchasePaymentRecoveryError(409)
  try {
    if (
      subscriptionId &&
      stored.subscriptionId === subscriptionId &&
      stored.paymentId !== null &&
      stored.paymentId !== payment.data
    ) {
      await input.repo.recordAcceptedCyclePayment({
        id: stored.id,
        leadId: stored.leadId,
        subscriptionId,
        paymentId: payment.data,
      })
    } else {
      await input.repo.recordAcceptedPurchaseSource({
        id: stored.id,
        leadId: stored.leadId,
        paymentId: payment.data,
        ...(subscriptionId ? { subscriptionId } : {}),
      })
    }
  } catch (error) {
    if (error instanceof AcceptedPurchaseConflictError) throw new PurchasePaymentRecoveryError(409)
    throw error
  }
  return {
    paymentId: payment.data,
    subscriptionId,
    contractId: stored.id,
    paidAt: new Date(paidAt.data).toISOString(),
    isInitialPayment: stored.paymentId === null || stored.paymentId === payment.data,
  }
}
