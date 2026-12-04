import {
  type TeamHourFront,
  type TeamHoursEntry,
  teamCapacityMembersSchema,
} from '@sistemazero/core/team-operations'
import { and, asc, between, eq, sql } from 'drizzle-orm'
import type { TeamHoursRepository } from '../../../domain/ports/team-hours-repository.port'
import type { Database } from './db'
import { teamHours, teamMembers, teamWeekCapacity } from './schema'

export class DrizzleTeamHoursRepository implements TeamHoursRepository {
  constructor(private readonly db: Database) {}

  async ownWeek(weekStart: string, userId: string) {
    const [members, rows, snapshots] = await Promise.all([
      this.db
        .select({ active: teamMembers.active })
        .from(teamMembers)
        .where(eq(teamMembers.userId, userId))
        .limit(1),
      this.db
        .select({ front: teamHours.front, tenths: teamHours.hoursTenths })
        .from(teamHours)
        .where(and(eq(teamHours.weekStart, weekStart), eq(teamHours.userId, userId)))
        .orderBy(asc(teamHours.front)),
      this.db.execute<{ member: unknown }>(
        sql`select member from ${teamWeekCapacity}, lateral jsonb_array_elements(members) as member where week_start = ${weekStart}::date and member->>'userId' = ${userId}`,
      ),
    ])
    const member = snapshots[0]
      ? teamCapacityMembersSchema.parse([snapshots[0].member])[0]
      : undefined
    return {
      active: members[0]?.active === true,
      entries: rows.map((row) => ({ front: row.front, hours: row.tenths / 10 })),
      plannedHours: member?.plannedHours ?? null,
      reserveHours: member?.reserveHours ?? null,
    }
  }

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
  ): Promise<{ weekStart: string; hours: number; submittedUserIds: string[] }[]> {
    const rows = await this.db
      .select({
        weekStart: teamHours.weekStart,
        tenths: sql<number>`coalesce(sum(${teamHours.hoursTenths}), 0)::int`,
        submittedUserIds: sql<string[]>`array_agg(distinct ${teamHours.userId}::text)`,
      })
      .from(teamHours)
      .where(between(teamHours.weekStart, fromWeek, toWeek))
      .groupBy(teamHours.weekStart)
    return rows.map((row) => ({
      weekStart: row.weekStart,
      hours: Number(row.tenths) / 10,
      submittedUserIds: row.submittedUserIds,
    }))
  }

  async capacities(fromWeek: string, toWeek: string) {
    const rows = await this.db
      .select()
      .from(teamWeekCapacity)
      .where(between(teamWeekCapacity.weekStart, fromWeek, toWeek))
    return rows.map((row) => ({
      weekStart: row.weekStart,
      capturedAt: row.capturedAt.toISOString(),
      members: teamCapacityMembersSchema.parse(row.members),
    }))
  }

  async replaceMine(
    person: { userId: string; name: string },
    weekStart: string,
    entries: readonly { front: TeamHourFront; hours: number }[],
    at: string,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      // A captura da coorte e todas as submissões da semana seguem a mesma ordem.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`helpdesk.team_hours.week:${weekStart}`}, 0))`,
      )
      const [current] = await tx.execute<{ weekStart: string }>(
        sql`select to_char(date_trunc('week', clock_timestamp() at time zone 'America/Sao_Paulo'), 'YYYY-MM-DD') as "weekStart"`,
      )
      if (current?.weekStart === weekStart) {
        const [existing] = await tx
          .select({ weekStart: teamWeekCapacity.weekStart })
          .from(teamWeekCapacity)
          .where(eq(teamWeekCapacity.weekStart, weekStart))
        if (!existing) {
          // A escrita de cadastro não pode atravessar a leitura que fixa a capacidade.
          await tx.execute(sql`lock table ${teamMembers} in share mode`)
          const members = await tx
            .select({
              userId: teamMembers.userId,
              name: teamMembers.name,
              plannedHours: teamMembers.plannedHours,
              reserveHours: teamMembers.reserveHours,
            })
            .from(teamMembers)
            .where(eq(teamMembers.active, true))
            .orderBy(asc(teamMembers.userId))
          if (!members.some((member) => member.userId === person.userId))
            throw new Error('Pessoa fora da capacidade atual')
          await tx
            .insert(teamWeekCapacity)
            .values({ weekStart, members: teamCapacityMembersSchema.parse(members) })
        }
      }
      await tx
        .delete(teamHours)
        .where(and(eq(teamHours.userId, person.userId), eq(teamHours.weekStart, weekStart)))
      const rows = (entries.length ? entries : [{ front: 'outros' as const, hours: 0 }]).map(
        (entry) => ({
          userId: person.userId,
          userName: person.name,
          weekStart,
          front: entry.front,
          hoursTenths: Math.round(entry.hours * 10),
          updatedAt: new Date(at),
        }),
      )
      if (rows.length) await tx.insert(teamHours).values(rows)
    })
  }
}
