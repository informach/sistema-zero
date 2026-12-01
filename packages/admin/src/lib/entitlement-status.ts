/** The effective access proof is distinct from the persisted receipt status. Older Members
 * responses retain their existing activeNow compatibility until those services are updated. */
export interface EntitlementBadgeInput {
  status: string
  activeNow?: boolean
  accessStatus?: 'active' | 'inactive' | 'review'
}

export function entitlementBadge(e: EntitlementBadgeInput): string {
  if (e.accessStatus === 'review') return 'access-review'
  if (e.accessStatus === 'active') return 'active'
  if (e.accessStatus === 'inactive' && e.status === 'active') return 'access-inactive'
  return e.status === 'active' && e.activeNow === false ? 'lapsed' : e.status
}
