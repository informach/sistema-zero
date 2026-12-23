import type { PistasForma, PistasPista } from '@sistemazero/core/activity-games/explorador/a3'
import type { Traco } from './a3-comum'

// Mesmos desenhos e medidas na atividade e nos dois planos de convite do EdiSVG.
const marrom = '#8a4b2d',
  roxo = '#5823c8'
export const CAIXA: readonly Traco[] = [
  ['M58 349Q23 340 63 324H560Q600 336 554 349Z', '#ded4f5'],
  ['M57 84L100 24H498L547 84Z', '#ffe4a2', marrom, 7],
  ['M56 83L10 43L59 274H545L594 43L548 83Z', '#f8bb68', marrom, 7],
  ['M56 81H548V334H56Z', '#e19d54', marrom, 8],
  ['M87 111H517V302H87Z', '#fff1ce'],
  ['M57 82L87 111V302L57 316ZM547 82L517 111V302L547 316Z', '#c27b44'],
  ['M56 316H548V346H56Z', '#fabe68', marrom, 7],
  ['M268 320H336V342H268Z', '#ffe4a2'],
  ['M110 54H473M80 330H210', 'none', '#fff0c6', 7],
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
