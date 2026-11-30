import type { FinancialSourceReference } from '@sistemazero/core/commerce'
import type { PurchaseSource } from './purchase-contract.port'

export interface FinancialRefreshWork {
  readonly accountId: string
  readonly token: string
  readonly contractId: string
  readonly contractHash: string
  readonly expectedConsumerId: string
  readonly requested: FinancialSourceReference
}

export type FinancialRefreshClaim =
  | { status: 'claimed'; work: FinancialRefreshWork }
  | { status: 'busy' | 'missing' | 'account-deleted' | 'review' }

export interface FinancialRefreshCoordinationPort {
  /** Short SQL transaction, with ownership/deletion checks. No network under its locks. */
  claim(accountId: string, source: PurchaseSource): Promise<FinancialRefreshClaim>
  /** Token CAS only; an expired worker cannot release a different worker's reservation. */
  finish(work: FinancialRefreshWork, succeeded: boolean): Promise<boolean>
}
