import {
  type FinancialSourceObservation,
  FinancialSourceReferenceSchema,
  verifyFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { GatewayClient } from '../lib/gateway-client'
import type { AcceptedPurchasesPort } from './accepted-purchase'
import { purchasedOfferFingerprint } from './purchased-offer-snapshot'

export class AcceptedPurchaseFinancialRefreshError extends Error {
  constructor(readonly status: 400 | 403 | 409 | 502 | 503) {
    super('Não foi possível conferir a autorização financeira desta compra.')
  }
}

const requestSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  contractId: IdentityUuidSchema,
  reference: FinancialSourceReferenceSchema,
})

/**
 * Invoked only behind the authenticated owning-service boundary, outside SQL locks.
 * It refreshes an already bound purchase; it never registers a buyer or grants access.
 */
export function makeAcceptedPurchaseFinancialRefresh(deps: {
  repo: Pick<AcceptedPurchasesPort, 'acceptedPurchase'>
  gateway: Pick<GatewayClient, 'observeFinancialSource'>
  /** Trusted financial owner from service configuration/verified gateway context, never the body. */
  expectedConsumerId: string
  clock?: () => Date
}) {
  return async (input: unknown) => {
    const request = requestSchema.safeParse(input)
    if (!request.success) throw new AcceptedPurchaseFinancialRefreshError(400)
    if (!deps.expectedConsumerId) throw new AcceptedPurchaseFinancialRefreshError(503)
    const { accountId, contractId, reference } = request.data
    if (reference.consumerId !== deps.expectedConsumerId)
      throw new AcceptedPurchaseFinancialRefreshError(403)
    const stored = await deps.repo.acceptedPurchase(contractId)
    if (!stored?.buyer || stored.buyer.accountId !== accountId)
      throw new AcceptedPurchaseFinancialRefreshError(403)
    const subscription = stored.kind === 'subscription'
    if (
      stored.id !== contractId ||
      (subscription
        ? reference.source.kind !== 'subscription' || reference.source.id !== stored.subscriptionId
        : reference.source.kind !== 'payment' || reference.source.id !== stored.paymentId)
    )
      throw new AcceptedPurchaseFinancialRefreshError(409)
    const originalHash = await purchasedOfferFingerprint(stored.context.offerSnapshot)
    const response = await deps.gateway.observeFinancialSource(reference)
    if (response.status !== 200) throw new AcceptedPurchaseFinancialRefreshError(503)
    let observation: FinancialSourceObservation
    try {
      observation = await verifyFinancialSourceObservation(response.body, {
        requested: reference,
        expectedConsumerId: deps.expectedConsumerId,
        clock: deps.clock ?? (() => new Date()),
      })
    } catch {
      throw new AcceptedPurchaseFinancialRefreshError(502)
    }
    const facts = observation.snapshot.facts
    if (
      facts.purchaseContract?.id !== stored.id ||
      facts.purchaseContract.hash !== originalHash ||
      facts.billingIntervalMonths !== stored.context.offerSnapshot.billingIntervalMonths
    )
      throw new AcceptedPurchaseFinancialRefreshError(409)
    // REFUNDED/PENDING are returned as facts too. Only Members' transaction decides authority.
    return observation
  }
}
