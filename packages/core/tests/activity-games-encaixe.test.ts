import { describe, expect, test } from 'bun:test'
import {
  type FaiscaCell,
  faiscaCantoMaisPerto,
  faiscaCantoPelaCasa,
} from '../src/activity-games/geometry'

/** O quadrado 2 × 2 de "Duas peças, um quadrado": o L azul e a casinha amarela. */
const L: readonly FaiscaCell[] = [
  [0, 0],
  [0, 1],
  [1, 1],
]
const UM: readonly FaiscaCell[] = [[0, 0]]
const chave = ([x, y]: FaiscaCell) => `${x},${y}`
const cabeCom =
  (cells: readonly FaiscaCell[], ocupadas: ReadonlySet<string>) => (x: number, y: number) =>
    cells.every(([cx, cy]) => {
      const [px, py] = [x + cx, y + cy]
      return px >= 0 && py >= 0 && px < 2 && py < 2 && !ocupadas.has(chave([px, py]))
    })
const cobre = (cells: readonly FaiscaCell[], [x, y]: FaiscaCell) =>
  cells.map(([cx, cy]) => chave([x + cx, y + cy]))

describe('o canto da peça na malha', () => {
  test('a ordem das peças não importa: L primeiro ou casinha primeiro', () => {
    const l = faiscaCantoMaisPerto(0.3, -0.3, cabeCom(L, new Set()))
    expect(l).toEqual([0, 0])
    expect(faiscaCantoMaisPerto(0.7, 0.3, cabeCom(UM, new Set(cobre(L, l))))).toEqual([1, 0])

    const um = faiscaCantoMaisPerto(1.2, 0.2, cabeCom(UM, new Set()))
    expect(um).toEqual([1, 0])
    expect(faiscaCantoMaisPerto(0.4, 0.4, cabeCom(L, new Set(cobre(UM, um))))).toEqual([0, 0])
  })

  test('sem lugar por perto fica a casa de baixo da peça, e o erro continua aparecendo', () => {
    const cheio = cabeCom(UM, new Set(['0,0', '1,0', '0,1', '1,1']))
    expect(faiscaCantoMaisPerto(0.1, 0.9, cheio)).toEqual([0, 1])
    expect(faiscaCantoMaisPerto(3.1, 0, cabeCom(UM, new Set()))).toEqual([3, 0])
  })

  test('o toque cobre a casa tocada', () => {
    const cabe = cabeCom(L, new Set())
    for (const casa of [
      [0, 0],
      [0, 1],
      [1, 1],
    ] as const)
      expect(cobre(L, faiscaCantoPelaCasa(L, casa, cabe))).toContain(chave(casa))
    expect(faiscaCantoPelaCasa(L, [1, 1], cabe)).toEqual([0, 0])
  })
})
