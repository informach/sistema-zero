import { and, eq, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { Database } from './db'
import {
  activeAudienceAccessPredicate,
  countsAsOtherEntitlement,
  entitlementInAudience,
  FULL_PLAN_ALIAS,
  fullPlanEntitlements,
} from './general-gamification-access.sql'
import { courses, entitlements } from './schema'

/** Mesma régua V1. Datas só estreitam a prova; não criam matrícula ou licença passada. */
export function readCohortLicenseSupportOn(
  tx: Pick<Database, 'selectDistinct'>,
  ids: readonly string[],
  audience: CourseAudience,
  now: Date,
) {
  return tx
    .selectDistinct({
      accountId: entitlements.userId,
      audienceUntil: sql<
        string | null
      >`case when bool_or(cohort_access.ends_at is null) then null else to_char(max(cohort_access.ends_at) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end`,
      fullPlanUntil: sql<
        string | null
      >`(select case when bool_or(full_plan_access.ends_at is null) then null else to_char(max(full_plan_access.ends_at) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end
      from ${entitlements} as ${sql.identifier(FULL_PLAN_ALIAS)}
      cross join lateral members.projected_entitlement_access_window(${fullPlanEntitlements.userId},${fullPlanEntitlements.id},${now.toISOString()}::timestamptz) full_plan_access
      where ${and(eq(fullPlanEntitlements.userId, entitlements.userId), sql`full_plan_access.status='active'`, countsAsOtherEntitlement(fullPlanEntitlements))})`,
    })
    .from(entitlements)
    .innerJoin(
      sql`lateral members.projected_entitlement_access_window(${entitlements.userId},${entitlements.id},${now.toISOString()}::timestamptz) cohort_access`,
      sql`cohort_access.status='active'`,
    )
    .leftJoin(courses, entitlementInAudience(audience))
    .where(
      and(
        sql`${entitlements.userId} in (${sql.join(
          ids.map((id) => sql`${id}::uuid`),
          sql`, `,
        )})`,
        activeAudienceAccessPredicate(audience, now),
      ),
    )
    .groupBy(entitlements.userId)
}
