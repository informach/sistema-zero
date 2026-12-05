import {
  ActivityLibraryCommercialIdentitySchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import {
  type FamilyLibraryOfferItem,
  type FamilyLibraryOfferList,
  FamilyLibraryOfferListSchema,
} from '@sistemazero/core/commerce/family-order'
import { familyLibraryOfferCodes } from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'

/** Uma oferta `family_v2` ativa com a biblioteca congelada no produto, como o SQL a lê. */
export type FamilyLibraryOfferRow = Readonly<{
  offerCode: string
  priceCents: number
  productMetadata: Record<string, unknown> | null
}>

/** O teto da vitrine (o mesmo do contrato do Core). */
export const FAMILY_LIBRARY_OFFERS_MAX = 100

/**
 * A vitrine das bibliotecas avulsas (proposta Família: "avulsos para não assinantes"). Só entra a
 * oferta cujo código é exatamente uma das duas condições da biblioteca congelada no produto
 * (`familyLibraryOfferCodes`, a mesma fonte da tabela); identidade sem a impressão certa, código
 * de outra biblioteca ou de outra versão ficam de fora: a vitrine nunca adivinha qual biblioteca
 * uma oferta vende. Ordem pelo título, depois pelo id (estável).
 */
export function familyLibraryOfferList(
  rows: readonly FamilyLibraryOfferRow[],
): FamilyLibraryOfferList {
  const byLibrary = new Map<
    string,
    { -readonly [K in keyof FamilyLibraryOfferItem]: FamilyLibraryOfferItem[K] }
  >()
  for (const row of rows) {
    const parsed = ActivityLibraryCommercialIdentitySchema.safeParse(
      row.productMetadata?.familyLibrary,
    )
    if (!parsed.success) continue
    const library = parsed.data
    if (library.fingerprint !== sha256Hex(activityLibraryCommercialIdentityText(library))) continue
    const codes = familyLibraryOfferCodes(library.libraryId)
    const plan =
      row.offerCode === codes.mensal ? 'mensal' : row.offerCode === codes.anual ? 'anual' : null
    if (!plan || !Number.isSafeInteger(row.priceCents) || row.priceCents <= 0) continue
    const item = byLibrary.get(library.libraryId) ?? {
      libraryId: library.libraryId,
      slug: library.slug,
      title: library.title,
      mensal: null,
      anual: null,
    }
    // Dois produtos com a mesma biblioteca e slugs diferentes: a vitrine não escolhe um.
    if (item.slug !== library.slug) continue
    item[plan] = { priceCents: row.priceCents }
    byLibrary.set(library.libraryId, item)
  }
  const items = [...byLibrary.values()]
    .sort(
      (a, b) => a.title.localeCompare(b.title, 'pt-BR') || a.libraryId.localeCompare(b.libraryId),
    )
    .slice(0, FAMILY_LIBRARY_OFFERS_MAX)
  return FamilyLibraryOfferListSchema.parse({ items })
}
