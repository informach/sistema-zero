import type { CheckoutDeps } from './checkout'
import { PurchasePaymentRecoveryError } from './purchase-payment-recovery'
import { parsePurchasedOfferSnapshot } from './purchased-offer-snapshot'

/** O webhook é o backstop durável; polling e recibos síncronos também podem concluir o grant. */
export async function runPostPayment(leadId: string, deps: CheckoutDeps): Promise<void> {
  if (!deps.fulfill && !deps.grantMembers && !deps.sendWelcome && !deps.deliverAcceptedPurchase)
    return
  try {
    let lead = await deps.repo.getLead(leadId)
    if (!lead?.paidAt) return
    const paidPaymentId = lead.paidPaymentId ?? lead.paymentId
    if (!paidPaymentId) return
    const purchase = await deps.repo.acceptedPurchaseForPayment(paidPaymentId),
      context = await deps.repo.paymentContext(paidPaymentId),
      snapshot = parsePurchasedOfferSnapshot(context?.offerSnapshot)
    if (context?.offerSnapshot != null && !snapshot) throw new PurchasePaymentRecoveryError(502)
    if (purchase || snapshot?.version === 2) {
      if (!deps.deliverAcceptedPurchase) throw new PurchasePaymentRecoveryError(503)
      if (!purchase || purchase.leadId !== leadId || !purchase.paymentId)
        throw new PurchasePaymentRecoveryError(409)
      await deps.deliverAcceptedPurchase(
        {
          contractId: purchase.id,
          paymentId: paidPaymentId,
          subscriptionId: purchase.subscriptionId,
          paidAt: lead.paidAt.toISOString(),
        },
        { mode: 'authenticated-response' },
      )
      return
    }
    // An open checkout pointer is not evidence that the new charge was paid.
    lead = { ...lead, paymentId: paidPaymentId }
    if (deps.fulfill && !lead.buyerRegisteredAt) {
      await deps.fulfill(lead)
      const fresh = await deps.repo.getLead(leadId)
      if (fresh) lead = { ...fresh, paymentId: paidPaymentId }
    }
    if (lead.buyerUserId) {
      if (deps.grantMembers) await deps.grantMembers(lead)
      if (deps.sendWelcome) await deps.sendWelcome(lead)
    }
  } catch (error) {
    deps.log?.('checkout.post_payment_retry_needed', {
      leadId,
      error: error instanceof Error ? error.name : 'unknown',
    })
  }
}
