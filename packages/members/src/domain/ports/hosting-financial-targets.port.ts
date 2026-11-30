import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import type { PurchaseSource } from './purchase-contract.port'

export interface HostingFinancialTargetsPort {
  /** Bounded, scoped, verified source discovery. Returning a target grants no execution rights. */
  list(binding: PublicationBinding): Promise<PurchaseSource[]>
}
