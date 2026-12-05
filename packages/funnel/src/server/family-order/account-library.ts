import { randomUUID } from 'node:crypto'
import {
  type FamilyAccountLibraryOffersView,
  FamilyAccountLibraryOffersViewSchema,
  FamilyAccountLibraryQuoteRequestSchema,
  type FamilyAccountLibraryQuoteView,
  FamilyAccountLibraryQuoteViewSchema,
} from '@sistemazero/core/commerce/family-order'
import { familyLibraryOfferCodes } from '@sistemazero/core/family-commerce'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import {
  FAMILY_PACKAGE_UNAVAILABLE,
  type FamilyAuthority,
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  type FamilyPackageCatalog,
  OrderDependencyUnavailableError,
} from './ports'

/** A frase do Catalog e da Conta quando a assinatura já cobre o catálogo inteiro. */
export const FAMILY_LIBRARY_INCLUDED = 'Incluído na sua assinatura.'
export const FAMILY_LIBRARY_NOT_OFFERED = 'Esta biblioteca não está à venda nesta condição.'

/**
 * A biblioteca avulsa pela CONTA do Família (proposta Família: "avulsos para não assinantes").
 * Ver: a vitrine do Catalog, ou nada quando a assinatura vigente já inclui o catálogo digital
 * ("Incluído na sua assinatura"). Cotar: a biblioteca precisa estar na vitrine com o mesmo id e
 * slug e com aquela condição; a oferta sai de `familyLibraryOfferCodes` (nunca do corpo) e a
 * cobertura do Members leva a biblioteca (o Catalog recusa o que a família já tem). O pedido e o
 * acompanhamento são os da assinatura pela conta (`subscribe-order`/`subscribe-status`), sem crédito
 * do curso. A família vem do Auth (`buyerFamily` + `assertCurrent`), nunca do corpo.
 */
export function createAccountLibrary(
  deps: Readonly<{
    family: Pick<FamilyAuthority, 'buyerFamily' | 'coverage'>
    catalog: FamilyPackageCatalog
    /** `FAMILY_COMMERCE_ENABLED`: fechado até os cenários de aceite, como a assinatura. */
    enabled: boolean
    newId?: () => string
  }>,
) {
  const newId = deps.newId ?? randomUUID

  async function scope(accountId: string, account: CurrentFamilyAccountAuthority) {
    const authority = await deps.family.buyerFamily(accountId)
    account.restrictBy(authority)
    account.assertCurrent()
    authority.assertCurrent()
    return authority.familyId
  }

  return {
    async offersForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountLibraryOffersView> {
      account.assertAccount(accountId)
      account.assertFor('library-offers', raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const familyId = await scope(accountId, account)
      const coverage = await deps.family.coverage({ accountId, familyId, libraries: [] })
      account.assertCurrent()
      if (coverage.activeFamilyPlan?.includesDigitalCatalog) {
        return FamilyAccountLibraryOffersViewSchema.parse({
          includedInSubscription: true,
          items: [],
        })
      }
      const list = await deps.catalog.libraryOffers()
      account.assertCurrent()
      return FamilyAccountLibraryOffersViewSchema.parse({
        includedInSubscription: false,
        items: list.items,
      })
    },

    async quoteForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountLibraryQuoteView> {
      account.assertAccount(accountId)
      account.assertFor('library-quote', raw)
      const { libraryId, slug, plano } = FamilyAccountLibraryQuoteRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const familyId = await scope(accountId, account)
      const [list, offerId] = await Promise.all([
        deps.catalog.libraryOffers(),
        deps.catalog.offerId(familyLibraryOfferCodes(libraryId)[plano]),
      ])
      account.assertCurrent()
      const item = list.items.find((entry) => entry.libraryId === libraryId)
      if (!item || item.slug !== slug || !item[plano])
        throw new FamilyOrderValidationError(FAMILY_LIBRARY_NOT_OFFERED)
      const coverage = await deps.family.coverage({ accountId, familyId, libraries: [slug] })
      account.assertCurrent()
      if (coverage.activeFamilyPlan?.includesDigitalCatalog)
        throw new FamilyOrderValidationError(FAMILY_LIBRARY_INCLUDED)
      const quoteId = newId()
      const checkoutContextId = newId()
      const quote = await deps.catalog.quote({
        quoteId,
        checkoutContextId,
        items: [{ offerId, quantity: 1 }],
        coverage,
      })
      account.assertCurrent()
      const [component] = quote.components
      const line = quote.snapshot.lines.find(
        (entry) => entry.componentId === component?.componentId,
      )
      if (
        quote.components.length !== 1 ||
        !component ||
        !line ||
        component.offerId !== offerId ||
        component.quantity !== 1 ||
        component.benefits.library !== slug ||
        (component.libraryBinding && component.libraryBinding.libraryId !== libraryId)
      )
        throw new OrderDependencyUnavailableError('catalog', 'Cotação fora do pedido.')
      const paymentMethods = [...component.paymentMethods]
      const view = FamilyAccountLibraryQuoteViewSchema.parse({
        libraryId,
        plano,
        quoteId,
        checkoutContextId,
        expiresAt: quote.snapshot.expiresAt,
        component: {
          componentId: component.componentId,
          description: component.description,
          grossCents: line.grossCents,
          discountCents: line.discountCents,
          netCents: line.netCents,
          recurring: component.pricingMode === 'subscription',
          terms: component.terms,
          guaranteeDays: component.guaranteeDays,
          paymentMethods,
        },
        totalCents: quote.snapshot.saleTotalCents,
        paymentMethods,
      })
      account.assertCurrent()
      return view
    },
  }
}

export type AccountLibrary = ReturnType<typeof createAccountLibrary>
