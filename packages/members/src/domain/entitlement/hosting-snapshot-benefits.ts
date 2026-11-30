import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HostingBenefitsResolution,
  legacyHostingSnapshotHash,
  resolveStudioHostingBenefits,
} from '@sistemazero/core/multiplayer'

/** Reads a stored entitlement. It never derives benefits from its kind, price, name or source. */
export async function readPurchasedHostingBenefits(
  snapshot: unknown,
  legacyMap?: unknown,
): Promise<HostingBenefitsResolution> {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot))
    return { status: 'unresolved', reason: 'invalid-benefits' }
  const value = snapshot as Record<string, unknown>,
    product = IdentityUuidSchema.safeParse(value.productId)
  if (!product.success || (value.schemaVersion !== undefined && value.schemaVersion !== 2))
    return { status: 'unresolved', reason: 'invalid-benefits' }
  const fulfillment = value.fulfillment
  if (fulfillment !== null && (typeof fulfillment !== 'object' || Array.isArray(fulfillment)))
    return { status: 'unresolved', reason: 'invalid-benefits' }
  const recorded = fulfillment ? (fulfillment as Record<string, unknown>).studioHosting : undefined
  // Explicit invalid/future benefits must never fall through to a legacy mapping.
  if (recorded !== undefined)
    return resolveStudioHostingBenefits({ recorded, productId: product.data, contractHash: '' })
  const hash = await legacyHostingSnapshotHash(snapshot)
  if (!hash) return { status: 'unresolved', reason: 'invalid-benefits' }
  return resolveStudioHostingBenefits({
    recorded,
    productId: product.data,
    contractHash: hash,
    legacyMap,
  })
}
