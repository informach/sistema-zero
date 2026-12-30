import { expect, test } from 'bun:test'
import {
  centroDoRio,
  dentroDaBoia,
  LAGO,
  leito,
  MAR,
  margemDoLago,
  navegavel,
  nivel,
  onda,
  passeio,
  praia,
  trecho,
} from '../src/aventura/aguas'
import { ARQUIPELAGO, alturaDoTerritorio } from '../src/sistemas/geografia-do-arquipelago'

function altura(x: number, z: number) {
  return leito(x, z, alturaDoTerritorio(ARQUIPELAGO[0]!, x, z))
}

test('As três rotas guiadas têm profundidade para assumir o remo durante todo o passeio', () => {
  for (const tipo of [0, 1, 2]) {
    for (let passo = 0; passo < 1200; passo++) {
      const { x, z } = passeio(tipo, passo / 20)
      expect(navegavel(x, z, tipo, altura)).toBe(true)
      expect(nivel(x, z)).toBe(tipo === 1 ? LAGO : MAR)
    }
  }
})
test('As margens de entrada ficam secas e descem até a zona de nado', () => {
  expect(altura(praia.x, praia.z)).toBeGreaterThan(MAR)
  expect(altura(praia.x, 234)).toBeLessThan(MAR - 1)
  expect(leito(margemDoLago.x, margemDoLago.z, 14)).toBeGreaterThan(LAGO)
  expect(leito(margemDoLago.x, -750, 14)).toBeLessThan(LAGO - 1)
  expect(altura(-34, 149)).toBeGreaterThan(MAR)
  expect(altura(centroDoRio(149), 149)).toBeLessThan(MAR - 1)
  expect(trecho(centroDoRio(149), 149)).toBe(2)
  expect(trecho(-92, -762)).toBe(1)
  expect(trecho(23, 234)).toBe(0)
})
test('A canoa respeita a terra, o navio e as margens do lago', () => {
  expect(navegavel(11, 261, 0, altura)).toBe(false)
  expect(navegavel(-92, -784, 1, altura)).toBe(false)
  expect(navegavel(-34, 149, 2, altura)).toBe(false)
  expect(navegavel(-52, 186, 2, altura)).toBe(true)
})
test('Nadar não permite passar de ilha sem a ponte', () => {
  for (let x = -325; x <= 325; x++) {
    expect(dentroDaBoia(x, -323, 0)).toBe(false)
    expect(dentroDaBoia(x, -323, 1)).toBe(false)
  }
})
test('A ondulação do lago é menor e a animação pode ser congelada', () => {
  expect(onda(10, 20, 2, true)).toBeCloseTo(onda(10, 20, 2) * 0.48)
  expect(onda(10, 20, 2)).not.toBe(onda(10, 20, 0))
  for (let i = 0; i < 500; i++) expect(Math.abs(onda(20, 70, i))).toBeLessThan(0.114)
})
