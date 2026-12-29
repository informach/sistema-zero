import { isDeepStrictEqual } from 'node:util'
import type { Logger } from '@sistemazero/core/logging'
import type { OfferRepository } from '../../domain/ports/offer-repository.port'
import type { ProductRepository } from '../../domain/ports/product-repository.port'
import type { FulfillmentSpec } from '../../domain/product/fulfillment'
import { ProductNotFoundError } from '../../domain/product/product.errors'
import type { ProductKind } from '../../domain/product/product.kind'
import type { ProductStatus } from '../../domain/product/product.status'
import { ValidationError } from '../../domain/shared/errors'
import {
  assertComponentsExist,
  assertNoComponentCycle,
  type ComponentInput,
  normalizeComponents,
} from '../create-product/create-product.service'
import { type ProductView, toProductView } from '../mappers/product-view'

export interface UpdateProductCommand {
  id: string
  name?: string
  kind?: ProductKind
  description?: string | null
  sellable?: boolean
  fulfillment?: FulfillmentSpec | null
  metadata?: Record<string, unknown> | null
  status?: ProductStatus
  /** Se presente, SUBSTITUI a lista de componentes do combo. */
  components?: ComponentInput[]
  /** Oferta principal da página de venda (precisa ser deste produto); null limpa. */
  primaryOfferId?: string | null
}

/** Caso de uso: atualizar um produto (admin). Concorrência otimista no repositório. */
export class UpdateProductService {
  constructor(
    private readonly products: ProductRepository,
    private readonly logger: Logger,
    /** Confere a oferta principal (sem ele, o campo é recusado). */
    private readonly offers?: Pick<OfferRepository, 'findById'>,
  ) {}

  async execute(command: UpdateProductCommand): Promise<ProductView> {
    const product = await this.products.findById(command.id)
    if (!product) throw new ProductNotFoundError()
    if (
      product.metadata?.commerceModel === 'family_v2' &&
      command.metadata !== undefined &&
      (command.metadata?.commerceModel !== 'family_v2' ||
        command.metadata.familyCatalogKey !== product.metadata.familyCatalogKey ||
        !isDeepStrictEqual(command.metadata.familyLibrary, product.metadata.familyLibrary))
    )
      throw new ValidationError(
        'A identidade comercial do produto familiar não pode ser redirecionada.',
      )

    const touchesDetails =
      command.name !== undefined ||
      command.kind !== undefined ||
      command.description !== undefined ||
      command.sellable !== undefined ||
      command.fulfillment !== undefined ||
      command.metadata !== undefined
    if (touchesDetails) {
      product.updateDetails({
        name: command.name,
        kind: command.kind,
        description: command.description,
        sellable: command.sellable,
        fulfillment: command.fulfillment,
        metadata: command.metadata,
      })
    }

    if (command.components !== undefined) {
      const components = normalizeComponents(command.components)
      // Não permitir auto-referência já é validado no agregado; valida existência
      // e ciclo INDIRETO (A→B→…→A — resolveria para zero entregáveis na venda).
      await assertComponentsExist(this.products, components, product.audience)
      await assertNoComponentCycle(this.products, command.id, components)
      product.setComponents(components)
    }

    if (command.status !== undefined) product.setStatus(command.status)

    // Só confere a oferta principal quando ela MUDA: o formulário do Admin manda o payload
    // inteiro, e uma oferta principal arquivada depois não pode travar a edição do resto.
    if (command.primaryOfferId !== undefined && command.primaryOfferId !== product.primaryOfferId) {
      if (command.primaryOfferId !== null) {
        const offer = this.offers ? await this.offers.findById(command.primaryOfferId) : null
        if (!offer || offer.productId !== product.id)
          throw new ValidationError('A oferta principal precisa ser uma oferta deste produto.')
        if (offer.status === 'archived')
          throw new ValidationError('A oferta principal não pode estar arquivada.')
      }
      product.setPrimaryOffer(command.primaryOfferId)
    }

    // Coerência kind↔fulfillment↔components↔status sobre o estado CONSOLIDADO
    // (validar dentro de cada setter falharia em estados intermediários legítimos).
    product.assertCoherent()

    await this.products.update(product)
    for (const event of product.pullEvents()) this.logger.info(event.eventName, event.toPayload())
    return toProductView(product)
  }
}
