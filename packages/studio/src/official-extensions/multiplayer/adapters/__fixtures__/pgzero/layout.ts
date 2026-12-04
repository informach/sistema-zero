/**
 * O campo da partida do Pygame Zero (MP-40): posições, tamanhos e cores. Sem dependências do Node,
 * para a bancada do navegador usar os mesmos números das regras.
 *
 * Unidades do kernel, y para cima, origem no centro da tela (32 pixels por unidade: a tela de
 * 640 × 480 vai de −10 a 10 no x e de −7,5 a 7,5 no y).
 */

type Point = readonly [number, number]

export const PGZERO_LAYOUT = Object.freeze({
  ships: {
    1: [-6, 3],
    2: [6, 3],
    3: [-6, -3],
    4: [6, -3],
  } as Readonly<Record<1 | 2 | 3 | 4, Point>>,
  stars: [
    { id: 20, at: [-3, 5] as Point },
    { id: 21, at: [4, -4.5] as Point },
    { id: 22, at: [0, 6] as Point },
  ],
  hazard: { id: 60, at: [0, 0] as Point },
  /** As medidas declaradas dos colliders (unidades do kernel), nunca o tamanho de uma imagem. */
  shipHalf: [0.5, 0.375] as Point,
  starRadius: 0.4,
  hazardHalf: [0.75, 0.75] as Point,
  /** Quantas estrelas a família junta no modo cooperativo; quantas vencem no competitivo. */
  familyGoal: 6,
  winningStars: 2,
})

/** Índices de `kind` (ordem de `rules.entities`). */
export const PGZERO_KIND = Object.freeze({ ship: 0, star: 1, hazard: 2 })

/** Uma cor por vaga (com o padrão por vaga, a cor nunca é o único sinal). */
export const PGZERO_PALETTE = Object.freeze(['#ef4444', '#2563eb', '#16a34a', '#9333ea'])
