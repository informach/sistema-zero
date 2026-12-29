import type {
  AdultRemovalPreflight,
  AdultRemovalPreflightRequest,
} from '@sistemazero/core/account-removal'

/** Readonly inventory. Never a deletion approval or a substitute for the removal V2 ledger. */
export interface AdultRemovalPreflightRepository {
  read(request: AdultRemovalPreflightRequest): Promise<AdultRemovalPreflight>
}
