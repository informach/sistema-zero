import type {
  OwnParentSessionRequest,
  OwnParentSessionScope,
} from '@sistemazero/core/account-session'
export interface OwnParentSessionRepository {
  read(request: OwnParentSessionRequest): Promise<OwnParentSessionScope>
}
