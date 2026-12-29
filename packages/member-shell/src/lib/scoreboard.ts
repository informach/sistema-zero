/**
 * A leitura do ranking e da liga GERAIS (`getRankingReadonly`, `getLeagueReadonly`) com o motivo
 * da recusa (29/11/2026, Famílias e Escolas, lote 12).
 *
 * O members responde 403 com um código próprio quando o placar geral não vale para a criança, e
 * isso NÃO é falha: a tela mostra um recado neutro, sem "tentar de novo".
 * - `RANKING_NOT_IN_PLAN`: o placar não faz parte do acesso da conta (só matrículas da
 *   instituição e/ou do plano pelo código).
 * - `RANKING_HIDDEN_BY_PARENT`: os pais desligaram "Deixar <nome> aparecer no ranking".
 * Qualquer outra resposta que não seja 200 (rede, 5xx, sessão vencida, a recusa de sempre)
 * continua sendo `unavailable`, como era o `null` de antes.
 */
export const RANKING_NOT_IN_PLAN = 'RANKING_NOT_IN_PLAN'
export const RANKING_HIDDEN_BY_PARENT = 'RANKING_HIDDEN_BY_PARENT'

export type ScoreboardRead<T> =
  | { state: 'ok'; data: T }
  | { state: 'not-in-plan' }
  | { state: 'hidden-by-parent' }
  | { state: 'classification-required' }
  | { state: 'unavailable' }

export function readScoreboard<T>(
  res: { status: number; body: unknown } | null | undefined,
): ScoreboardRead<T> {
  if (!res) return { state: 'unavailable' }
  if (res.status === 200 && res.body) return { state: 'ok', data: res.body as T }
  // A composição do placar depende de conferir a origem do histórico. Repetir a leitura
  // não resolve uma pendência de classificação.
  if (res.status === 409 && errorCode(res.body) === 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED')
    return { state: 'classification-required' }
  if (res.status === 403) {
    const code = errorCode(res.body)
    if (code === RANKING_NOT_IN_PLAN) return { state: 'not-in-plan' }
    if (code === RANKING_HIDDEN_BY_PARENT) return { state: 'hidden-by-parent' }
  }
  return { state: 'unavailable' }
}

function errorCode(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const error = (body as { error: unknown }).error
  if (!error || typeof error !== 'object' || !('code' in error)) return null
  const code = (error as { code: unknown }).code
  return typeof code === 'string' ? code : null
}
