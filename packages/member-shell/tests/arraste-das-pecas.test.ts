import { describe, expect, test } from 'bun:test'
import {
  type Caixa,
  deslocar,
  escolherLugar,
  juntar,
} from '../src/components/activity-library/games/arraste'

const caixa = (left: number, top: number, width = 80, height = 80): Caixa => ({
  left,
  top,
  width,
  height,
})
const lugares = [
  { valor: 'a', caixa: caixa(200, 0) },
  { valor: 'b', caixa: caixa(320, 0) },
]
const origem = caixa(0, 300)

/** Solta a peça com o canto em (x, y), pega pelo ponto `pega` (0 a 1 da largura e da altura). */
function soltar(x: number, y: number, pega: readonly [number, number], onde = lugares) {
  const peca = deslocar(origem, x - origem.left, y - origem.top)
  const dedo = { x: x + peca.width * pega[0], y: y + peca.height * pega[1] }
  return escolherLugar({ peca, origem, dedo, lugares: onde })?.valor ?? null
}

describe('o lugar em que a peça cai', () => {
  test('é o da peça, não importa por onde a criança a pegou', () => {
    for (const pega of [
      [0.5, 0.5],
      [0.05, 0.05],
      [0.95, 0.95],
      [0.1, 0.9],
    ] as const) {
      expect(soltar(205, 8, pega)).toBe('a')
      expect(soltar(315, -10, pega)).toBe('b')
    }
  })

  test('solta perto, ela vai para o lugar mais próximo; longe, não cai em lugar nenhum', () => {
    expect(soltar(200, 100, [0.5, 0.95])).toBe('a')
    expect(soltar(420, 0, [0.95, 0.5])).toBe('b')
    expect(soltar(200, 160, [0.5, 0.5])).toBeNull()
  })

  test('mexer um pouquinho na peça não a leva para o vizinho', () => {
    const casa = { valor: 'vizinho', caixa: caixa(90, 300) }
    const peca = deslocar(origem, 12, 0)
    expect(escolherLugar({ peca, origem, dedo: { x: 60, y: 340 }, lugares: [casa] })).toBeNull()
  })

  test('a mesa em volta só vale quando a peça não está em nenhum lugar dela', () => {
    const comMesa = [...lugares, { valor: 'mesa', caixa: caixa(180, -40, 400, 400) }]
    expect(soltar(205, 8, [0.5, 0.5], comMesa)).toBe('a')
    expect(soltar(300, 200, [0.5, 0.5], comMesa)).toBe('mesa')
  })

  test('juntar mede a caixa de várias partes', () => {
    expect(juntar([caixa(0, 0), caixa(100, 50)])).toEqual(caixa(0, 0, 180, 130))
  })
})
