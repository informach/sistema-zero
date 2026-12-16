import type { FaiscaTrailStop } from '@sistemazero/core/activity-games'
import type { CSSProperties } from 'react'

/**
 * As cores das ilhas, dos mapas aprovados das bibliotecas da Faísca: Ilha 1 azul, Ilha 2 verde,
 * Ilha 3 roxa, Ilha 4 laranja (a Educação financeira tem quatro ilhas) e o desafio (o Desafio 3D da
 * Matemática, o Desafio da Faísca da Educação financeira) em azul-marinho. A mesma ilha tem a mesma
 * cor no mapa e na tela do jogo. `clara` é o fundo da tela de jogo e `linha`, as bordas.
 */
export type CorDeIlha = Readonly<{ cor: string; degrau: string; clara: string; linha: string }>

/** A ilha como o mapa a desenha: o número dela ou o desafio. */
export type IlhaVisual = 1 | 2 | 3 | 4 | 'desafio'

export const COR_DA_ILHA: Readonly<Record<IlhaVisual, CorDeIlha>> = {
  1: { cor: '#1b5cf3', degrau: '#1343b8', clara: '#dbe6ff', linha: '#a9cdf0' },
  // O verde da proposta (#0f9a55) um tom mais fundo: o texto branco miúdo da pílula pede 4,5:1.
  2: { cor: '#0d874b', degrau: '#0a6e3c', clara: '#d5f2e1', linha: '#9fd8b8' },
  3: { cor: '#6d3bf5', degrau: '#4b22c9', clara: '#e5e0f7', linha: '#c8bdf0' },
  // O laranja da Ilha 4 (Planejar) com o branco da pílula acima de 4,5:1.
  4: { cor: '#b45309', degrau: '#8a3c06', clara: '#fde9cf', linha: '#f3c58e' },
  desafio: { cor: '#0f1a33', degrau: '#000000', clara: '#d6deea', linha: '#9fb3c8' },
}

/** A ilha de uma parada no mapa: o desafio na parada dos cubos e na parada marcada como desafio. */
export function faiscaIlhaVisual(
  stop: Pick<FaiscaTrailStop, 'island' | 'mechanic' | 'desafio'>,
): IlhaVisual {
  if (stop.mechanic === 'cubos3d' || stop.desafio || stop.island === 5) return 'desafio'
  return stop.island
}

/** A cor de uma parada: a da ilha, ou a do desafio. */
export function faiscaCorDaParada(
  stop: Pick<FaiscaTrailStop, 'island' | 'mechanic' | 'desafio'>,
): CorDeIlha {
  return COR_DA_ILHA[faiscaIlhaVisual(stop)]
}

/** As variáveis de cor (`--fx-*` das peças e `--fg-ilha*` da tela de jogo) de uma cor de ilha. */
export function variaveisDaIlha({ cor, degrau, clara, linha }: CorDeIlha): CSSProperties {
  return {
    '--fx-cor': cor,
    '--fx-degrau': degrau,
    '--fg-ilha': cor,
    '--fg-ilha-escura': degrau,
    '--fg-ilha-clara': clara,
    '--fg-ilha-linha': linha,
  } as CSSProperties
}
