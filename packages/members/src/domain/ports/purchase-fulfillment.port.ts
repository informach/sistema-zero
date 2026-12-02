import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
  ProfileSelectionCommand,
  ProfileSelectionReceipt,
} from '@sistemazero/core/commerce/family-order'

/** One transaction includes the complete commercial command, all effects and its receipt. */
export interface PurchaseFulfillment {
  fulfill(command: ComponentFulfillmentCommand, now: Date): Promise<ComponentFulfillmentReceipt>
  selectProfiles(
    command: ProfileSelectionCommand,
    now: Date,
    authorization?: { assertCurrent(): void; currentTime(): Date },
  ): Promise<ProfileSelectionReceipt>
}
