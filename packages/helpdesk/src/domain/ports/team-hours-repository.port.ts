import type { TeamHourFront, TeamHoursEntry } from '@sistemazero/core/team-operations'

/** Horas da equipe (melhoria do admin, Lote 15): por pessoa, semana e frente. */
export interface TeamHoursRepository {
  entriesOfWeek(weekStart: string): Promise<TeamHoursEntry[]>
  /** O total de horas de cada semana entre `fromWeek` e `toWeek` (as sem registro não vêm). */
  weeklyTotals(fromWeek: string, toWeek: string): Promise<{ weekStart: string; hours: number }[]>
  /** Troca as horas da pessoa na semana pelas novas (frente com 0 horas sai). */
  replaceMine(
    person: { userId: string; name: string },
    weekStart: string,
    entries: readonly { front: TeamHourFront; hours: number }[],
    at: string,
  ): Promise<void>
}
