import { ActivityLibraryCommercialSearchSchema } from '@sistemazero/core/activity-library'
import {
  FamilyLibraryOfferLookupRequestSchema,
  FamilyLibraryOfferPageQuerySchema,
} from '@sistemazero/core/commerce/family-order'
import {
  FamilyPricingStateRequestSchema,
  PrepareFamilyCatalogCommandSchema,
} from '@sistemazero/core/family-commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { FamilyPricingRepository } from '../../domain/ports/family-pricing-repository.port'
import { familyCatalogSourceView } from '../../domain/pricing/family-catalog'
import {
  RegisterFamilyPriceApprovalSchema,
  RevokeFamilyPriceApprovalSchema,
} from '../../domain/pricing/family-price-approval'
import {
  FamilyPriceDraftCommandSchema,
  PublishFamilyPriceSchema,
  WithdrawFamilyPriceSchema,
} from '../../domain/pricing/family-price-revision'
import { buildPreparedPricing } from '../../domain/pricing/prepared-schedules'
import { familyPricingSource } from '../../domain/pricing/pricing-table'
import { FamilyQuoteService } from '../quote/quote.service'
import { parseCommand } from './command'

export class FamilyPricingService {
  private readonly quotes: FamilyQuoteService
  constructor(
    private readonly repository: FamilyPricingRepository,
    private readonly clock: () => Date,
    salesEnabled: boolean,
  ) {
    this.quotes = new FamilyQuoteService(repository, clock, salesEnabled)
  }
  source() {
    return familyCatalogSourceView(() => crypto.randomUUID(), this.clock())
  }
  librarySource(libraryId: unknown) {
    return this.repository.librarySource(parseCommand(IdentityUuidSchema, libraryId), this.clock())
  }
  searchLibraries(input: unknown) {
    return this.repository.searchLibraries(
      parseCommand(ActivityLibraryCommercialSearchSchema, input),
    )
  }
  /** Tabelas preparadas (parceria, instituições, oficinas): leitura, sem publicação na F1. */
  prepared() {
    return buildPreparedPricing(familyPricingSource(), {
      version: 1,
      validFrom: this.clock().toISOString(),
    })
  }
  prepareCatalog(input: unknown) {
    return this.repository.prepareCatalog(
      parseCommand(PrepareFamilyCatalogCommandSchema, input),
      this.clock(),
    )
  }
  createDraft(input: unknown) {
    return this.repository.createDraft(
      parseCommand(FamilyPriceDraftCommandSchema, input),
      this.clock(),
    )
  }
  state(input: unknown = {}) {
    return this.repository.state(this.clock(), parseCommand(FamilyPricingStateRequestSchema, input))
  }
  registerApproval(input: unknown) {
    return this.repository.registerApproval(
      parseCommand(RegisterFamilyPriceApprovalSchema, input),
      this.clock(),
    )
  }
  revokeApproval(input: unknown) {
    return this.repository.revokeApproval(
      parseCommand(RevokeFamilyPriceApprovalSchema, input),
      this.clock(),
    )
  }
  publish(input: unknown) {
    return this.repository.publish(parseCommand(PublishFamilyPriceSchema, input), this.clock())
  }
  withdraw(input: unknown) {
    return this.repository.withdraw(parseCommand(WithdrawFamilyPriceSchema, input), this.clock())
  }
  quote(input: unknown) {
    return this.quotes.quote(input)
  }
  scope(input: unknown) {
    return this.quotes.scope(input)
  }
  claim(input: unknown) {
    return this.quotes.claim(input)
  }
  /** A vitrine das bibliotecas avulsas para o checkout interno (o funil esconde de quem assina). */
  libraryOffers(input: unknown = {}) {
    return this.repository.libraryOffers(
      parseCommand(FamilyLibraryOfferPageQuerySchema, input),
      this.clock(),
    )
  }
  libraryOffer(input: unknown) {
    return this.repository.libraryOffer(
      parseCommand(FamilyLibraryOfferLookupRequestSchema, input),
      this.clock(),
    )
  }
}
