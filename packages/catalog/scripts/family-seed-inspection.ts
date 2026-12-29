import type { OfferAggregate } from '../src/domain/offer/offer.aggregate'
import type { ProductRepository } from '../src/domain/ports/product-repository.port'
import { familyCatalogSourceView } from '../src/domain/pricing/family-catalog'

export type FamilyPriceHead = Readonly<{
  revision: number
  state: 'draft' | 'published' | 'withdrawn'
}>

export interface FamilySeedPorts {
  products: Pick<ProductRepository, 'findBySku'>
  findOfferByCode(code: string): Promise<OfferAggregate | null>
  /** Head comercial da oferta; ausente quando o executor não lê as revisões. */
  familyPriceHead?(offerId: string): Promise<FamilyPriceHead | null>
}

export interface FamilySeedEntry {
  code: string
  productSku: string
  state: 'missing' | 'prepared' | 'blocked'
  reason?: 'identity-conflict'
  productStatus: string | null
  offerStatus: string | null
  sourcePriceCents: number
  offerPriceCents: number | null
  priceMatchesSource: boolean | null
  head: FamilyPriceHead | null | 'not_inspected'
}

/**
 * Inspeção somente leitura das ofertas familiares (`family_v2`) contra a fonte empacotada.
 * O seed nunca cria nem altera esses cadastros: a preparação administrativa gera recibo
 * auditável e a publicação exige revisão e aceites. `apply` não é migração comercial.
 */
export async function inspectFamilyCatalog(ports: FamilySeedPorts) {
  const source = familyCatalogSourceView(() => crypto.randomUUID(), new Date())
  const entries: FamilySeedEntry[] = []
  for (const offer of source.offers) {
    const productSku = `family-v2-${offer.productKey}`
    const product = await ports.products.findBySku(productSku)
    const found = await ports.findOfferByCode(offer.code)
    const productSnapshot = product?.toSnapshot() ?? null
    const offerSnapshot = found?.toSnapshot() ?? null
    const foreignProduct =
      productSnapshot !== null &&
      (productSnapshot.metadata?.commerceModel !== 'family_v2' ||
        productSnapshot.metadata?.familyCatalogKey !== offer.productKey)
    const foreignOffer =
      offerSnapshot !== null &&
      (offerSnapshot.content?.commerceModel !== 'family_v2' ||
        offerSnapshot.metadata?.familyCatalogKey !== offer.productKey ||
        productSnapshot === null ||
        offerSnapshot.productId !== productSnapshot.id)
    const base = {
      code: offer.code,
      productSku,
      sourcePriceCents: offer.priceCents,
      productStatus: productSnapshot?.status ?? null,
      offerStatus: offerSnapshot?.status ?? null,
    }
    if (foreignProduct || foreignOffer) {
      entries.push({
        ...base,
        state: 'blocked',
        reason: 'identity-conflict',
        offerPriceCents: offerSnapshot?.priceCents ?? null,
        priceMatchesSource: null,
        head: null,
      })
      continue
    }
    if (!offerSnapshot) {
      entries.push({
        ...base,
        state: 'missing',
        offerPriceCents: null,
        priceMatchesSource: null,
        head: null,
      })
      continue
    }
    entries.push({
      ...base,
      state: 'prepared',
      offerPriceCents: offerSnapshot.priceCents,
      priceMatchesSource: offerSnapshot.priceCents === offer.priceCents,
      head: ports.familyPriceHead ? await ports.familyPriceHead(offerSnapshot.id) : 'not_inspected',
    })
  }
  return {
    sourceSha256: source.sourceSha256,
    sourceVersion: source.sourceVersion,
    approvalState: source.approvalState,
    apply: 'not_supported' as const,
    preparation: '/admin/catalogo/familias',
    entries,
  }
}
