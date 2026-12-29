import { type SQLWrapper, sql } from 'drizzle-orm'

/** SQL translation of Core grantResourceCovers for two JSONB columns (not a license decision).
 * Keep the real granted resource in the result; buildWorkContinuity checks the Core rule again.
 * PG parity tests cover matching/different resources and every special catalogue branch.
 */
export function accessResourceCoverageSql(granted: SQLWrapper, requested: SQLWrapper) {
  return sql`(${granted} = ${requested} or (
    ${granted} = '{"kind":"digital_catalog","audience":"family"}'::jsonb and (
      ${requested}->>'kind' in ('digital_catalog','course') or
      (${requested}->>'kind' = 'activity_library' and ${requested}->>'catalogAudience' = 'family')
    )
  ))`
}
