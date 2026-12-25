import { expect, test } from 'bun:test'
import { type PensaBoardNode, pensaBoardNode } from '@sistemazero/core/pensa'
import {
  caixasDoQuadro,
  fimDoQuadro,
  LARGURA_DO_CARTAO,
  linhaEntre,
  noQuadro,
  vistaDosTracos,
} from './geometria'

const grupo = pensaBoardNode('group', 100, 100)
const dentro: PensaBoardNode = { ...pensaBoardNode('text', 400, 300), groupId: grupo.id }

test('o grupo cresce até caber a ideia dele, e leva a ideia quando é arrastado', () => {
  const alturas = new Map([[dentro.id, 80]])
  const paradas = caixasDoQuadro([grupo, dentro], alturas, null)
  const caixa = paradas.get(grupo.id)!
  expect(caixa.x).toBe(100)
  expect(caixa.x + caixa.largura).toBeGreaterThan(400 + LARGURA_DO_CARTAO)
  expect(caixa.y + caixa.altura).toBeGreaterThan(380)
  const levadas = caixasDoQuadro([grupo, dentro], alturas, { id: grupo.id, dx: 50, dy: -20 })
  expect(levadas.get(dentro.id)).toMatchObject({ x: 450, y: 280 })
  expect(levadas.get(grupo.id)).toMatchObject({ x: 150, y: 80, largura: caixa.largura })
})

test('a ligação vai de borda a borda, com a palavra no meio, mesmo com os cartões encostados', () => {
  const de = { x: 0, y: 0, largura: 100, altura: 50 }
  const longe = linhaEntre(de, { x: 300, y: 0, largura: 100, altura: 50 })
  expect(longe.inicio).toEqual({ x: 105, y: 25 })
  expect(longe.fim).toEqual({ x: 295, y: 25 })
  expect(longe.meio).toEqual({ x: 200, y: 25 })
  for (const outra of [de, { ...de, x: 20 }]) {
    const { inicio, fim } = linhaEntre(de, outra)
    expect([inicio.x, inicio.y, fim.x, fim.y].every(Number.isFinite)).toBe(true)
  }
})

test('nada sai do quadro, e um desenho mostra só o pedaço do papel que ele usa', () => {
  expect(noQuadro(-30, 9999)).toEqual({ x: 0, y: 3820 })
  const desenho: PensaBoardNode = {
    ...pensaBoardNode('drawing', 0, 0),
    strokes: [
      [
        { x: 100, y: 200 },
        { x: 160, y: 260 },
      ],
    ],
  }
  expect(vistaDosTracos(desenho)).toBe('92 192 76 76')
  const caixas = caixasDoQuadro([desenho], new Map(), null)
  expect(caixas.get(desenho.id)).toEqual({ x: 92, y: 192, largura: 76, altura: 76 })
  expect(fimDoQuadro({ nodes: [desenho] }, caixas)).toEqual({ x: 216, y: 316 })
})
