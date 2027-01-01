import { expect, test } from 'bun:test'
import { comparar } from '../playground/comparar-desempenho.mjs'
import { percentis } from '../playground/medir-aventura.mjs'

const medida = (ms) => ({
  tela: [640, 420, 1],
  meta: 60,
  dispositivo: 'SwiftShader',
  qualidade: 'automatica',
  segundos: 90,
  aquecimento: 15,
  fria: 100,
  quente: 80,
  intervalo: percentis([ms]),
})

test('GPU sem consulta fica sem amostras e percentis usam a posição superior', () => {
  expect(percentis([null, undefined, NaN])).toEqual({ n: 0, p50: null, p95: null, p99: null })
  expect(percentis(Array.from({ length: 100 }, (_, i) => 100 - i))).toEqual({
    n: 100,
    p50: 50,
    p95: 95,
    p99: 99,
  })
})

test('a mediana pareada identifica aumento sustentado e separa pior caso e ruído', () => {
  const r = comparar([20, 20, 20, 21, 88].map((n) => [medida(16), medida(n)]))
  expect(r.software).toBeTrue()
  expect(r.p95).toMatchObject({ investigar: true, atual: 20, piorAtual: 88, excedeu: true })
  expect(r.p99.excedeu).toBeFalse()
  expect(r.primeiraMontagem.investigar).toBeFalse()
  expect(
    comparar([10, 20, 15, 10, 20].map((n) => [medida(n), medida(n * 1.1)])).p95.investigar,
  ).toBeFalse()
})
test('recusa misturar aparelhos, perfis de qualidade e versões no mesmo lado', () => {
  for (const mudanca of [
    { tela: [900, 500, 1] },
    { qualidade: 'fixa' },
    { versao: 'novo' },
    { meta: 30 },
  ]) {
    expect(() =>
      comparar([
        [medida(12), medida(12)],
        [medida(12), { ...medida(12), ...mudanca }],
      ]),
    ).toThrow()
  }
})
