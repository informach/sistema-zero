import type { CheckoutDeps } from '../../src/server/checkout'

/**
 * Successful delivery-port double for dispatch and downstream-hook tests only.
 * Does not simulate financial authority. Tests of actual qualification must use
 * makeAcceptedPurchaseDelivery, controlled facts and authenticated peer context.
 */
export function fakeAcceptedDeliveryPort(
  deps: () => Pick<CheckoutDeps, 'repo' | 'fulfill' | 'grantMembers' | 'sendWelcome'>,
): NonNullable<CheckoutDeps['deliverAcceptedPurchase']> {
  return async (notice) => {
    const current = deps(),
      purchase = await current.repo.acceptedPurchase(notice.contractId),
      lead = purchase ? await current.repo.getLead(purchase.leadId) : null
    if (!purchase || !lead) throw new Error('Delivery double requires a recorded purchase')
    const forPurchase = {
      ...lead,
      paymentId: notice.paymentId,
      subscriptionId: purchase.subscriptionId,
      subscriptionIntervalMonths: purchase.context.offerSnapshot.billingIntervalMonths,
    }
    if (current.fulfill && !lead.buyerRegisteredAt) await current.fulfill(forPurchase)
    const registered = await current.repo.getLead(lead.id)
    if (!registered?.buyerUserId) return
    const registeredPurchase = {
      ...forPurchase,
      buyerUserId: registered.buyerUserId,
      buyerIsNew: registered.buyerIsNew,
      buyerRegisteredAt: registered.buyerRegisteredAt,
      membersGrantedAt: registered.membersGrantedAt,
    }
    await current.grantMembers?.(registeredPurchase)
    await current.sendWelcome?.(registeredPurchase)
  }
}
