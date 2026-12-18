import { expect, test } from 'bun:test'
import { M } from '../src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { calcV } from '../src/components/activity-library/games/construtor-financeira/visionario-intermediario'

test('A impressão muda de preço no pedido inteiro a partir de 60 exemplares', () => {
  expect(calcV([55, 10, 50]).cost).toBe(390)
  expect(calcV([60, 10, 50]).cost).toBe(330)
  expect(calcV([40, 10, 50], 10).net).toBe(100)
  expect(calcV([60, 10, 50], 10).net).toBe(70)
  expect(M(1000 * 1.005 ** 2)).toBe('R$ 1.010,03')
})
test('Feira de livros respeita caixa, preço, meta e estoque nas 18.876 simulações', () => {
  let total = 0
  for (let q = 30; q <= 80; q += 5)
    for (let p = 7; p <= 12; p++)
      for (let d = 30; d <= 80; d += 5)
        for (let lost = 0; lost <= 25; lost++) {
          const result = calcV([q, p, d], lost)
          const sold = Math.min(q, d - lost)
          const cost = (6000 + q * (q > 55 ? 450 : 600)) / 100
          expect([
            result.cost,
            result.net,
            result.rest,
            result.missed,
            result.min,
            result.issues.length === 0,
          ]).toEqual([
            cost,
            sold * p - cost,
            q - sold,
            d - lost - sold,
            Math.ceil((cost + 100) / p),
            cost <= 390 && p <= 10 && sold * p - cost >= 100,
          ])
          total++
        }
  expect(total).toBe(18876)
})
