import { createHash } from 'node:crypto'
import { PurchasedAccessPolicySchema } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { EntitlementAccessUnavailableError } from './entitlement-access-definition'

/** Licensed course grace, never additional money or a hosting interval. */
export const PurchasedCourseAccessPolicySchema = z.strictObject({
  version: z.literal(1),
  subscriptionGraceDays: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})
export type PurchasedCourseAccessPolicy = Readonly<
  z.infer<typeof PurchasedCourseAccessPolicySchema>
>

export function capturePurchasedCourseAccessPolicy(subscriptionGraceDays: number) {
  const parsed = PurchasedCourseAccessPolicySchema.safeParse({ version: 1, subscriptionGraceDays })
  if (!parsed.success) throw new EntitlementAccessUnavailableError()
  return Object.freeze(parsed.data)
}

/** Only an explicit frozen receipt can prove a recurring purchase's original grace. */
export function readPurchasedCourseAccessPolicy(snapshot: unknown) {
  const raw =
    snapshot && typeof snapshot === 'object' && 'courseAccessPolicy' in snapshot
      ? snapshot.courseAccessPolicy
      : undefined
  const parsed = PurchasedCourseAccessPolicySchema.safeParse(raw)
  return parsed.success
    ? { status: 'resolved' as const, policy: Object.freeze(parsed.data) }
    : { status: 'review' as const, reason: 'course-access-policy-unavailable' as const }
}

/** Version zero means the actual immutable purchase receipt, never a reconstructed deadline. */
export function captureEntitlementCoursePolicyDependency(
  entitlementId: string,
  accessPolicy: unknown,
  snapshot: unknown,
) {
  const id = IdentityUuidSchema.safeParse(entitlementId),
    access = PurchasedAccessPolicySchema.safeParse(accessPolicy)
  if (!id.success || !access.success) throw new EntitlementAccessUnavailableError()
  const original = readPurchasedCourseAccessPolicy(snapshot)
  const policy =
    access.data.mode === 'billing_cycle' && original.status === 'resolved' ? original.policy : null
  const known = access.data.mode !== 'billing_cycle' || policy !== null
  const proof = { version: 1, accessPolicy: access.data, policy }
  return Object.freeze({
    kind: 'course-policy' as const,
    id: id.data,
    version: known ? 0 : null,
    hash: createHash('sha256')
      .update(canonicalJson(['members.entitlement-course-policy', 1, proof]))
      .digest('hex'),
  })
}
