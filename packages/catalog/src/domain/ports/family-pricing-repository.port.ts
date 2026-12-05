import type {
  ActivityLibraryCommercialSearch,
  ActivityLibraryCommercialSearchPage,
} from '@sistemazero/core/activity-library'
import type {
  FamilyLibraryOfferList,
  FamilyLibraryOfferLookupRequest,
  FamilyLibraryOfferLookupView,
  FamilyLibraryOfferPageQuery,
} from '@sistemazero/core/commerce/family-order'
import type {
  FamilyCatalogPreparation,
  FamilyCatalogSourceView,
  FamilyPriceApproval,
  FamilyPricingQuote,
  FamilyPricingStateRequest,
  FamilyPricingStateView,
  FamilyQuoteClaim,
  FamilyQuoteLibraryScope,
  FamilyQuoteScopeRequest,
  PrepareFamilyCatalogCommand,
} from '@sistemazero/core/family-commerce'
import type {
  RegisterFamilyPriceApproval,
  RevokeFamilyPriceApproval,
} from '../pricing/family-price-approval'
import type {
  ClaimFamilyQuote,
  FamilyPriceDraftCommand,
  FamilyPriceRevision,
  PublishFamilyPrice,
  QuoteFamilyPrices,
  WithdrawFamilyPrice,
} from '../pricing/family-price-revision'

/** Escritas administrativas e chamadas do checkout são autorizadas pelo caso de uso/borda. */
export interface FamilyPricingRepository {
  searchLibraries(
    input: ActivityLibraryCommercialSearch,
  ): Promise<ActivityLibraryCommercialSearchPage>
  librarySource(libraryId: string, now: Date): Promise<FamilyCatalogSourceView>
  prepareCatalog(command: PrepareFamilyCatalogCommand, now: Date): Promise<FamilyCatalogPreparation>
  createDraft(command: FamilyPriceDraftCommand, now: Date): Promise<FamilyPriceRevision>
  state(now: Date, input?: FamilyPricingStateRequest): Promise<FamilyPricingStateView>
  registerApproval(command: RegisterFamilyPriceApproval, now: Date): Promise<FamilyPriceApproval>
  revokeApproval(command: RevokeFamilyPriceApproval, now: Date): Promise<FamilyPriceApproval>
  publish(command: PublishFamilyPrice, now: Date): Promise<FamilyPriceRevision>
  withdraw(command: WithdrawFamilyPrice, now: Date): Promise<void>
  quote(command: QuoteFamilyPrices, now: Date): Promise<FamilyPricingQuote>
  scope(command: FamilyQuoteScopeRequest): Promise<FamilyQuoteLibraryScope>
  /** Ofertas `family_v2` ativas e vigentes em `now`, com preço publicado e biblioteca no produto. */
  libraryOffers(query: FamilyLibraryOfferPageQuery, now: Date): Promise<FamilyLibraryOfferList>
  libraryOffer(
    input: FamilyLibraryOfferLookupRequest,
    now: Date,
  ): Promise<FamilyLibraryOfferLookupView>
  claim(
    command: ClaimFamilyQuote,
    clock: () => Date,
    allowNew: boolean,
  ): Promise<{ quote: FamilyPricingQuote; claim: FamilyQuoteClaim }>
}
