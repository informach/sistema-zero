import { and, eq, gte, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { Database } from './db'
import { gamificationProfiles, xpEvents } from './schema'

type Reader = Pick<Database, 'select'>
/** Projeção literal V1: o XID, não created_at, determina o XP visível no cursor. */
export function rankingXpSourceOn(
  tx: Reader,
  audience: CourseAudience,
  replaySnapshot: string | null,
) {
  const xpAfterSnapshot = replaySnapshot
    ? tx
        .select({
          userId: xpEvents.userId,
          amount: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int`.as('amount'),
        })
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.audience, audience),
            gte(
              xpEvents.transactionId,
              sql<string>`pg_snapshot_xmin(${replaySnapshot}::pg_snapshot)`,
            ),
            sql<boolean>`not pg_visible_in_snapshot(
                    ${xpEvents.transactionId},
                    ${replaySnapshot}::pg_snapshot
                  )`,
          ),
        )
        .groupBy(xpEvents.userId)
        .as('xp_after_ranking_snapshot')
    : null
  const snapshotXp = xpAfterSnapshot
    ? sql<number>`(${gamificationProfiles.xp} - coalesce(${xpAfterSnapshot.amount}, 0))::int`
    : sql<number>`${gamificationProfiles.xp}`
  return { xpAfterSnapshot, snapshotXp }
}
