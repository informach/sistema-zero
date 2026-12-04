import { and, eq, gt, isNull, or, sql } from 'drizzle-orm'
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
      >`case when bool_or(${entitlements.expiresAt} is null) then null else to_char(max(${entitlements.expiresAt}) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end`,
      fullPlanUntil: sql<
        string | null
      >`(select case when bool_or(${fullPlanEntitlements.expiresAt} is null) then null else to_char(max(${fullPlanEntitlements.expiresAt}) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end
      from ${entitlements} as ${sql.identifier(FULL_PLAN_ALIAS)} where ${and(eq(fullPlanEntitlements.userId, entitlements.userId), eq(fullPlanEntitlements.status, 'active'), or(isNull(fullPlanEntitlements.expiresAt), gt(fullPlanEntitlements.expiresAt, now)), countsAsOtherEntitlement(fullPlanEntitlements))})`,
    })
    .from(entitlements)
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
