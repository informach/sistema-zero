import { INSTITUTION_SOURCE_PREFIX } from '@sistemazero/core/family-tier'
import type { EntitlementState } from './entitlement.aggregate'

/** Ofertas da assinatura da Comunidade por audiência (snapshot `offerSlug`, igual ao catálogo). */
export const COMMUNITY_SUBSCRIPTION_OFFER_SLUGS = {
  kids: ['comunidade-dos-criadores-mensal', 'comunidade-dos-criadores-anual'],
  adult: ['comunidade-dos-criadores-adulto-mensal', 'comunidade-dos-criadores-adulto-anual'],
} as const satisfies Record<'kids' | 'adult', readonly string[]>

/** Vale a oferta comprada ou concedida, não uma chave-mestra avulsa nem o papel da conta. */
export function activeKidsCommunityOffer(entries: readonly EntitlementState[], now: Date) {
  const at = now.getTime()
  let best: EntitlementState | undefined
  for (const row of entries) {
    const snap = row.snapshot
    if (
      row.status !== 'active' ||
      row.revokedAt !== null ||
      row.sourceId.startsWith(INSTITUTION_SOURCE_PREFIX) ||
      row.accessType !== 'all_kids_courses' ||
      snap?.accessType !== row.accessType ||
      !row.offerId ||
      snap.offerId !== row.offerId ||
      snap.productId !== row.productId ||
      !COMMUNITY_SUBSCRIPTION_OFFER_SLUGS.kids.some((slug) => slug === snap.offerSlug) ||
      !(row.grantedAt.getTime() <= at) ||
      (snap.accessStartsAt !== undefined && !(Date.parse(snap.accessStartsAt) <= at)) ||
      (row.expiresAt !== null && !(at < row.expiresAt.getTime()))
    )
      continue
    // Uma renovação sobreposta não encurta a janela nem muda a escolha com a ordem do SQL.
    const end = row.expiresAt?.getTime() ?? Infinity
    const previous = best?.expiresAt?.getTime() ?? Infinity
    if (!best || end > previous || (end === previous && row.id < best.id)) best = row
  }
  return best ? { id: best.id, expiresAt: best.expiresAt } : null
}
