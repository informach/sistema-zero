import type {
  OwnRegularSessionRequest,
  OwnRegularSessionScope,
} from '@sistemazero/core/account-session'
export interface OwnRegularSessionAuthority {
  read(request: OwnRegularSessionRequest): Promise<OwnRegularSessionScope>
}
