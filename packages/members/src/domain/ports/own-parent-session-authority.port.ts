import type {
  OwnParentSessionRequest,
  OwnParentSessionScope,
} from '@sistemazero/core/account-session'
import type { InternalDeliveryReadWindow } from './learning-event-delivery-lifecycle.port'

export interface OwnParentSessionAuthority {
  read(
    request: OwnParentSessionRequest,
    window?: InternalDeliveryReadWindow,
  ): Promise<OwnParentSessionScope>
}
