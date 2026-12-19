import { expect, test } from 'bun:test'
import { visionarioAdvancedCatalogue } from '@sistemazero/core/activity-games/catalog-visionario'
import { calculateAdvanced } from '../src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  calculateFilm,
  filmCash,
  investigationIndex,
} from '../src/components/activity-library/games/construtor-financeira/visionario-avancado'
import practice from '../src/components/activity-library/games/construtor-financeira/visionario-avancado-pratica.json'

test('Os 48 testes correspondem ao avaliador e cada questão extra tem seu próprio enunciado', () => {
  expect(visionarioAdvancedCatalogue).toHaveLength(48)
  expect(new Set(practice.quizVA.map(([q]) => q)).size).toBe(48)
  expect(Object.keys(practice.fontesVA)).toHaveLength(20)
  for (const { number, rounds } of visionarioAdvancedCatalogue) {
    expect(investigationIndex(number)).toBe(rounds[2].solution.investigation)
  }
})
test('O orçamento do Visionário usa os valores do caso na estrela correta', () => {
  expect(calculateAdvanced(4, 0, 510, 515, true)[0]).toBe('Saldo final · -R$ 5')
  expect(calculateAdvanced(4, 1, 520, 530, true)[0]).toBe('Saldo final · -R$ 10')
  expect(calculateAdvanced(4, 1, 270, 280)[0]).toBe('Saldo final · -R$ 10')
})
test('A receita pode chegar tarde mesmo quando a reserva está coberta', () => {
  const v = [100, 10, 90]
  const a = calculateFilm(v, 21, true)
  expect(a.net).toBe(152)
  expect(a.short).toBe(100)
  expect(a.issues).toHaveLength(1)
  expect(filmCash(v, a, true).final).toBe(452)
  expect(calculateFilm(v, 22).net).toBe(144)
})
test('Ocupação, caixa e limite de desistências nas duas salas', () => {
  for (const cap of [60, 100])
    for (let price = 6; price <= 12; price++)
      for (let demand = 40; demand <= 120; demand += 5) {
        const v = [cap, price, demand],
          rent = cap === 60 ? 260 : 400
        const { possible, limit } = filmCash(v, calculateFilm(v), false)
        if (possible) {
          expect(calculateFilm(v, limit).net).toBeGreaterThanOrEqual(150)
          expect(calculateFilm(v, limit + 1).net).toBeLessThan(150)
        }
        for (let loss = 0; loss <= 120; loss++)
          for (const late of [false, true]) {
            const a = calculateFilm(v, loss, late),
              c = filmCash(v, a, late)
            const people = Math.min(cap, Math.max(0, demand - loss)),
              net = people * (price - 2) - rent,
              available = 300 + (late ? 0 : people * price) - rent
            expect([
              a.people,
              a.waiting,
              a.net,
              c.available,
              c.final,
              a.issues.length === 0,
            ]).toEqual([
              people,
              Math.max(0, demand - loss - cap),
              net,
              available,
              300 + net,
              net >= 150 && price <= 10 && available >= 0,
            ])
          }
      }
})
