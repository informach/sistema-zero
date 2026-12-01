import type { EntitlementReadModel } from '../entitlement/entitlement-read-model'

export type CourseEntitlementReadDecision =
  | Readonly<{
      status: 'active'
      entitlement: EntitlementReadModel
      /** Union for the course, including proved future continuation; not a purchase deadline. */
      window: Readonly<{ startsAt: string; endsAt: string | null }>
    }>
  | Readonly<{ status: 'inactive' | 'review'; reason: string }>

/** Bound to one authenticated account by infrastructure. Read-only, request-scoped decisions;
 * no persisted aggregate, CAS command or financial observation is returned by this port.
 * Null means absent or foreign. An owned receipt without qualified authority is review.
 * Unregistered historical authority must be qualified before enabling public consumers. */
export interface EntitlementAccessReadPort {
  readMany(
    entitlementIds: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, EntitlementReadModel | null>>
  resolveCourses(
    courseRefs: readonly string[],
    now: Date,
    options?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<ReadonlyMap<string, CourseEntitlementReadDecision>>
  resolveCourse(
    courseRef: string,
    now: Date,
    options?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<CourseEntitlementReadDecision>
}
