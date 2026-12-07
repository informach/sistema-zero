/**
 * Quanto vale cada coisa no placar: os cartões do fim da página do Ranking (prancha GK-Ranking da
 * proposta de gamificação de 06/12/2026).
 *
 * ⚠️ Os NÚMEROS são do servidor (`members/src/domain/gamification/gamification.ts`, `XP_VALUES`, e
 * `track-rewards.ts`, `TRACK_REWARDS`), e o `tests/xp-conformance.test.ts` trava os dois juntos. O
 * kids não depende do members, então o valor mora aqui repetido e o teste lê o de lá pelo caminho.
 * Número de placar que não bate com o que a criança ganha é promessa quebrada.
 *
 * Entram as fontes que QUALQUER criança alcança (aula ou atividade, trilha completa, desafio) e,
 * só para quem já abre o Estúdio livre, o jogo publicado no Mural. Produto vendido à parte não
 * aparece como caminho para quem não o tem.
 */
export const XP_SOURCE_VALUES = {
  aula: 10,
  atividade: 10,
  publicar: 25,
  trilha: 100,
  /** O item feito como desafio rende de novo o que rendeu: o dobro. */
  desafio: 2,
} as const

export type XpSourceId = 'aula' | 'publicar' | 'trilha' | 'desafio'

export interface XpSource {
  id: XpSourceId
  /** O número grande do cartão ("10", "100", "x2"). */
  value: string
  label: string
}

export function xpSources({ canPublish }: { canPublish: boolean }): XpSource[] {
  const v = XP_SOURCE_VALUES
  return [
    { id: 'aula', value: String(v.aula), label: 'Terminar uma aula ou uma atividade' },
    ...(canPublish
      ? [
          {
            id: 'publicar' as const,
            value: String(v.publicar),
            // O servidor dá o XP do jogo publicado uma vez por dia: republicar no mesmo dia
            // não soma de novo.
            label: 'Publicar um jogo no Mural. Vale uma vez por dia.',
          },
        ]
      : []),
    { id: 'trilha', value: String(v.trilha), label: 'Completar uma trilha' },
    { id: 'desafio', value: `x${v.desafio}`, label: 'Item feito como desafio vale em dobro' },
  ]
}
