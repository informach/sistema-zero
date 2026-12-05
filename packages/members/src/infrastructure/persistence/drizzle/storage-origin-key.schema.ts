import { sql } from 'drizzle-orm'
import { text } from 'drizzle-orm/pg-core'

/** Non-null FK coordinate. The marker is not an account; only an institutional anchor accepts it. */
export function storageOriginKeyColumn() {
  return text('storage_origin_key')
    .notNull()
    .generatedAlwaysAs(
      sql`coalesce(${sql.identifier('creator_account_snapshot_id')}::text,'institution')`,
    )
}
