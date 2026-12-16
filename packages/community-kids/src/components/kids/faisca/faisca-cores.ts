import type { FaiscaGameMechanic } from '@sistemazero/core/activity-games'
import type { CSSProperties } from 'react'

/**
 * As cores das ilhas, dos mapas aprovados das duas bibliotecas (Básico e Intermediário): Ilha 1
 * azul, Ilha 2 verde, Ilha 3 roxa e o Desafio 3D (a parada dos cubos) em azul-marinho. A mesma ilha
 * tem a mesma cor no mapa e na tela do jogo. `clara` é o fundo da tela de jogo e `linha`, as bordas.
 */
export type CorDeIlha = Readonly<{ cor: string; degrau: string; clara: string; linha: string }>
export const COR_DA_ILHA: Readonly<Record<1 | 2 | 3 | 'desafio', CorDeIlha>> = {
  1: { cor: '#1b5cf3', degrau: '#1343b8', clara: '#dbe6ff', linha: '#a9cdf0' },
  // O verde da proposta (#0f9a55) um tom mais fundo: o texto branco miúdo da pílula pede 4,5:1.
  2: { cor: '#0d874b', degrau: '#0a6e3c', clara: '#d5f2e1', linha: '#9fd8b8' },
  3: { cor: '#6d3bf5', degrau: '#4b22c9', clara: '#e5e0f7', linha: '#c8bdf0' },
  desafio: { cor: '#0f1a33', degrau: '#000000', clara: '#d6deea', linha: '#9fb3c8' },
}

/**
 * As cores dos 5 acampamentos do Explorador (canvas do Explorador Básico): A azul, B verde, C roxo,
 * D laranja e E vinho. Mesmo formato das ilhas da Faísca.
 */
export const COR_DO_ACAMPAMENTO: Readonly<Record<1 | 2 | 3 | 4 | 5, CorDeIlha>> = {
  1: { cor: '#1b5cf3', degrau: '#1343b8', clara: '#dde7fb', linha: '#a9c0f0' },
  2: { cor: '#0b7a54', degrau: '#075c3f', clara: '#d9efe4', linha: '#9cd1b5' },
  3: { cor: '#6d3bf5', degrau: '#4b22c9', clara: '#e6e0f8', linha: '#c0b2ee' },
  4: { cor: '#c2410c', degrau: '#8f2f08', clara: '#fbe6d8', linha: '#eab08d' },
  5: { cor: '#a3195b', degrau: '#741040', clara: '#f7deea', linha: '#e0a0bf' },
}

/**
 * A cor de uma parada: a da ilha, ou a do Desafio 3D na parada dos cubos. No Explorador, a do
 * acampamento.
 */
export function faiscaCorDaParada(
  island: 1 | 2 | 3 | 4 | 5,
  mechanic: FaiscaGameMechanic | null,
  perfil: 'faisca' | 'explorador' = 'faisca',
): CorDeIlha {
  if (perfil === 'explorador') return COR_DO_ACAMPAMENTO[island]
  if (mechanic === 'cubos3d') return COR_DA_ILHA.desafio
  return island === 4 || island === 5 ? COR_DA_ILHA.desafio : COR_DA_ILHA[island]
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
