import type { PistasForma, PistasPista } from '@sistemazero/core/activity-games/explorador/a3'
import type { Traco } from './a3-comum'

// Mesmos desenhos e medidas na atividade e nos dois planos de convite do EdiSVG.
const marrom = '#8a4b2d',
  roxo = '#5823c8'
export const CAIXA: readonly Traco[] = [
  ['M57 354Q11 354 13 339Q15 326 75 326H536Q595 326 591 341Q589 354 548 354Z', '#ded4f5'],
  [
    'M44 298L78 36Q80 26 91 26H513Q524 26 526 36L560 298V337Q560 348 549 348H55Q44 348 44 337Z',
    '#ffcc78',
    marrom,
    8,
  ],
  ['M92 42H512L545 298H59Z', '#e39849'],
  ['M92 42H512L491 116H113Z', '#b06234'],
  ['M113 116H491L514 298H90Z', '#fff1ce'],
  ['M113 116H491L495 148L478 132H126L109 148Z', '#f9dca6'],
  ['M92 42L113 116L90 298M512 42L491 116L514 298', 'none', '#a4532b', 5],
  ['M59 298L92 42H512L545 298', 'none', '#99512a', 6],
  ['M44 298H560V337Q560 348 549 348H55Q44 348 44 337Z', '#f6a34b', marrom, 8],
  ['M48 302H556V314H48Z', '#ffc769'],
  ['M261 302H343V344H261Z', '#ffe4a2'],
  ['M261 302H343V314H261Z', '#fff3c7'],
  ['M63 308H176M94 34H510', 'none', '#fff0c6', 6],
]
export const CARTAO: Record<PistasPista, readonly Traco[]> = {
  dentro: [
    ['M14 46L26 30H74L86 46V87H14Z', '#ffd081', marrom, 5],
    ['M14 46L4 60H96L86 46Z', '#ffdc98', marrom, 5],
    ['M16 46H84L72 59H28Z', '#ab6639'],
    ['M17 60H83V84H17Z', '#ffc370'],
    ['M42 60H58V84H42Z', '#fff0c6'],
    ['M50 6V47M36 34L50 48L64 34', 'none', 'white', 16],
    ['M50 6V47M36 34L50 48L64 34', 'none', roxo, 9],
  ],
  tres_lados: [
    ['M22 21V79M50 21V79M78 21V79', 'none', roxo, 11],
    ['M22 21v.1M50 21v.1M78 21v.1M22 79v.1M50 79v.1M78 79v.1', 'none', '#9666ff', 15],
  ],
}
export const FORMA: Record<
  PistasForma,
  { tracos: readonly Traco[]; lados: readonly (readonly [number, number, number, number])[] }
> = {
  triangulo: {
    tracos: [
      ['M50 10L92 86H8Z', '#ff963e', '#bd5012', 5],
      ['M40 42L50 24L66 53', 'none', '#ffd78a', 5],
      ['M17 80H83L78 71H22Z', '#ee7420'],
    ],
    lados: [
      [50, 10, 92, 86],
      [92, 86, 8, 86],
      [8, 86, 50, 10],
    ],
  },
  quadrado: {
    tracos: [
      ['M14 14H86V86H14Z', '#3789fa', '#1246ad', 5],
      ['M22 43V22H67', 'none', '#98deff', 5],
      ['M17 80L28 71H71L83 58V83H17Z', '#2367da'],
    ],
    lados: [
      [14, 14, 86, 14],
      [86, 14, 86, 86],
      [86, 86, 14, 86],
      [14, 86, 14, 14],
    ],
  },
  circulo: {
    tracos: [
      ['M10 50a40 40 0 1 0 80 0a40 40 0 1 0-80 0z', '#ff7bb2', '#c8246f', 5],
      ['M23 39Q30 21 51 21', 'none', '#ffd5ec', 6],
      ['M21 69Q65 88 85 43Q89 70 63 83Q38 93 21 69', '#ed4a91'],
    ],
    lados: [],
  },
}
export function posicaoPista(n: number, i: number) {
  return { x: n === 1 ? 440 : 290 + i * 330, w: n === 1 ? 320 : 290 }
}
export function posicoesPecas<T extends { dentro?: boolean }>(pecas: readonly T[], caixa: boolean) {
  let dentro = 0,
    fora = 0
  return pecas.map((peca, i) => {
    if (!caixa) {
      const n = pecas.length
      const w = n <= 3 ? 264 : 180
      const gap = Math.min(100, (1080 - n * w) / Math.max(1, n - 1))
      return { peca, x: 600 - (n * w + (n - 1) * gap) / 2 + i * (w + gap), y: 318, w }
    }
    return { peca, x: peca.dentro ? 135 + dentro++ * 218 : 703 + fora++ * 240, y: 422, w: 190 }
  })
}
