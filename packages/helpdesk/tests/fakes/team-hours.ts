import {
  type TeamHourFront,
  type TeamHoursEntry,
  type TeamWeekCapacity,
  weekStartOf,
} from '@sistemazero/core/team-operations'
import type { TeamHoursRepository } from '../../src/domain/ports/team-hours-repository.port'
import type { TeamRepository } from '../../src/domain/ports/team-repository.port'

/** Horas da equipe em memória (mesmo contrato do Drizzle). */
export class InMemoryTeamHoursRepository implements TeamHoursRepository {
  constructor(private readonly team: Pick<TeamRepository, 'listMembers'>) {}
  readonly snapshots = new Map<string, TeamWeekCapacity>()
  readonly rows: (TeamHoursEntry & { weekStart: string })[] = []

  async ownWeek(weekStart: string, userId: string) {
    const member = this.snapshots.get(weekStart)?.members.find((person) => person.userId === userId)
    return {
      active: (await this.team.listMembers()).some(
        (person) => person.userId === userId && person.active,
      ),
      entries: (await this.entriesOfWeek(weekStart))
        .filter((entry) => entry.person.userId === userId)
        .map(({ front, hours }) => ({ front, hours })),
      plannedHours: member?.plannedHours ?? null,
      reserveHours: member?.reserveHours ?? null,
    }
  }

  async entriesOfWeek(weekStart: string): Promise<TeamHoursEntry[]> {
    return this.rows
      .filter((row) => row.weekStart === weekStart)
      .map(({ weekStart: _week, ...entry }) => structuredClone(entry))
  }

  async weeklyTotals(
    fromWeek: string,
    toWeek: string,
  ): Promise<{ weekStart: string; hours: number; submittedUserIds: string[] }[]> {
    const totals = new Map<string, number>()
    for (const row of this.rows)
      if (row.weekStart >= fromWeek && row.weekStart <= toWeek)
        totals.set(row.weekStart, (totals.get(row.weekStart) ?? 0) + Math.round(row.hours * 10))
    return [...totals].map(([weekStart, tenths]) => ({
      weekStart,
      hours: tenths / 10,
      submittedUserIds: [
        ...new Set(
          this.rows.filter((row) => row.weekStart === weekStart).map((row) => row.person.userId),
        ),
      ],
    }))
  }

  async capacities(fromWeek: string, toWeek: string) {
    return [...this.snapshots.values()]
      .filter((row) => row.weekStart >= fromWeek && row.weekStart <= toWeek)
      .map((row) => structuredClone(row))
  }

  async replaceMine(
    person: { userId: string; name: string },
    weekStart: string,
    entries: readonly { front: TeamHourFront; hours: number }[],
  ): Promise<void> {
    if (weekStart === weekStartOf(new Date()) && !this.snapshots.has(weekStart)) {
      const members = (await this.team.listMembers())
        .filter((member) => member.active)
        .map(({ userId, name, plannedHours, reserveHours }) => ({
          userId,
          name,
          plannedHours,
          reserveHours,
        }))
      this.snapshots.set(weekStart, { weekStart, capturedAt: new Date().toISOString(), members })
    }
    for (let index = this.rows.length - 1; index >= 0; index -= 1) {
      const row = this.rows[index]
      if (row && row.person.userId === person.userId && row.weekStart === weekStart)
        this.rows.splice(index, 1)
    }
    for (const entry of entries.length ? entries : [{ front: 'outros' as const, hours: 0 }])
      this.rows.push({ person: { ...person }, weekStart, ...entry })
  }
}
