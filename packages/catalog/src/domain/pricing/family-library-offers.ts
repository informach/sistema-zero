import {
  ActivityLibraryCommercialIdentitySchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import {
  type FamilyLibraryOfferCursor,
  type FamilyLibraryOfferItem,
  type FamilyLibraryOfferList,
  FamilyLibraryOfferListSchema,
} from '@sistemazero/core/commerce/family-order'
import { familyLibraryOfferCodes } from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { FamilyLibrarySourceUnavailableError } from './family-library-source.errors'

/** Uma oferta `family_v2` ativa com a biblioteca congelada no produto, como o SQL a lê. */
export type FamilyLibraryOfferRow = Readonly<{
  offerCode: string
  priceCents: number
  productMetadata: Record<string, unknown> | null
}>

/**
 * A vitrine das bibliotecas avulsas (proposta Família: "avulsos para não assinantes"). Só entra a
 * oferta cujo código é exatamente uma das duas condições da biblioteca congelada no produto
 * (`familyLibraryOfferCodes`, a mesma fonte da tabela); identidade sem a impressão certa, código
 * de outra biblioteca ou de outra versão ficam de fora: a vitrine nunca adivinha qual biblioteca
 * uma oferta vende. Ordem pela identidade imutável da biblioteca, como o cursor SQL.
 */
export function familyLibraryOfferList(
  rows: readonly FamilyLibraryOfferRow[],
  pagination: Readonly<{ hasMore: boolean; nextCursor: FamilyLibraryOfferCursor | null }> = {
    hasMore: false,
    nextCursor: null,
  },
): FamilyLibraryOfferList {
  const byLibrary = new Map<
    string,
    { -readonly [K in keyof FamilyLibraryOfferItem]: FamilyLibraryOfferItem[K] }
  >()
  const identities = new Map<string, string>()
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
    // Never splice the two conditions from different identity revisions.
    const previous = identities.get(library.libraryId)
    if (previous !== undefined && previous !== library.fingerprint)
      throw new FamilyLibrarySourceUnavailableError()
    identities.set(library.libraryId, library.fingerprint)
    item[plan] = { priceCents: row.priceCents }
    byLibrary.set(library.libraryId, item)
  }
  const items = [...byLibrary.values()].sort((a, b) => a.libraryId.localeCompare(b.libraryId))
  return FamilyLibraryOfferListSchema.parse({ items, ...pagination })
}
