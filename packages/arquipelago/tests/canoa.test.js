import { expect, test } from 'bun:test'
import { Group, PerspectiveCamera, Scene } from 'three'
import { leito, navegavel, nivel, passeio, rio, sobrePassarela } from '../src/aventura/aguas'
import { criarCanoa } from '../src/aventura/canoa'
import { ARQUIPELAGO, alturaDoTerritorio } from '../src/sistemas/geografia-do-arquipelago'

const land = (x, z) => leito(x, z, alturaDoTerritorio(ARQUIPELAGO[0], x, z))
function simular(i, reduzir = false) {
  const cam = new PerspectiveCamera(47, 1, 0.09, 480)
  const hero = new Group()
  const canoa = criarCanoa({
    scene: new Scene(),
    shape: () => new Group(),
    land,
    enquadrar: () => {},
  })
  const ride = canoa.iniciar(i, reduzir)
  const u = passeio(i, ride.fase)
  const avisos = []
  let t = 0
  function passo(dt = 1 / 60, io = {}, joy = [0, 0]) {
    t += dt
    const { x, z } = u
    canoa.atualizar({
      u,
      hero,
      cam,
      ride,
      t,
      dt,
      reduzir,
      io,
      joy,
      aviso: (texto) => avisos.push(texto),
    })
    return Math.hypot(u.x - x, u.z - z)
  }
  return { ride, u, cam, hero, canoa, avisos, passo }
}
for (const [i, nome] of ['mar', 'lago', 'rio'].entries()) {
  test(nome + ' · uma volta completa em segurança, inclusive nas curvas e sob a passarela', () => {
    const { u, cam, hero, canoa, passo } = simular(i)
    let sob = false
    for (let k = 0; k < 960; k++) {
      cam.aspect = [0.48, 1, 2.12][k % 3]
      const dt = [1 / 60, 1 / 30, 1 / 8][k % 3]
      expect(passo(dt)).toBeLessThanOrEqual(dt * 8.5)
      expect(navegavel(u.x, u.z, i, land)).toBe(true)
      expect(Math.abs(u.y - nivel(u.x, u.z))).toBeLessThan(0.12)
      expect(hero.position.distanceTo(canoa.casco.position)).toBeCloseTo(0.989, 2)
      expect(cam.position.y).toBeGreaterThan(u.y + 1)
      if (sobrePassarela(u.x, u.z)) sob = true
    }
    expect(sob).toBe(i === 2)
  })
  test(nome + ' · o guia retoma a partir do remo sem salto de posição', () => {
    const { u, ride, passo } = simular(i, true)
    for (let j = 0; j < 180; j++) passo(1 / 60, { w: 1 })
    const origem = passeio(i, ride.fase)
    expect(Math.hypot(u.x - origem.x, u.z - origem.z)).toBeGreaterThan(3)
    ride.guiado = true
    for (let j = 0; j < 400 && ride.volta.length; j++) {
      expect(passo()).toBeLessThan(0.09)
      expect(navegavel(u.x, u.z, i, land)).toBe(true)
    }
    expect(ride.volta).toHaveLength(0)
    expect(u.x).toBeCloseTo(origem.x, 4)
    expect(u.z).toBeCloseTo(origem.z, 4)
    expect(passo()).toBeLessThan(0.14)
  })
  test(nome + ' · remo por toque e teclado, bloqueio e saída do obstáculo', () => {
    const a = simular(i, true),
      b = simular(i, true)
    for (let j = 0; j < 1100 && !a.ride.bloqueado; j++) {
      a.passo(1 / 30, { d: 1 })
      b.passo(1 / 30, {}, [1, 0])
    }
    expect(a.ride.bloqueado).toBe(true)
    expect(b.u).toEqual(a.u)
    expect(a.avisos).toHaveLength(1)
    const x = a.u.x
    for (let j = 0; j < 90; j++) a.passo(1 / 60, { a: 1 })
    expect(a.u.x).toBeLessThan(x - 3)
    expect(a.ride.bloqueado).toBe(false)
    expect(a.canoa.casco.rotation.z).toBe(0)
    expect(a.canoa.casco.rotation.x).toBe(0)
  })
}
test('A passarela acompanha o ângulo do tablado e reserva espaço junto ao corrimão', () => {
  expect(sobrePassarela(rio.x, rio.z)).toBe(true)
  expect(sobrePassarela(-32, 190)).toBe(true)
  expect(sobrePassarela(-32, 186)).toBe(false)
  expect(sobrePassarela(-52, 188, -0.4)).toBe(false)
  expect(sobrePassarela(-29, 191)).toBe(false)
})

import { trajetoLivre } from '../src/aventura/fisica/casco'
import { caminhoDeVolta, iniciar, passoManual } from '../src/aventura/fisica/remar'

test('o passo manual e a volta não alteram o estado nem consomem a trilha de origem', () => {
  const origem = Object.freeze(passeio(0, 0))
  const volta = Object.freeze(
    [
      { x: origem.x - 2, z: origem.z },
      { x: origem.x - 1, z: origem.z },
    ].map(Object.freeze),
  )
  const barco = Object.freeze({ ...iniciar(0, true), volta })
  const proximo = passoManual(barco, origem, 1 / 60, 1, 0, true, land)
  expect(proximo.vel).toBeGreaterThan(0)
  expect(proximo).toEqual(passoManual(barco, origem, 1 / 60, 1, 0, true, land))
  const retorno = caminhoDeVolta(barco, origem, 0.3)
  expect(retorno.restantes).toBe(1)
  expect(retorno.x).toBeCloseTo(origem.x - 1.5)
  expect(trajetoLivre(origem, Infinity, origem.z, 0, land)).toBeFalse()
})
