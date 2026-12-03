import type {
  OwnParentSessionRequest,
  OwnParentSessionScope,
} from '@sistemazero/core/account-session'

export interface OwnParentSessionAuthority {
  read(request: OwnParentSessionRequest): Promise<OwnParentSessionScope>
}
