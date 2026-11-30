import type {
  FinancialSourceObservation,
  FinancialSourceReference,
} from '@sistemazero/core/commerce'
import type { GrantEntitlementScope } from './purchase-contract.port'

export interface FinancialSourceApplication {
  /** Confirmed Auth buyer, resolved by the trusted application before opening SQL. */
  accountId: string
  /** Authenticated peer context, never copied from observation.reference itself. */
  expectedConsumerId: string
  requested: FinancialSourceReference
  observation: FinancialSourceObservation
  /** Exact immutable Members delivery definition, not a mutable catalog hash. */
  contractHash: string
}
export interface FinancialSourceApplicationResult<T> {
  outcome: 'applied' | 'refreshed' | 'obsolete' | 'account-deleted'
  sourceVersion: number
  value?: T
}
export interface FinancialSourceUnitOfWork {
  /** Only local SQL in work. Caller supplies the actual normalized grant/revocation. */
  run<T>(
    input: FinancialSourceApplication,
    work: (scope: GrantEntitlementScope) => Promise<T>,
  ): Promise<FinancialSourceApplicationResult<T>>
}
