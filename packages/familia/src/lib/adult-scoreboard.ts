import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'

export type AdultScoreboard<T> =
  | { state: 'ok'; data: T }
  | { state: 'not-in-plan' | 'classification-required' | 'unavailable' }

/** A recusa do plano não é transitória. Só dados da vitrine adulta chegam à página. */
export function readAdultScoreboard<T extends { audience?: string }>(
  response: { status: number; body: T } | null,
): AdultScoreboard<T> {
  const result = readScoreboard<T>(response)
  if (result.state === 'ok' && result.data.audience === 'adult') return result
  if (result.state === 'not-in-plan' || result.state === 'classification-required') return result
  return { state: 'unavailable' }
}

export const AVISO_RANKING_EQUIPE =
  'Contas da equipe não participam do ranking nem da liga. Seus cursos e conquistas continuam disponíveis.'

export const AVISO_RANKING_PENDENTE =
  'O ranking aguarda a conferência do histórico de estudo. Você pode continuar estudando.'
