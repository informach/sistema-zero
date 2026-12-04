import type { TeamHourFront, TeamHoursEntry } from '@sistemazero/core/team-operations'
import { and, asc, between, eq, sql } from 'drizzle-orm'
import type { TeamHoursRepository } from '../../../domain/ports/team-hours-repository.port'
import type { Database } from './db'
import { teamHours } from './schema'

export class DrizzleTeamHoursRepository implements TeamHoursRepository {
  constructor(private readonly db: Database) {}

  async entriesOfWeek(weekStart: string): Promise<TeamHoursEntry[]> {
    const rows = await this.db
      .select()
      .from(teamHours)
      .where(eq(teamHours.weekStart, weekStart))
      .orderBy(asc(teamHours.userName), asc(teamHours.front))
    return rows.map((row) => ({
      person: { userId: row.userId, name: row.userName },
      front: row.front,
      hours: row.hoursTenths / 10,
    }))
  }

  async weeklyTotals(
    fromWeek: string,
    toWeek: string,
  ): Promise<{ weekStart: string; hours: number }[]> {
    const rows = await this.db
      .select({
        weekStart: teamHours.weekStart,
        tenths: sql<number>`coalesce(sum(${teamHours.hoursTenths}), 0)::int`,
      })
      .from(teamHours)
      .where(between(teamHours.weekStart, fromWeek, toWeek))
      .groupBy(teamHours.weekStart)
    return rows.map((row) => ({ weekStart: row.weekStart, hours: Number(row.tenths) / 10 }))
  }

  async replaceMine(
    person: { userId: string; name: string },
    weekStart: string,
    entries: readonly { front: TeamHourFront; hours: number }[],
    at: string,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      // Duas gravações da mesma pessoa na mesma semana passam uma de cada vez (a última vence).
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`helpdesk.team_hours:${person.userId}:${weekStart}`}, 0))`,
      )
      await tx
        .delete(teamHours)
        .where(and(eq(teamHours.userId, person.userId), eq(teamHours.weekStart, weekStart)))
      const rows = entries
        .filter((entry) => entry.hours > 0)
        .map((entry) => ({
          userId: person.userId,
          userName: person.name,
          weekStart,
          front: entry.front,
          hoursTenths: Math.round(entry.hours * 10),
          updatedAt: new Date(at),
        }))
      if (rows.length) await tx.insert(teamHours).values(rows)
    })
  }
}
