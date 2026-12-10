import type { AgeBand } from '@sistemazero/core/age-bands'
import { sql } from 'drizzle-orm'
import { channels, spaces, threads } from './schema'

/** Global Kids communities share age-partitioned content independently of commercial access. */
export function ownMuralBandFilter(band: AgeBand | null | undefined) {
  if (band === undefined) return undefined
  return sql`(not exists(select 1 from ${channels} join ${spaces} on ${spaces.id}=${channels.spaceId} where ${channels.id}=${threads.channelId} and ${spaces.audience}='kids' and ${spaces.institutionId} is null) or (${band}::text is not null and ${threads.publishedKidsBand}=${band}))`
}
