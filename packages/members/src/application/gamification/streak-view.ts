import { effectiveStreak } from '../../domain/gamification/gamification'
import {
  type GamificationProfileRecord,
  MAX_STREAK_FREEZES,
} from '../../domain/ports/gamification-repository.port'

/** A sequência de dias como a criança vê (o `/gamification/me`) e como a equipe lê na ficha. */
export interface StreakView {
  current: number
  best: number
  activeToday: boolean
  freezesAvailable: number
  onVacation: boolean
  vacationUntil: string | null
  /**
   * Os sete dias da semana atual (segunda a domingo, dia civil de São Paulo): `true` onde houve
   * atividade com XP. Só vem quando quem lê pediu os dias (a vitrine da criança).
   */
  weekDays?: boolean[]
  /** O XP ganho hoje (dia civil de São Paulo). Vem junto com os dias, só na vitrine da criança. */
  xpToday?: number
}

/** A segunda-feira e o domingo da semana de `today` (`YYYY-MM-DD`, aritmética UTC pura). */
export function weekRange(today: string): { monday: string; sunday: string; days: string[] } {
  const base = new Date(`${today}T12:00:00Z`)
  const offset = (base.getUTCDay() + 6) % 7
  const days = Array.from({ length: 7 }, (_, index) => {
    const d = new Date(base)
    d.setUTCDate(base.getUTCDate() - offset + index)
    return d.toISOString().slice(0, 10)
  })
  return { monday: days[0] ?? today, sunday: days[6] ?? today, days }
}

/** Marca na semana de `today` os dias que aparecem em `activeDates`. */
export function weekDaysFrom(today: string, activeDates: readonly string[]): boolean[] {
  const active = new Set(activeDates)
  return weekRange(today).days.map((day) => active.has(day))
}

/**
 * A sequência de EXIBIÇÃO (0 quando quebrada; o valor cru persiste e recomeça na próxima atividade).
 * Projeta o protetor GRÁTIS prestes a ser concedido na 1ª atividade do mês (com o teto, igual ao
 * `award`): sem isso a tela mostraria "sequência 0" na 1ª lacuna do mês que a próxima atividade
 * ainda cobriria, culpando à toa num sistema sem culpa.
 */
export function streakView(profile: GamificationProfileRecord | null, today: string): StreakView {
  const onVacation =
    profile?.vacationFrom != null &&
    profile?.vacationTo != null &&
    today >= profile.vacationFrom &&
    today <= profile.vacationTo
  return {
    current: profile
      ? effectiveStreak(
          {
            streakCurrent: profile.streakCurrent,
            streakBest: profile.streakBest,
            lastActivityDate: profile.lastActivityDate,
            freezes: Math.min(
              MAX_STREAK_FREEZES,
              profile.streakFreezes + (profile.freezeGrantedMonth !== today.slice(0, 7) ? 1 : 0),
            ),
            vacationFrom: profile.vacationFrom,
            vacationTo: profile.vacationTo,
          },
          today,
        )
      : 0,
    best: profile?.streakBest ?? 0,
    activeToday: profile?.lastActivityDate === today,
    // Contrato sem culpa: a tela mostra "protegido"/"de férias" sem nunca culpar.
    freezesAvailable: profile?.streakFreezes ?? 0,
    onVacation,
    vacationUntil: onVacation ? (profile?.vacationTo ?? null) : null,
  }
}
