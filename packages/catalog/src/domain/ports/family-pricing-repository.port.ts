import type {
  FamilyCatalogPreparation,
  FamilyPricingQuote,
  FamilyQuoteClaim,
  PrepareFamilyCatalogCommand,
} from '@sistemazero/core/family-commerce'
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
  prepareCatalog(command: PrepareFamilyCatalogCommand, now: Date): Promise<FamilyCatalogPreparation>
  createDraft(command: FamilyPriceDraftCommand, now: Date): Promise<FamilyPriceRevision>
  publish(command: PublishFamilyPrice, now: Date): Promise<FamilyPriceRevision>
  withdraw(command: WithdrawFamilyPrice, now: Date): Promise<void>
  quote(command: QuoteFamilyPrices, now: Date): Promise<FamilyPricingQuote>
  claim(
    command: ClaimFamilyQuote,
    clock: () => Date,
    allowNew: boolean,
  ): Promise<{ quote: FamilyPricingQuote; claim: FamilyQuoteClaim }>
}
