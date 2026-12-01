import type { EntitlementAggregate } from '../entitlement/entitlement.aggregate'
import type { IndependentEntitlementGrantOrigin } from '../entitlement/independent-entitlement-grant'

/** New native grants, original authenticated provenance and current access commit together.
 * Catalog/identity requests finish before this port. Existing legacy receipts are not backfilled. */
export interface IndependentEntitlementGrantWriter {
  commit(input: {
    accountId: string
    items: readonly EntitlementAggregate[]
    origin: IndependentEntitlementGrantOrigin
  }): Promise<'committed' | 'conflict' | 'duplicate-delivery'>
}
