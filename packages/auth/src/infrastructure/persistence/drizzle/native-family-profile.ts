import { inArray, type SQLWrapper, sql } from 'drizzle-orm'
import type { Database } from './db'
import { profileCreationIntents } from './schema'

/** Native admission records an allocated source. This identifies the model, never a current license. */
export function nativeFamilyProfilePredicate(profileId: SQLWrapper) {
  return sql<boolean>`exists(select 1 from ${profileCreationIntents} intent where intent.profile_id=${profileId})`
}

/** One bounded query for the already validated cohort request; no financial facts per target. */
export async function readNativeFamilyProfileIds(
  reader: Pick<Database, 'select'>,
  profileIds: readonly string[],
  beforeSql: () => Promise<void>,
) {
  if (!profileIds.length) return new Set<string>()
  await beforeSql()
  const rows = await reader
    .select({ id: profileCreationIntents.profileId })
    .from(profileCreationIntents)
    .where(inArray(profileCreationIntents.profileId, [...new Set(profileIds)]))
  return new Set(rows.map((row) => row.id))
}
