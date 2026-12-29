import type {
  OwnRegularSessionRequest,
  OwnRegularSessionScope,
} from '@sistemazero/core/account-session'
export interface OwnRegularSessionRepository {
  read(request: OwnRegularSessionRequest): Promise<OwnRegularSessionScope>
}
