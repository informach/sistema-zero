import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { familyPlanGroupOf } from '@sistemazero/core/family-tier'
import { type MySubscriptionView, paidSubscriptionPeriodRunning } from './subscription-card'

export interface CommerceAccess {
  productId: string
  offerId: string | null
  subscriptionId?: string | null
  expiresAt: string | null
  kind: 'gift' | 'manual' | 'paid'
  accessType?: string
  courseRef?: string | null
}
export function giftAlreadyIncluded(
  access: CommerceAccess[],
  courseSlug: string,
  audience: 'kids' | 'adult',
) {
  const master = audience === 'kids' ? 'all_kids_courses' : 'all_courses'
  return access.some(
    (entry) =>
      entry.accessType === master ||
      (entry.kind !== 'gift' && entry.accessType === 'course' && entry.courseRef === courseSlug),
  )
}
export function hasOngoingSubscription(subscription: MySubscriptionView, now = new Date()) {
  return (
    subscription.status === 'ACTIVE' ||
    subscription.status === 'PENDING' ||
    Boolean(subscription.pendingOperation) ||
    paidSubscriptionPeriodRunning(subscription, now)
  )
}
/**
 * Pode comprar a oferta? `manage` = a conta já tem; a tela leva a Conta (ou Compras).
 *
 * GRUPO DE PLANOS (29/11/2026, Famílias e Escolas, lote 13; regra 1, "nunca dois planos"): quando a
 * oferta é de um plano da família (`familyPlanGroupOf` do core: o plano pelo código e a Comunidade
 * Kids), a conta também não compra se já tem o OUTRO plano do grupo (um produto do grupo DIFERENTE
 * do da oferta): uma assinatura em andamento (`productSku` resolvido pela oferta da assinatura) ou um
 * acesso que não é presente vindo de uma oferta do outro plano (`accessOfferSkus`: o SKU do produto
 * da oferta de cada matrícula, pelo `offerId`; a matrícula leva o produto do COMPONENTE do combo,
 * por isso o plano sai da oferta). Aí a decisão vem com `reason: 'plan-group'`. O MESMO plano segue a
 * regra de antes (revisão do lote 13: comprar o período seguinte antes de vencer continua possível).
 * Trocar de plano é do lote 15.
 */
export function commerceEligibility(
  offer: CommerceCatalogOffer,
  access: CommerceAccess[],
  subscriptions: {
    subscription: MySubscriptionView
    productId: string | null
    productSku?: string | null
  }[],
  now = new Date(),
  accessOfferSkus: ReadonlyMap<string, string> = new Map(),
) {
  const owned = access.filter((a) => a.productId === offer.product.id)
  if (owned.some((a) => a.kind !== 'gift')) return { kind: 'manage' as const }
  const existing = subscriptions.find(
    (s) => s.productId === offer.product.id && hasOngoingSubscription(s.subscription, now),
  )
  if (existing) return { kind: 'manage' as const }
  const group = familyPlanGroupOf(offer.product.sku)
  if (group) {
    const isOtherPlan = (sku: string | null | undefined) =>
      Boolean(sku) && sku !== offer.product.sku && familyPlanGroupOf(sku) === group
    const otherPlanSubscription = subscriptions.some(
      (s) => isOtherPlan(s.productSku) && hasOngoingSubscription(s.subscription, now),
    )
    const otherPlanAccess = access.some(
      (a) =>
        a.kind !== 'gift' &&
        typeof a.offerId === 'string' &&
        isOtherPlan(accessOfferSkus.get(a.offerId)),
    )
    if (otherPlanSubscription || otherPlanAccess)
      return { kind: 'manage' as const, reason: 'plan-group' as const }
  }
  return {
    kind: 'purchase' as const,
    giftEndsAt: owned.find((a) => a.kind === 'gift')?.expiresAt ?? null,
  }
}
