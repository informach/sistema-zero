import {
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  type ProfileSelectionCommand,
  ProfileSelectionCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import type { PurchaseFulfillment } from '../../domain/ports/purchase-fulfillment.port'

/** The repository owns one commercial operation, never N independently committed subcommands. */
export class FulfillPurchasedComponentsService {
  constructor(private readonly deps: { purchases: PurchaseFulfillment; clock: () => Date }) {}

  async fulfill(input: ComponentFulfillmentCommand) {
    return this.deps.purchases.fulfill(
      ComponentFulfillmentCommandSchema.parse(input),
      this.deps.clock(),
    )
  }

  async selectProfiles(input: ProfileSelectionCommand) {
    return this.deps.purchases.selectProfiles(
      ProfileSelectionCommandSchema.parse(input),
      this.deps.clock(),
    )
  }
}
