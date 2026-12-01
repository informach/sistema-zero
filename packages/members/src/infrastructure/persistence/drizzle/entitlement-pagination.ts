import { and, or, type SQLWrapper, sql } from 'drizzle-orm'
import type { CourseReminderCursor } from '../../../domain/ports/course-reminders-repository.port'

/** Receipt metadata order only, independent of access authority. Ordering and comparison use
 * the same millisecond precision that survives a JS cursor, including older SQL microseconds. */
export function entitlementGrantCursor(
  row: Readonly<{ id: SQLWrapper; grantedAt: SQLWrapper }>,
  after?: CourseReminderCursor | null,
) {
  const timestamp = sql`date_trunc('milliseconds', ${row.grantedAt})`
  const boundary = after?.grantedAt.toISOString()
  return {
    timestamp,
    predicate: after
      ? or(
          sql`${timestamp} < ${boundary}::timestamptz`,
          and(
            sql`${timestamp} = ${boundary}::timestamptz`,
            sql`${row.id} < ${after.entitlementId}::uuid`,
          ),
        )
      : undefined,
  }
}
