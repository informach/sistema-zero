import type { EntitlementAggregate } from '../entitlement/entitlement.aggregate'
import type { IndependentEntitlementGrantOrigin } from '../entitlement/independent-entitlement-grant'

/** New native grants, original authenticated provenance and current access commit together.
 * Catalog/identity requests finish before this port. Existing legacy receipts are not backfilled. */
export interface IndependentEntitlementGrantWriter {
  commit(input: {
    accountId: string
    items: readonly EntitlementAggregate[]
    /** Receipts reused by idempotency must be proved under the same owner lock/commit.
     * A physical active row is not an accepted original or a completed delivery. */
    requiredExisting?: readonly { id: string; version: number }[]
    origin: IndependentEntitlementGrantOrigin
  }): Promise<'committed' | 'conflict' | 'duplicate-delivery'>
}
