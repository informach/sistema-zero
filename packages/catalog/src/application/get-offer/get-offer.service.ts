import type { Logger } from '@sistemazero/core/logging'
import { allowsCourseSale } from '../../domain/offer/family-sale'
import type { OfferAggregate } from '../../domain/offer/offer.aggregate'
import { OfferNotAvailableError } from '../../domain/offer/offer.errors'
import type { OfferRepository } from '../../domain/ports/offer-repository.port'
import type { ProductRepository } from '../../domain/ports/product-repository.port'
import { ProductNotFoundError } from '../../domain/product/product.errors'
import {
  type EntitlementView,
  toEntitlementItemView,
  toEntitlementView,
} from '../mappers/entitlement-view'
import {
  type OfferAccessPolicyView,
  type OfferView,
  toOfferAccessPolicyView,
  toOfferView,
} from '../mappers/offer-view'
import { toProductSummary } from '../mappers/product-view'
import type { ResolveOfferEntitlementsService } from '../resolve-offer-entitlements/resolve-offer-entitlements.service'

export interface OfferEntitlementsResult extends OfferAccessPolicyView {
  offerId: string
  offerSlug: string
  /**
   * Prazo DIVULGADO em dias (25/11/2026, `content.advertisedAccessDays`), ou null. O members o
   * congela no snapshot da matrícula e avisa os dias extras no fim do prazo divulgado.
   */
  advertisedAccessDays: number | null
  items: EntitlementView[]
}

/**
 * Leitura de oferta (consumo do funil): monta a `OfferView` (preço + condições +
 * itens inclusos resolvidos) e a definição de acesso completa (entitlements).
 */
export class GetOfferService {
  constructor(
    private readonly offers: OfferRepository,
    private readonly products: ProductRepository,
    private readonly resolver: ResolveOfferEntitlementsService,
    private readonly logger: Logger,
  ) {}

  async getBySlug(slug: string): Promise<OfferView | null> {
    const offer = await this.offers.findBySlug(slug)
    return offer ? this.toView(offer) : null
  }

  async getById(id: string): Promise<OfferView | null> {
    const offer = await this.offers.findById(id)
    return offer ? this.toView(offer) : null
  }

  /**
   * Leitura pública por slug com fallback por id (UUID) — o serviço fiscal só
   * conhece o `metadata.offerId` do pagamento. Mesmo dado já público por slug
   * (zero vazamento novo); a regra de draft-404 é aplicada na rota, igual ao slug.
   */
  async getBySlugOrId(slugOrId: string): Promise<OfferView | null> {
    const offer = await this.offers.findBySlug(slugOrId)
    if (offer) return this.toView(offer)
    return isUuid(slugOrId) ? this.getById(slugOrId) : null
  }

  /** Definição de acesso resolvida (com `fulfillment`) — funil + futura área de membros. */
  async getEntitlements(idOrSlug: string): Promise<OfferEntitlementsResult | null> {
    // A rota passa o slug; só tenta por id se parecer um UUID (evita cast inválido no Postgres).
    const offer =
      (await this.offers.findBySlug(idOrSlug)) ??
      (isUuid(idOrSlug) ? await this.offers.findById(idOrSlug) : null)
    if (!offer) return null
    if (offer.content?.commerceModel === 'family_v2')
      throw new OfferNotAvailableError('Esta oferta exige a entrega familiar por componentes.')
    const resolved = await this.resolver.execute(offer)
    // `maxProfiles` (teto de perfis kids) vem da OFERTA, não do produto. Injeta no
    // fulfillment do entitlement PRIMÁRIO (e descarta qualquer valor legado vindo do
    // produto) → é o que o members congela no snapshot e o auth usa ao criar perfil.
    const offerMaxProfiles = offer.content?.maxProfiles
    // Lote 13 (Famílias e Escolas): o perfil extra SOMA crianças ao teto; mesmo caminho do teto.
    const offerExtraProfiles = offer.content?.extraProfiles
    let applied = false
    let extraApplied = false
    const items = resolved.map(toEntitlementView).map((it) => {
      if (!it.fulfillment) return it
      const { maxProfiles: _legacy, extraProfiles: _legacyExtra, ...fulfillment } = it.fulfillment
      if (it.isPrimary && (offerMaxProfiles || offerExtraProfiles)) {
        if (offerMaxProfiles) applied = true
        if (offerExtraProfiles) extraApplied = true
        return {
          ...it,
          fulfillment: {
            ...fulfillment,
            ...(offerMaxProfiles ? { maxProfiles: offerMaxProfiles } : {}),
            ...(offerExtraProfiles ? { extraProfiles: offerExtraProfiles } : {}),
          },
        }
      }
      return { ...it, fulfillment }
    })
    // A oferta define um teto de perfis mas ele não pôde ser injetado: o item
    // primário não tem fulfillment, ou o grafo não resolveu um primário (oferta
    // quebrada/draft). Sem isto o comprador cairia no default do members em silêncio.
    if (offerMaxProfiles && !applied) {
      this.logger.warn('catalog.max_profiles_unapplied', {
        offerId: offer.id,
        offerSlug: offer.slug,
        maxProfiles: offerMaxProfiles,
      })
    }
    if (offerExtraProfiles && !extraApplied) {
      this.logger.warn('catalog.extra_profiles_unapplied', {
        offerId: offer.id,
        offerSlug: offer.slug,
        extraProfiles: offerExtraProfiles,
      })
    }
    return {
      offerId: offer.id,
      offerSlug: offer.slug,
      ...toOfferAccessPolicyView(offer),
      advertisedAccessDays: offer.content?.advertisedAccessDays ?? null,
      items,
    }
  }

  private async toView(offer: OfferAggregate): Promise<OfferView> {
    const product = await this.products.findById(offer.productId)
    if (!product) throw new ProductNotFoundError('Produto principal da oferta não encontrado')
    const resolved = await this.resolver.execute(offer)
    const view = toOfferView(offer, toProductSummary(product), resolved.map(toEntitlementItemView))
    return allowsCourseSale(product, offer, resolved) ? view : { ...view, isAvailable: false }
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: string): boolean {
  return UUID_RE.test(value)
}
