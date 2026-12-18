import { describe, expect, test } from 'bun:test'
import { Vector3 } from 'three'
import { CORTE_FOLGA, corteMantem, planoDoCorte, semOLadoCortado } from './planoDoCorte'

const caixa = {
  min: [-2, 0, -1] as [number, number, number],
  max: [2, 3, 1] as [number, number, number],
}

describe('planoDoCorte', () => {
  test('sem medidas, não há plano', () => {
    expect(planoDoCorte(null, { eixo: 'x', t: 0.5, invertido: false })).toBeNull()
  })

  for (const [eixo, i] of [
    ['x', 0],
    ['y', 1],
    ['z', 2],
  ] as const) {
    test(`${eixo}: 0,5 corta no meio; sem inverter fica o lado do começo`, () => {
      const plano = planoDoCorte(caixa, { eixo, t: 0.5, invertido: false })!
      const meio = (caixa.min[i] + caixa.max[i]) / 2
      const ponto = (v: number) => {
        const p = new Vector3(0, 1.5, 0)
        p.setComponent(i, v)
        return p
      }
      expect(plano.normal.getComponent(i)).toBe(-1)
      expect(Math.abs(plano.distanceToPoint(ponto(meio)))).toBeLessThan(1e-9)
      expect(corteMantem(plano, ponto(caixa.min[i]))).toBe(true)
      expect(corteMantem(plano, ponto(caixa.max[i]))).toBe(false)
    })

    test(`${eixo}: invertido fica o lado do fim, com o plano no mesmo lugar`, () => {
      const plano = planoDoCorte(caixa, { eixo, t: 0.25, invertido: true })!
      const reto = planoDoCorte(caixa, { eixo, t: 0.25, invertido: false })!
      expect(plano.normal.getComponent(i)).toBe(1)
      expect(plano.constant).toBeCloseTo(-reto.constant, 12)
      const ponto = (v: number) => {
        const p = new Vector3()
        p.setComponent(i, v)
        return p
      }
      expect(corteMantem(plano, ponto(caixa.max[i]))).toBe(true)
      expect(corteMantem(plano, ponto(caixa.min[i]))).toBe(false)
    })

    test(`${eixo}: as pontas ficam fora do modelo, com a folga`, () => {
      const ponto = (v: number) => {
        const p = new Vector3()
        p.setComponent(i, v)
        return p
      }
      // t = 1 sem inverter: o modelo inteiro fica (a face do fim não é raspada).
      const tudo = planoDoCorte(caixa, { eixo, t: 1, invertido: false })!
      expect(corteMantem(tudo, ponto(caixa.max[i]))).toBe(true)
      expect(tudo.distanceToPoint(ponto(caixa.max[i]))).toBeCloseTo(CORTE_FOLGA, 12)
      // t = 0 sem inverter: nada fica.
      const nada = planoDoCorte(caixa, { eixo, t: 0, invertido: false })!
      expect(corteMantem(nada, ponto(caixa.min[i]))).toBe(false)
      // t = 0 invertido: tudo fica.
      const tudoInvertido = planoDoCorte(caixa, { eixo, t: 0, invertido: true })!
      expect(corteMantem(tudoInvertido, ponto(caixa.min[i]))).toBe(true)
    })
  }

  test('t fora de 0 a 1 vale a ponta; não finito vale o meio', () => {
    const alem = planoDoCorte(caixa, { eixo: 'x', t: 7, invertido: false })!
    const fim = planoDoCorte(caixa, { eixo: 'x', t: 1, invertido: false })!
    expect(alem.constant).toBe(fim.constant)
    const meio = planoDoCorte(caixa, { eixo: 'x', t: Number.NaN, invertido: false })!
    expect(meio.distanceToPoint(new Vector3(0, 0, 0))).toBeCloseTo(0, 12)
  })
})

describe('o toque com o corte', () => {
  test('o acerto do lado cortado sai; sem plano, nada sai', () => {
    const plano = planoDoCorte(caixa, { eixo: 'z', t: 0.5, invertido: false })
    const hits = [
      { id: 'frente', point: new Vector3(0, 1, 1) },
      { id: 'dentro', point: new Vector3(0, 1, -0.5) },
    ]
    expect(semOLadoCortado(hits, plano).map((hit) => hit.id)).toEqual(['dentro'])
    expect(semOLadoCortado(hits, null).map((hit) => hit.id)).toEqual(['frente', 'dentro'])
    expect(corteMantem(null, new Vector3(9, 9, 9))).toBe(true)
  })
})
