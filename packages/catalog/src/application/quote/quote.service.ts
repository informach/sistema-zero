import { FamilyQuoteScopeRequestSchema } from '@sistemazero/core/family-commerce'
import type { FamilyPricingRepository } from '../../domain/ports/family-pricing-repository.port'
import {
  ClaimFamilyQuoteSchema,
  FamilyPricingError,
  QuoteFamilyPricesSchema,
} from '../../domain/pricing/family-price-revision'
import { parseCommand } from '../family-pricing/command'

/**
 * Autoridade do `PricingQuoteSnapshot` familiar: cota a partir das revisões publicadas e da
 * cobertura informada pelo checkout interno, e reserva a cotação para um único pedido.
 */
export class FamilyQuoteService {
  constructor(
    private readonly repository: FamilyPricingRepository,
    private readonly clock: () => Date,
    private readonly salesEnabled: boolean,
  ) {}

  quote(input: unknown) {
    const parsed = parseCommand(QuoteFamilyPricesSchema, input)
    if (!this.salesEnabled)
      throw new FamilyPricingError(
        'FAMILY_COMMERCE_DISABLED',
        'Novas contratações familiares ainda não foram liberadas.',
      )
    return this.repository.quote(parsed, this.clock())
  }

  scope(input: unknown) {
    return this.repository.scope(parseCommand(FamilyQuoteScopeRequestSchema, input))
  }

  claim(input: unknown) {
    // Desligar novas vendas preserva a retomada idempotente de pedido já reservado.
    return this.repository.claim(
      parseCommand(ClaimFamilyQuoteSchema, input),
      this.clock,
      this.salesEnabled,
    )
  }
}
