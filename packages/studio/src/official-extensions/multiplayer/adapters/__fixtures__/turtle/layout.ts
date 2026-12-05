/**
 * O quadro da partida de desenho do Turtle (MP-39): posições, orçamento e cores. Sem dependências
 * do Node, para a bancada do navegador usar os mesmos números das regras.
 */

type Point = readonly [number, number]

/** Onde fica cada coisa no quadro (unidades do kernel). */
export const TURTLE_LAYOUT = Object.freeze({
  turtles: {
    1: [-6, -4],
    2: [-2, -4],
    3: [2, -4],
    4: [6, -4],
  } as Readonly<Record<1 | 2 | 3 | 4, Point>>,
  targets: [
    { id: 20, at: [-6, 4] as Point },
    { id: 21, at: [0, 6] as Point },
    { id: 22, at: [6, 4] as Point },
  ],
  finish: { id: 30, at: [0, 9] as Point },
  /** Distância para marcar um alvo ou a chegada. */
  reach: 1,
})

/**
 * O orçamento do desenho da sessão: quantos pontos a partida guarda ao mesmo tempo. O teto vem do
 * kernel: o `limpar` tira um ponto por efeito, e um comando tem no máximo 32 efeitos.
 */
export const TURTLE_DRAWING_BUDGET = 32
/** As linhas de cada vaga começam em vaga × este número (a linha diz de quem é o traço). */
export const TURTLE_LINES_PER_PLAYER = 100_000

/** Índices de `kind` (ordem de `rules.entities`). */
export const TURTLE_KIND = Object.freeze({ turtle: 0, point: 1, target: 2, finish: 3 })

/** As cores da partida, pela ordem do campo `cor`. */
export const TURTLE_PALETTE = Object.freeze([
  '#ef4444',
  '#f59e0b',
  '#16a34a',
  '#2563eb',
  '#9333ea',
  '#111827',
])
