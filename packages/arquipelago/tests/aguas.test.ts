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

import {
  alturaLocalDoParque,
  amostraDaAgua,
  estadoDeNado,
  LAGUINHO,
  perfilDaAgua,
  superficieDeNado,
} from '../src/aventura/aguas'
import { criarMovimento } from '../src/aventura/fisica/estado'
import { aplicarSalto } from '../src/aventura/fisica/intencao'
import { resolverNado } from '../src/aventura/fisica/nado'

test('as quatro superfícies usam a mesma altura no mundo e não arrastam quem parou', () => {
  for (const [tipo, x, z] of [
    ['rio', centroDoRio(149), 149],
    ['mar', 23, 234],
    ['lago', -92, -762],
    ['parque', LAGUINHO.x + 1, LAGUINHO.z - 2],
  ] as const) {
    const mov = criarMovimento()
    const user = { x, z, angle: 0, y: -5, vy: 0 }
    expect(perfilDaAgua(x, z)).toBe(tipo)
    for (let passo = 0; passo < 120; passo++) {
      const time = passo / 60
      const amostra = amostraDaAgua(tipo, x, z, time, -6)
      const { flutuar } = superficieDeNado(x, z, time, false)
      expect(flutuar).toBeCloseTo(amostra.altura - 0.82, 8)
      if (tipo === 'parque')
        expect(amostra.altura).toBeCloseTo(LAGUINHO.piso + alturaLocalDoParque(1, -2, time), 8)
      if (tipo === 'rio') expect(amostra.corrente.z).toBeGreaterThan(0)
      user.vy = -0.1
      resolverNado(mov, { user, time, opts: { reduce: false }, onDeck: () => false }, -6)
      expect(mov.nadando).toBeTrue()
      expect(user.y).toBeCloseTo(flutuar, 8)
    }
    expect([user.x, user.z]).toEqual([x, z])
  }
})
test('entrar e sair da água rasa e profunda têm limiares distintos', () => {
  for (const anterior of [true, false]) {
    expect(estadoDeNado(-0.05, 0, anterior, false).dentro).toBe(anterior)
    expect(estadoDeNado(-0.6, 0, true, anterior).fundo).toBe(anterior)
  }
})
test('o vento da oficina age pelo tempo do salto e não reaparece no próximo', () => {
  const mov = criarMovimento()
  const user = { x: 0, y: 1, z: 0, vy: 0, angle: 0 }
  mov.salto = { vx: 3, vz: 1, tempo: 0, aceleracao: -2 }
  for (let i = 0; i < 60; i++) {
    aplicarSalto(mov, 1 / 60, { user })
    expect(mov.velocity.x).toBeCloseTo(3 - (2 * i) / 60, 8)
    expect(mov.velocity.z).toBe(1)
  }
  mov.salto = { vx: 3, vz: 1, tempo: 0 }
  aplicarSalto(mov, 1 / 60, { user })
  expect(mov.velocity.x).toBe(3)
})
