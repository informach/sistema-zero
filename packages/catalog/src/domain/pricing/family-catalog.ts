import {
  type FamilyCatalogSourceView,
  FamilyCatalogSourceViewSchema,
} from '@sistemazero/core/family-commerce'
import { buildFamilyPriceDrafts, type FamilyDraftOffer, familyPricingSource } from './pricing-table'

function productFor(draft: FamilyDraftOffer) {
  const benefits = draft.benefits
  if (benefits.familyProfileCapacity > 0)
    return { key: 'familia-completa', name: 'Comunidade dos Criadores — Família completa' }
  if (benefits.additionalProfileCapacity > 0)
    return { key: 'perfil-extra', name: 'Perfil adicional da família' }
  if (benefits.library === 'school')
    return { key: 'biblioteca-escolar', name: 'Biblioteca de atividades escolares' }
  if (benefits.library === 'autonomy_coexistence')
    return {
      key: 'biblioteca-autonomia-convivencia',
      name: 'Biblioteca de autonomia e convivência',
    }
  if (benefits.game) return { key: 'arquipelago-vagalume', name: 'Arquipélago Vagalume' }
  if (benefits.freeTools) return { key: 'ferramentas-livres', name: 'Ferramentas de criação livre' }
  throw new Error('Fonte familiar sem produto reconhecido.')
}

/** Projeção administrativa da fonte empacotada. Não publica preço nem entrega direito. */
export function familyCatalogSourceView(newId: () => string, now: Date): FamilyCatalogSourceView {
  const source = familyPricingSource()
  const drafts = buildFamilyPriceDrafts({
    scheduleIdForCode: () => newId(),
    version: 1,
    validFrom: now.toISOString(),
  })
  return FamilyCatalogSourceViewSchema.parse({
    sourceSha256: source.sourceSha256,
    sourceVersion: source.prices.version,
    approvalState: 'hypothesis',
    offers: drafts.map((draft) => {
      const product = productFor(draft)
      const months = draft.accessPolicy.mode === 'fixed' ? draft.accessPolicy.months : 1
      const priceCents = draft.schedule.bands[0]?.unitPriceCents
      if (priceCents === undefined) throw new Error('Fonte sem preço unitário.')
      return {
        code: draft.code,
        name: `${product.name} — ${months === 1 ? 'mensal' : `${months} meses`}`,
        productKey: product.key,
        productName: product.name,
        priceCents,
        unit: draft.schedule.unit,
        months,
        pricingMode: draft.pricingMode,
        benefits: draft.benefits,
      }
    }),
  })
}
