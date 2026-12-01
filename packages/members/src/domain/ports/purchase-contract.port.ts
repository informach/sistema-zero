import type { PurchasedAccessPolicy, PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'
import type { EntitlementRepository } from './entitlement-repository.port'

export interface PurchaseSource {
  kind: 'payment' | 'subscription'
  id: string
}
export interface PurchaseContractProposal {
  accountId: string
  source: PurchaseSource
  fulfillment: PurchaseFulfillmentSnapshot
  accessPolicy: PurchasedAccessPolicy
  termsVersion: string
  billingIntervalMonths: number | null
  purchasedAt: Date
}
export interface StoredPurchaseContract extends PurchaseContractProposal {
  contractHash: string
  capturedAt: Date
  fulfilledAt: Date | null
}
export interface PurchaseContractRepository {
  find(accountId: string, source: PurchaseSource): Promise<StoredPurchaseContract | null>
  capture(proposal: PurchaseContractProposal): Promise<StoredPurchaseContract>
  markFulfilled(accountId: string, source: PurchaseSource, contractHash: string): Promise<void>
}
/** Local SQL only inside this callback. Catalog/network resolution must finish beforehand. */
export interface GrantEntitlementUnitOfWork {
  run<T>(accountId: string, operation: (scope: GrantEntitlementScope) => Promise<T>): Promise<T>
}
export interface GrantEntitlementScope {
  /** Explicit owner whose billing lock was acquired by this unit of work. */
  accountId: string
  /** Trusted processing clock inside the owned transaction, separate from purchasedAt. */
  clock: () => Date
  /** A financial receiver may restrict this scope to one real purchase source. */
  source?: Readonly<PurchaseSource>
  entitlements: EntitlementRepository
  contracts: PurchaseContractRepository
}
