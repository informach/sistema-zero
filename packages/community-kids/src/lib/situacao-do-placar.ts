import type { ScoreboardRead } from '@sistemazero/member-shell/lib/scoreboard'

/**
 * Por que o placar não aparece: a família desligou, não faz parte do acesso da conta ou a equipe
 * precisa conferir. Nenhum dos três é falha, então não há "Tentar de novo".
 */
export type SituacaoDoPlacar = 'ok' | 'desligado' | 'fora' | 'conferir'

export const SITUACAO: Readonly<Record<ScoreboardRead<unknown>['state'], SituacaoDoPlacar>> = {
  ok: 'ok',
  // Não veio agora: a tela oferece "Tentar de novo".
  unavailable: 'ok',
  'hidden-by-parent': 'desligado',
  'not-in-plan': 'fora',
  'classification-required': 'conferir',
}
