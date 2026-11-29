import type {
  CommerceBlock,
  CommerceCatalogOffer,
  CommerceContact,
  CommerceOrigin,
  MemberPromotion,
} from '@sistemazero/core/commerce'
import type { FamilyPlanCheckoutChange } from '@sistemazero/core/family-plan'
import type { ReferralGiftOfferView } from '@sistemazero/core/referrals'
import type { SubscriptionCardConfigView } from './subscription-card'

export interface CommerceAddress {
  street: string
  number: string
  neighborhood: string
  zipcode: string
  city: string
  state: string
  complement?: string
}
export interface PendingPurchaseView {
  checkoutId: string
  origin: CommerceOrigin
  title: string
}
export interface PurchaseView {
  mode: 'purchase'
  checkoutId: string
  origin: CommerceOrigin
  offer: CommerceCatalogOffer
  contact: CommerceContact
  birth: string
  address: CommerceAddress | null
  status:
    | 'READY'
    | 'PENDING'
    | 'PAID'
    | 'PROCESSING'
    | 'FAILED'
    | 'EXPIRED'
    | 'CANCELED'
    | 'REFUNDED'
  accessGranted: boolean
  payment: {
    status: string
    pix?: { copiaECola: string; imagemQrcodeBase64?: string; expiresAt: string | null } | null
    /** O que esta cobrança cobra de fato (com o cupom), congelado no pagamento pelo funil. */
    charge?: {
      listPriceCents: number
      discountCents: number
      chargedPriceCents: number
      couponCode: string | null
    }
  } | null
  cardConfig?: SubscriptionCardConfigView
  /** Os dois planos do mesmo produto (mensal e anual), quando a oferta tem o alternador. */
  plans?: CommerceCatalogOffer[]
  /**
   * A troca na hora da tela Planos (lote 15): o funil manda o crédito do período pago e a primeira
   * cobrança. Com ele, o resumo mostra "Hoje" e "Depois", e o pagamento manda a primeira cobrança
   * como `expectedPriceCents`. Ausente (ou `null`) em qualquer outra compra.
   */
  planChange?: FamilyPlanCheckoutChange | null
  termsUrl: string
  privacyUrl: string
  termsVersion: string
  config: CommerceBlock
}
export type CommerceView =
  | PurchaseView
  | { mode: 'included'; courseTitle: string; continueUrl: string; message: string }
  | {
      mode: 'gift'
      gift: ReferralGiftOfferView
      state: string
      config: CommerceBlock
      redemption?: { status: string; expiresAt: string | null; canResume: boolean } | null
    }
  | {
      mode: 'manage'
      manageUrl: string
      message: string
      /** O texto do botão (lote 14: "Inscrever sem pagar"); sem ele, "Ver meus acessos e compras". */
      manageLabel?: string
    }
export interface PromotionCardView {
  origin?: CommerceOrigin
  offerRef: string
  promotion: MemberPromotion
  /** `reason: 'plan-group'` (lote 13): a conta já tem o OUTRO plano da família. */
  decision: { kind: string; giftEndsAt?: string | null; manageUrl?: string; reason?: string }
  /** A oferta do cartão (preço, perfis e garantia) e, na assinatura, os dois planos. */
  offer?: CommerceCatalogOffer
  plans?: CommerceCatalogOffer[]
}
