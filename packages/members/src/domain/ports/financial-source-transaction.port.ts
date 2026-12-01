import type {
  FinancialSourceObservation,
  FinancialSourceReference,
} from '@sistemazero/core/commerce'
import type { HostingSource, PublicationBinding } from '@sistemazero/core/multiplayer'
import type { GrantEntitlementScope } from './purchase-contract.port'
import type { StudioHostingPolicyRepository } from './studio-hosting-policy.port'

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
type ReadonlyEvidence<T> = T extends object
  ? { readonly [K in keyof T]: ReadonlyEvidence<T[K]> }
  : T
export interface FinancialRightsNormalization {
  hosting: { source: HostingSource; sourceVersion: number; status: 'resolved' | 'review' }[]
  access: {
    entitlementId: string
    revision: number
    licensed: 'resolved' | 'review'
    manual: 'none' | 'resolved' | 'review'
  }[]
}
export interface FinancialSourceScope extends GrantEntitlementScope {
  /** Verified inside this transaction. Never normalize a mutable request captured by a closure. */
  readonly observation: ReadonlyEvidence<FinancialSourceObservation>
  /** Courses/tools and hosting, from the same original receipt and private audit in this commit. */
  normalizeRights(): Promise<FinancialRightsNormalization>
  /** Local projection, same account/SQL transaction and trusted clock as the financial receipt. */
  readonly hosting: {
    project(binding: PublicationBinding): ReturnType<StudioHostingPolicyRepository['resolve']>
  }
}
export interface FinancialSourceUnitOfWork {
  /** Only local SQL in work. Caller supplies the actual normalized grant/revocation. */
  run<T>(
    input: FinancialSourceApplication,
    work: (scope: FinancialSourceScope) => Promise<T>,
  ): Promise<FinancialSourceApplicationResult<T>>
}
