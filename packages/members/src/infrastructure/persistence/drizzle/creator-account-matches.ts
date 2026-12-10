import { type SQLWrapper, sql } from 'drizzle-orm'

/** Equality of historical provenance, including an explicit institutional NULL. Never a wildcard. */
export function creatorAccountMatches(column: SQLWrapper, creatorAccountId: string | null) {
  return sql`${column} is not distinct from ${creatorAccountId}::uuid`
}
