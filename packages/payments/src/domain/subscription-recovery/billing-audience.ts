import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'

/** Only a server-resolved checkout can label an automatic recovery audience. */
export function verifiedBillingAudience(
  metadata: Record<string, unknown>,
): 'kids' | 'adult' | null {
  if (isFamilyOrderSubscription(metadata)) return 'adult'
  if (
    metadata.billingAudienceSource === 'member-commerce-v1' &&
    typeof metadata.accountUserId === 'string' &&
    /^[0-9a-f-]{36}$/i.test(metadata.accountUserId) &&
    typeof metadata.offerId === 'string' &&
    metadata.offerId.length > 0 &&
    (metadata.billingAudience === 'kids' || metadata.billingAudience === 'adult')
  )
    return metadata.billingAudience
  return metadata.billingAudienceSource === 'funnel-registry-v1' &&
    typeof metadata.billingFunnelKey === 'string' &&
    metadata.billingFunnelKey.length > 0 &&
    (metadata.billingAudience === 'kids' || metadata.billingAudience === 'adult')
    ? metadata.billingAudience
    : null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Assinatura que leva a base do pedido familiar (proposta Família): o funil grava a origem e o
 * pedido. Quem paga e recebe os avisos é o adulto responsável.
 */
export function isFamilyOrderSubscription(metadata: Record<string, unknown>): boolean {
  return (
    metadata.billingAudienceSource === FAMILY_ORDER_BILLING_SOURCE &&
    typeof metadata.familyOrderId === 'string' &&
    UUID.test(metadata.familyOrderId)
  )
}
