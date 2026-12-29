import type {
  TeamHourFront,
  TeamHoursEntry,
  TeamWeekCapacity,
} from '@sistemazero/core/team-operations'

/** Horas da equipe (melhoria do admin, Lote 15): por pessoa, semana e frente. */
export interface TeamHoursRepository {
  ownWeek(
    weekStart: string,
    userId: string,
  ): Promise<{
    active: boolean
    entries: { front: TeamHourFront; hours: number }[]
    plannedHours: number | null
    reserveHours: number | null
  }>
  entriesOfWeek(weekStart: string): Promise<TeamHoursEntry[]>
  /** O total de horas de cada semana entre `fromWeek` e `toWeek` (as sem registro não vêm). */
  weeklyTotals(
    fromWeek: string,
    toWeek: string,
  ): Promise<{ weekStart: string; hours: number; submittedUserIds: string[] }[]>
  capacities(fromWeek: string, toWeek: string): Promise<TeamWeekCapacity[]>
  /** Troca a submissão pessoal; zero explícito também deixa prova de submissão. */
  replaceMine(
    person: { userId: string; name: string },
    weekStart: string,
    entries: readonly { front: TeamHourFront; hours: number }[],
    at: string,
  ): Promise<void>
}
