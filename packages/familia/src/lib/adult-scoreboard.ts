import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'

export type AdultScoreboard<T> = { state: 'ok'; data: T } | { state: 'not-in-plan' | 'unavailable' }

/** A recusa do plano não é transitória. Só dados da vitrine adulta chegam à página. */
export function readAdultScoreboard<T extends { audience?: string }>(
  response: { status: number; body: T } | null,
): AdultScoreboard<T> {
  const result = readScoreboard<T>(response)
  if (result.state === 'ok' && result.data.audience === 'adult') return result
  if (result.state === 'not-in-plan') return result
  return { state: 'unavailable' }
}
