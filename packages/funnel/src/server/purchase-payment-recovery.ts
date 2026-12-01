import {
  PurchaseContractReferenceSchema,
  verifyCurrentFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { FunnelRepo } from '../db/repo'
import type { GatewayClient } from '../lib/gateway-client'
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
  readCurrentFinancialSource?: GatewayClient['readCurrentFinancialSource']
  clock?: () => Date
  consumerId: unknown
  reference: unknown
  paymentId: unknown
  subscriptionId: unknown
  paidAt: unknown
}) {
  if (input.reference === undefined) return null // Historical notices have no reference.
  const expectedConsumerId = input.expectedConsumerId,
    readCurrentFinancialSource = input.readCurrentFinancialSource,
    clock = input.clock ?? (() => new Date())
  if (!expectedConsumerId) throw new PurchasePaymentRecoveryError(503)
  if (input.consumerId !== expectedConsumerId) throw new PurchasePaymentRecoveryError(403)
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
  if (stored.subscriptionId !== null && stored.subscriptionId !== subscriptionId)
    throw new PurchasePaymentRecoveryError(409)
  if (subscriptionId === null && stored.paymentId !== null && stored.paymentId !== payment.data)
    throw new PurchasePaymentRecoveryError(409)
  let initialPaymentId = stored.paymentId
  if (initialPaymentId === null) {
    if (!readCurrentFinancialSource) throw new PurchasePaymentRecoveryError(503)
    try {
      const source = subscriptionId
          ? { kind: 'subscription' as const, id: subscriptionId }
          : { kind: 'payment' as const, id: payment.data },
        response = await readCurrentFinancialSource({ source })
      if (response.status !== 200 || !response.financialConsumerId)
        throw new PurchasePaymentRecoveryError(503)
      if (response.financialConsumerId !== expectedConsumerId)
        throw new PurchasePaymentRecoveryError(403)
      const observation = await verifyCurrentFinancialSourceObservation(response.body, {
          source,
          expectedConsumerId,
          clock,
        }),
        facts = observation.snapshot.facts
      if (
        facts.purchaseContract?.id !== stored.id ||
        facts.purchaseContract.hash !== reference.data.hash ||
        facts.billingIntervalMonths !== stored.context.offerSnapshot.billingIntervalMonths
      )
        throw new PurchasePaymentRecoveryError(409)
      if (subscriptionId !== null) {
        if (facts.initialPaymentId === undefined) throw new PurchasePaymentRecoveryError(503)
        initialPaymentId = facts.initialPaymentId
      } else initialPaymentId = payment.data
    } catch (error) {
      if (error instanceof PurchasePaymentRecoveryError) throw error
      throw new PurchasePaymentRecoveryError(502)
    }
  }
  if (initialPaymentId === null) throw new PurchasePaymentRecoveryError(503)
  try {
    await input.repo.recordAcceptedPurchaseSource({
      id: stored.id,
      leadId: stored.leadId,
      paymentId: initialPaymentId,
      ...(subscriptionId ? { subscriptionId } : {}),
    })
    if (subscriptionId && initialPaymentId !== payment.data) {
      await input.repo.recordAcceptedCyclePayment({
        id: stored.id,
        leadId: stored.leadId,
        subscriptionId,
        paymentId: payment.data,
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
    isInitialPayment: initialPaymentId === payment.data,
  }
}
