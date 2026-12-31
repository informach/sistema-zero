import { expect, test } from 'bun:test'
import { Matrix4 } from 'three'
import { criarPoseDoCorpo, pesoVisual } from '../src/personagem/pose-do-corpo'

test('pose de cada montagem é independente e converte o ponto local uma vez', () => {
  const a = criarPoseDoCorpo(),
    b = criarPoseDoCorpo()
  a.noMundo(a.corpoDesenhado.de, 2, new Matrix4().makeTranslation(1, 3, 4), {
    x: 20,
    y: 30,
    z: -700,
  })
  expect(a.corpoDesenhado.de).toEqual({ x: 21, y: 35, z: -696 })
  expect(b.corpoDesenhado.de).toEqual({ x: 0, y: 0, z: 0 })
  expect(a.centroDesenhado).not.toBe(b.centroDesenhado)
})
for (const peso of [6 / 60, 8 / 60, 10 / 60, 12 / 60, 0.15, 0.35]) {
  test('amortecimento da pose no tempo real preserva a resposta de 60 Hz para ' + peso, () => {
    expect(pesoVisual(peso, 0)).toBe(0)
    expect(pesoVisual(peso, 1 / 60)).toBeCloseTo(peso, 12)
    for (const hz of [30, 60, 90, 120, 144]) {
      let x = 0
      for (let i = 0; i < hz / 2; i++) x += (1 - x) * pesoVisual(peso, 1 / hz)
      expect(x).toBeCloseTo(1 - (1 - peso) ** 30, 12)
    }
  })
}
