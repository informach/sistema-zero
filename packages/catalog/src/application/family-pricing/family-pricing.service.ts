import { PrepareFamilyCatalogCommandSchema } from '@sistemazero/core/family-commerce'
import type { z } from 'zod'
import type { FamilyPricingRepository } from '../../domain/ports/family-pricing-repository.port'
import { familyCatalogSourceView } from '../../domain/pricing/family-catalog'
import {
  ClaimFamilyQuoteSchema,
  FamilyPriceDraftCommandSchema,
  FamilyPricingError,
  PublishFamilyPriceSchema,
  QuoteFamilyPricesSchema,
  WithdrawFamilyPriceSchema,
} from '../../domain/pricing/family-price-revision'
import { ValidationError } from '../../domain/shared/errors'

function command<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (!parsed.success)
    throw new ValidationError('Seleção comercial inválida; confira os campos e as quantidades.')
  return parsed.data
}

export class FamilyPricingService {
  constructor(
    private readonly repository: FamilyPricingRepository,
    private readonly clock: () => Date,
    private readonly salesEnabled: boolean,
  ) {}
  source() {
    return familyCatalogSourceView(() => crypto.randomUUID(), this.clock())
  }
  prepareCatalog(input: unknown) {
    const parsed = PrepareFamilyCatalogCommandSchema.safeParse(input)
    if (!parsed.success)
      throw new ValidationError('Preparação inválida; recarregue a tabela e confira a operação.')
    return this.repository.prepareCatalog(parsed.data, this.clock())
  }
  createDraft(input: unknown) {
    return this.repository.createDraft(command(FamilyPriceDraftCommandSchema, input), this.clock())
  }
  publish(input: unknown) {
    return this.repository.publish(command(PublishFamilyPriceSchema, input), this.clock())
  }
  withdraw(input: unknown) {
    return this.repository.withdraw(command(WithdrawFamilyPriceSchema, input), this.clock())
  }
  quote(input: unknown) {
    const parsed = command(QuoteFamilyPricesSchema, input)
    if (!this.salesEnabled)
      throw new FamilyPricingError(
        'FAMILY_COMMERCE_DISABLED',
        'Novas contratações familiares ainda não foram liberadas.',
      )
    return this.repository.quote(parsed, this.clock())
  }
  claim(input: unknown) {
    // Desligar novas vendas preserva a retomada idempotente de pedido já reservado.
    return this.repository.claim(
      command(ClaimFamilyQuoteSchema, input),
      this.clock,
      this.salesEnabled,
    )
  }
}
