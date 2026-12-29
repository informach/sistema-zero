import type { GamificationMeView } from './types'

/** Os dias seguidos, o protetor e as férias de uma pessoa. */
export interface MeuFogo {
  atual: number
  recorde: number
  /** De segunda a domingo. */
  semana: readonly boolean[]
  protetores: number
  deFerias: boolean
  feriasAte: string | null
}

export const meuFogo = (streak: GamificationMeView['streak']): MeuFogo => ({
  atual: streak.current,
  recorde: streak.best,
  semana: streak.weekDays ?? [],
  protetores: streak.freezesAvailable ?? 0,
  deFerias: streak.onVacation ?? false,
  feriasAte: streak.vacationUntil ?? null,
})
