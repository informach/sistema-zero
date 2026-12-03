import { and, eq } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { GamificationProfileRecord } from '../../../domain/ports/gamification-repository.port'
import type { Database } from './db'
import { gamificationProfiles } from './schema'

/** Shared data reader. The caller supplies concrete subject authority and snapshot. */
export async function readGamificationProfile(
  db: Pick<Database, 'select'>,
  userId: string,
  audience: CourseAudience,
  beforeSql: () => Promise<void> = async () => {},
): Promise<GamificationProfileRecord | null> {
  await beforeSql()
  const [row] = await db
    .select()
    .from(gamificationProfiles)
    .where(
      and(eq(gamificationProfiles.userId, userId), eq(gamificationProfiles.audience, audience)),
    )
    .limit(1)
  if (!row) return null
  return {
    userId: row.userId,
    accountId: row.accountId,
    xp: row.xp,
    streakCurrent: row.streakCurrent,
    streakBest: row.streakBest,
    lastActivityDate: row.lastActivityDate,
    coinBalance: row.coinBalance,
    streakFreezes: row.streakFreezes,
    freezeGrantedMonth: row.freezeGrantedMonth,
    vacationFrom: row.vacationFrom,
    vacationTo: row.vacationTo,
  }
}
