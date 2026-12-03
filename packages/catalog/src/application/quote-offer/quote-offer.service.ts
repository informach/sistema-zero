import {
  type PurchaseFulfillmentSnapshot,
  PurchaseFulfillmentSnapshotSchema,
} from '@sistemazero/core/commerce'
import { couponCampaignId } from '../../domain/coupon/campaign-coupon'
import {
  CouponExpiredError,
  CouponNotApplicableError,
  CouponNotFoundError,
} from '../../domain/coupon/coupon.errors'
import type { OfferAggregate } from '../../domain/offer/offer.aggregate'
import { OfferNotAvailableError, OfferNotFoundError } from '../../domain/offer/offer.errors'
import type { CampaignPolicyClient } from '../../domain/ports/campaign-policy.port'
import type { CouponRepository } from '../../domain/ports/coupon-repository.port'
import type { OfferRepository } from '../../domain/ports/offer-repository.port'
import type { ProductRepository } from '../../domain/ports/product-repository.port'
import type { ResolvedEntitlement } from '../../domain/services/resolve-entitlements'
import type { CatalogAudience } from '../../domain/shared/audience'
import { ValidationError } from '../../domain/shared/errors'
import { assertActiveOfferDeliverable } from '../create-offer/create-offer.service'
import { materializeOfferFulfillment } from '../mappers/offer-fulfillment'
import { toOfferAccessPolicyView } from '../mappers/offer-view'
import type { OfferQuoteView } from '../mappers/quote-view'
import type { ResolveOfferEntitlementsService } from '../resolve-offer-entitlements/resolve-offer-entitlements.service'

export interface QuoteOfferCommand {
  offerSlug: string
  couponCode?: string
}

/**
 * Cotação de uma oferta com cupom opcional. Calcula o valor AUTORITATIVO (no
 * servidor) que o funil deve cobrar — nunca confie em preço/desconto vindo do
 * cliente. Lança erro de domínio se o cupom não for aplicável.
 */
export class QuoteOfferService {
  constructor(
    private readonly offers: OfferRepository,
    private readonly coupons: CouponRepository,
    private readonly products: ProductRepository,
    private readonly resolver: ResolveOfferEntitlementsService,
    private readonly campaignPolicy?: CampaignPolicyClient,
    private readonly now: () => number = Date.now,
  ) {}

  async execute(command: QuoteOfferCommand): Promise<OfferQuoteView> {
    const { purchaseFulfillment: _private, ...quote } = await this.quote(command, false)
    return quote
  }
  async executePurchase(
    command: QuoteOfferCommand,
  ): Promise<OfferQuoteView & { purchaseFulfillment: PurchaseFulfillmentSnapshot }> {
    const result = await this.quote(command, true)
    if (!result.purchaseFulfillment)
      throw new OfferNotAvailableError('Não foi possível preparar o contrato desta oferta.')
    return { ...result, purchaseFulfillment: result.purchaseFulfillment }
  }
  private async quote(
    command: QuoteOfferCommand,
    capture: boolean,
  ): Promise<OfferQuoteView & { purchaseFulfillment?: PurchaseFulfillmentSnapshot }> {
    const offer = await this.offers.findBySlug(command.offerSlug)
    if (!offer) throw new OfferNotFoundError()
    // Disponibilidade é AUTORITATIVA aqui: a cotação é o gate de cobrança do funil,
    // então oferta pausada/draft/arquivada (ou fora da janela) não gera preço a cobrar.
    if (!offer.isAvailable()) throw new OfferNotAvailableError()
    if (offer.content?.commerceModel === 'family_v2')
      throw new OfferNotAvailableError('Esta oferta exige a cotação familiar por componentes.')
    const { audience, resolved } = await this.assertDeliverable(offer)

    const priceCents = offer.priceCents
    if (priceCents <= 0) throw new OfferNotAvailableError('Oferta sem preço cobrável')
    const base: OfferQuoteView & { purchaseFulfillment?: PurchaseFulfillmentSnapshot } = {
      offerId: offer.id,
      offerSlug: offer.slug,
      currency: offer.currency,
      pricingMode: offer.pricingMode,
      billingIntervalMonths: offer.billingIntervalMonths,
      guaranteeDays: offer.guaranteeDays,
      ...toOfferAccessPolicyView(offer),
      priceCents,
      discountCents: 0,
      finalPriceCents: priceCents,
      coupon: null,
    }
    if (capture) {
      const { items, applied, extraApplied, hostingApplied } = materializeOfferFulfillment(
        offer,
        resolved,
      )
      if (
        (offer.content?.maxProfiles && !applied) ||
        (offer.content?.extraProfiles && !extraApplied) ||
        (offer.content?.studioHosting && !hostingApplied)
      )
        throw new OfferNotAvailableError('Não foi possível preparar os benefícios desta oferta.')
      base.purchaseFulfillment = PurchaseFulfillmentSnapshotSchema.parse({
        version: 1,
        offerId: offer.id,
        offerSlug: offer.slug,
        advertisedAccessDays: offer.content?.advertisedAccessDays ?? null,
        items,
      })
    }

    const code = command.couponCode?.trim()
    if (!code) return base

    const coupon = await this.coupons.findByCode(code)
    if (!coupon) throw new CouponNotFoundError()
    if (coupon.audience !== audience)
      throw new CouponNotApplicableError('Cupom não se aplica à comunidade desta oferta')
    if (offer.content?.allowsCoupon !== true) {
      throw new CouponNotApplicableError('Cupom desabilitado para esta oferta')
    }
    coupon.assertApplicable(offer.id, priceCents)
    const campaignId = couponCampaignId(coupon.metadata)
    if (campaignId) {
      const policy = await this.campaignPolicy?.get(campaignId)
      const now = this.now()
      if (
        policy &&
        policy.couponId === coupon.id &&
        policy.offerId === offer.id &&
        policy.audience === audience &&
        policy.status !== 'draft' &&
        now >= Date.parse(policy.endsAt)
      )
        throw new CouponExpiredError()
      if (
        policy?.status !== 'active' ||
        policy.couponId !== coupon.id ||
        policy.offerId !== offer.id ||
        policy.audience !== audience ||
        !(Date.parse(policy.startsAt) <= now && now < Date.parse(policy.endsAt))
      )
        throw new CouponNotApplicableError('O cupom não está disponível no período desta campanha.')
    }

    const discountCents = coupon.computeDiscountCents(priceCents)
    const finalPriceCents = priceCents - discountCents
    // O funil cobra este valor no payments — cobrança de R$ 0,00 não existe (a
    // Efí rejeita). Um cupom que ZERA o preço é inaplicável, não um pedido grátis:
    // melhor 422 legível aqui do que o checkout quebrar na criação da cobrança.
    if (finalPriceCents <= 0) {
      throw new CouponNotApplicableError('Cupom não pode zerar o valor da compra')
    }
    if (offer.pricingMode === 'subscription' && finalPriceCents < 300)
      throw new CouponNotApplicableError(
        'A primeira cobrança da assinatura deve ser de pelo menos R$ 3,00.',
      )
    return {
      ...base,
      discountCents,
      finalPriceCents,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        percentOff: coupon.percentOff,
        amountOffCents: coupon.amountOffCents,
      },
    }
  }

  private async assertDeliverable(
    offer: OfferAggregate,
  ): Promise<{ audience: CatalogAudience; resolved: ResolvedEntitlement[] }> {
    const product = await this.products.findById(offer.productId)
    if (!product) throw new OfferNotAvailableError('Oferta sem produto principal válido')
    try {
      const resolved = await assertActiveOfferDeliverable(offer, product, this.resolver)
      return { audience: product.audience, resolved }
    } catch (error) {
      if (error instanceof ValidationError) {
        throw new OfferNotAvailableError('Oferta sem entrega disponível')
      }
      throw error
    }
  }
}
