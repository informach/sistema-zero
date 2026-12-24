import { describe, expect, test } from 'bun:test'
import {
  FAISCA_DRAW_POINTS_MAX,
  FAISCA_DRAW_REACH,
  type FaiscaPoint,
  faiscaNearestItem,
} from '@sistemazero/core/activity-games'
import {
  ALCANCE_DO_DEDO,
  bichinhoPerto,
  crescerTraco,
  foiSoUmToque,
  type Traco,
} from '../src/components/activity-library/games/traco'

const itens = [
  { id: 'gato', x: 300, y: 160 },
  { id: 'gato-2', x: 420, y: 160 },
  { id: 'peixe', x: 100, y: 440 },
]
const tracar = (pontos: readonly FaiscaPoint[]) =>
  pontos.reduce<Traco>((traco, ponto) => crescerTraco(traco, ponto), [])

describe('a linha que a criança puxa', () => {
  test('pega o bichinho em cima dele, na beirada e um pouco fora', () => {
    for (const ponto of [
      [300, 160],
      [265, 125],
      [300, 160 + ALCANCE_DO_DEDO - 1],
    ] as const)
      expect(bichinhoPerto(ponto, itens)?.id).toBe('gato')
    expect(bichinhoPerto([700, 300], itens)).toBeNull()
  })

  test('entre dois vizinhos, vale o mais perto', () => {
    expect(bichinhoPerto([355, 160], itens)?.id).toBe('gato')
    expect(bichinhoPerto([365, 160], itens)?.id).toBe('gato-2')
  })

  test('o alcance do dedo cobre o da conferência do servidor', () => {
    expect(ALCANCE_DO_DEDO).toBeGreaterThan(FAISCA_DRAW_REACH)
    expect(faiscaNearestItem([300, 160], itens, FAISCA_DRAW_REACH)).toBe(0)
  })

  test('rápida, com dois avisos só, continua sendo linha', () => {
    const rapida = tracar([
      [300, 160],
      [100, 440],
    ])
    expect(rapida).toHaveLength(2)
    expect(foiSoUmToque(rapida)).toBe(false)
  })

  test('comprida, cabe no que o servidor guarda e vai até o dedo', () => {
    const pontos = Array.from(
      { length: 1500 },
      (_, i): FaiscaPoint => [i % 2 ? 900 : 100, 20 + Math.floor(i / 3)],
    )
    const comprida = tracar(pontos)
    expect(comprida.length).toBeLessThan(FAISCA_DRAW_POINTS_MAX)
    expect(comprida[0]).toEqual(pontos[0] as FaiscaPoint)
    expect(comprida.at(-1)).toEqual(pontos.at(-1) as FaiscaPoint)
  })

  test('o dedo que treme no lugar é toque', () => {
    expect(foiSoUmToque([])).toBe(true)
    expect(
      foiSoUmToque([
        [300, 160],
        [312, 170],
        [296, 150],
      ]),
    ).toBe(true)
    // Foi e voltou: a rodinha fechada não é toque.
    expect(
      foiSoUmToque([
        [300, 160],
        [420, 260],
        [301, 161],
      ]),
    ).toBe(false)
  })
})
