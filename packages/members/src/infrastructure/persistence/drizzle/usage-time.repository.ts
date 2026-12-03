import { saoPauloDayKey } from '@sistemazero/core/time'
import { advanceUsageClock } from '@sistemazero/core/usage-time'
import { and, asc, between, eq, sql } from 'drizzle-orm'
import type {
  UsageBeatInput,
  UsageTimeRepository,
} from '../../../domain/ports/usage-time-repository.port'
import type { Database } from './db'
import { usageTimeClocks, usageTimeDays } from './schema'

/** Mesma leitura por perfil/dia, sem batimento ou materialização. */
export async function readUsageSecondsOn(
  db: Pick<Database, 'select'>,
  userId: string,
  day: string,
) {
  const [row] = await db
    .select({ seconds: usageTimeDays.seconds })
    .from(usageTimeDays)
    .where(and(eq(usageTimeDays.userId, userId), eq(usageTimeDays.day, day)))
    .limit(1)
  return row?.seconds ?? 0
}

export class DrizzleUsageTimeRepository implements UsageTimeRepository {
  constructor(private readonly db: Database) {}

  async beat({ userId, accountId, now, action, tabId }: UsageBeatInput) {
    return this.db.transaction(async (tx) => {
      // A linha do relógio nasce parada e é a trava: dois batimentos do mesmo perfil (duas abas)
      // passam um de cada vez, e o segundo conta só o que o primeiro deixou.
      await tx
        .insert(usageTimeClocks)
        .values({ userId, accountId, lastBeatAt: null, lastTabId: null, updatedAt: now })
        .onConflictDoNothing()
      const [clock] = await tx
        .select({ lastBeatAt: usageTimeClocks.lastBeatAt, lastTabId: usageTimeClocks.lastTabId })
        .from(usageTimeClocks)
        .where(eq(usageTimeClocks.userId, userId))
        .for('update')
      const advance = advanceUsageClock(clock ?? null, now, action, tabId)
      for (const parcel of advance.parcels) {
        await tx
          .insert(usageTimeDays)
          .values({ userId, accountId, day: parcel.day, seconds: parcel.seconds, updatedAt: now })
          .onConflictDoUpdate({
            target: [usageTimeDays.userId, usageTimeDays.day],
            set: {
              seconds: sql`least(86400, ${usageTimeDays.seconds} + ${parcel.seconds})`,
              updatedAt: now,
            },
          })
      }
      await tx
        .update(usageTimeClocks)
        .set({ ...advance.next, updatedAt: now })
        .where(eq(usageTimeClocks.userId, userId))
      const [today] = await tx
        .select({ seconds: usageTimeDays.seconds })
        .from(usageTimeDays)
        .where(and(eq(usageTimeDays.userId, userId), eq(usageTimeDays.day, saoPauloDayKey(now))))
        .limit(1)
      return today?.seconds ?? 0
    })
  }

  async secondsOn(userId: string, day: string) {
    return readUsageSecondsOn(this.db, userId, day)
  }

  async days(userId: string, fromDay: string, toDay: string) {
    return this.db
      .select({ day: usageTimeDays.day, seconds: usageTimeDays.seconds })
      .from(usageTimeDays)
      .where(and(eq(usageTimeDays.userId, userId), between(usageTimeDays.day, fromDay, toDay)))
      .orderBy(asc(usageTimeDays.day))
  }
}
