import { expect, test } from 'bun:test'
import type { Passeio } from '../src/aventura/contratos'
import { fracaoDoQuadro } from '../src/aventura/interacoes'
import { atracoes } from '../src/aventura/passeios'
import {
  atravessar,
  avancarPasseio,
  faseCapi,
  pousou,
  resultadoPista,
} from '../src/aventura/regras/atividades'
import { relogio } from '../src/aventura/simulacao'

function passeio(type: string, cansado = false): Passeio {
  return { type, t: 0, fracao: 0, indice: 0, lento: false, cansado, tipoParque: true }
}
function simular(hz: number) {
  const r = relogio()
  const u = { x: 0, y: 0, z: 12, angle: 0, vy: 0 }
  const torre = passeio('escada', true)
  const atividade = { ...passeio('roda'), atracao: atracoes[0]! }
  const capi = {
    t: 0,
    pts: [
      [0, 0],
      [0, 1],
      [1, 2],
    ],
    error: 0 as const,
  }
  const fins: Record<string, number> = {}
  for (let i = 0; i < hz * 60; i++)
    r.avancar(1 / hz, (dt) => {
      const t = r.tick * dt
      if (!fins.capi && faseCapi(capi, t, false) === 1) fins.capi = r.tick
      if (!fins.ponte && atravessar(u, t, false, 12, -640, () => 2)) fins.ponte = r.tick
      if (!fins.torre && avancarPasseio(torre, t, dt, false) === 'torre') fins.torre = r.tick
      if (!fins.parque && avancarPasseio(atividade, t, dt, false) === 'desembarcar')
        fins.parque = r.tick
    })
  return { u, fins }
}
test('a ponte, a Capi, o parque e a torre terminam no mesmo passo sem desenhar', () => {
  const base = simular(60)
  expect(base.u.z).toBe(-640)
  expect(base.fins).toEqual({
    capi: 112,
    ponte: 390,
    torre: 285,
    parque: Math.round(atracoes[0]!.segundos * 60),
  })
  for (const hz of [30, 90, 120, 144]) expect(simular(hz)).toEqual(base)
})
test('torre, mirante e travessia com menos movimento', () => {
  const u = { x: 0, y: 0, z: 12, angle: 0, vy: 0 }
  expect(atravessar(u, 0, true, 12, -640, () => 2)).toBe(true)
  expect(u.y).toBeCloseTo(2.06)
  expect(avancarPasseio(passeio('escada'), 0, 1 / 60, true)).toBe('torre')
  expect(avancarPasseio(passeio('mirante'), 30, 1 / 60, true)).toBe('continuar')
})
test('a pista exige apoio e só substitui o recorde em prova cronometrada mais rápida', () => {
  const p = { x: 0, y: 0, z: 0 }
  expect(pousou(p, p, false)).toBe(false)
  expect(pousou(p, p, true)).toBe(true)
  expect(pousou(p, { ...p, y: 0.43 }, true)).toBe(false)
  expect(pousou(p, { ...p, x: 1.68 }, true)).toBe(false)
  expect(resultadoPista(1.35, 1800, true)).toEqual({ ms: 1350, recorde: 1350 })
  expect(resultadoPista(1.35, 900, true).recorde).toBe(900)
  expect(resultadoPista(1.35, 1800, false).recorde).toBe(1800)
})

test('a 120 Hz a pose do passeio avança também entre os passos de 60 Hz', () => {
  for (const atracao of atracoes) {
    const p = { ...passeio(atracao.id), atracao }
    const r = relogio()
    let anterior = 0
    for (let i = 1; i <= 120; i++) {
      const alpha = r.avancar(1 / 120, (dt) => {
        avancarPasseio(p, i / 120, dt, false)
      })
      const f = fracaoDoQuadro(p, alpha)
      if (i > 2) expect(f - anterior).toBeCloseTo(1 / (120 * atracao.segundos), 8)
      anterior = f
    }
  }
})
