import type { TeamHourFront, TeamHoursEntry } from '@sistemazero/core/team-operations'
import type { TeamHoursRepository } from '../../src/domain/ports/team-hours-repository.port'

/** Horas da equipe em memória (mesmo contrato do Drizzle). */
export class InMemoryTeamHoursRepository implements TeamHoursRepository {
  readonly rows: (TeamHoursEntry & { weekStart: string })[] = []

  async entriesOfWeek(weekStart: string): Promise<TeamHoursEntry[]> {
    return this.rows
      .filter((row) => row.weekStart === weekStart)
      .map(({ weekStart: _week, ...entry }) => structuredClone(entry))
  }

  async weeklyTotals(
    fromWeek: string,
    toWeek: string,
  ): Promise<{ weekStart: string; hours: number }[]> {
    const totals = new Map<string, number>()
    for (const row of this.rows)
      if (row.weekStart >= fromWeek && row.weekStart <= toWeek)
        totals.set(row.weekStart, (totals.get(row.weekStart) ?? 0) + Math.round(row.hours * 10))
    return [...totals].map(([weekStart, tenths]) => ({ weekStart, hours: tenths / 10 }))
  }

  async replaceMine(
    person: { userId: string; name: string },
    weekStart: string,
    entries: readonly { front: TeamHourFront; hours: number }[],
  ): Promise<void> {
    for (let index = this.rows.length - 1; index >= 0; index -= 1) {
      const row = this.rows[index]
      if (row && row.person.userId === person.userId && row.weekStart === weekStart)
        this.rows.splice(index, 1)
    }
    for (const entry of entries)
      if (entry.hours > 0) this.rows.push({ person: { ...person }, weekStart, ...entry })
  }
}
