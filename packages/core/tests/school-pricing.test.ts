import { describe, expect, test } from 'bun:test'
import {
  formatSchoolCents,
  SCHOOL_IMPLANTATION_CENTS,
  SCHOOL_MAX_CHARGE_CENTS,
  SCHOOL_MAX_IMPLANTATION_CENTS,
  SCHOOL_MAX_UNIT_CENTS,
  SCHOOL_PRICE_BANDS,
  schoolMonthlyPrice,
  schoolMonthlyTotalRefusal,
  schoolPriceBandsRefusal,
} from '../src/school-pricing'

/** Sistema Zero Escola: preço por faixa de vagas, cada faixa com o seu preço (04/12/2026). */
describe('preço do plano da escola', () => {
  test('mínimo de 20 vagas, todas na primeira faixa', () => {
    const price = schoolMonthlyPrice(20)
    expect(price.totalCents).toBe(20 * 14_900)
    expect(price.lines).toEqual([
      { from: 1, to: 20, seats: 20, unitCents: 14_900, subtotalCents: 298_000 },
    ])
    expect(() => schoolMonthlyPrice(19)).toThrow('20')
    expect(() => schoolMonthlyPrice(20.5)).toThrow()
  })

  test('cada faixa com o seu preço', () => {
    // 20×149 + 30×129 + 50×109 + 100×89 + 50×69
    const price = schoolMonthlyPrice(250)
    expect(price.lines.map((line) => line.seats)).toEqual([20, 30, 50, 100, 50])
    expect(price.totalCents).toBe(
      20 * 14_900 + 30 * 12_900 + 50 * 10_900 + 100 * 8_900 + 50 * 6_900,
    )
    expect(price.averageCents).toBe(Math.floor(price.totalCents / 250))
    expect(schoolMonthlyPrice(21).totalCents).toBe(20 * 14_900 + 12_900)
  })

  test('o contrato usa as faixas congeladas dele', () => {
    const frozen = [
      { from: 1, to: 50, unitCents: 10_000 },
      { from: 51, to: null, unitCents: 5_000 },
    ]
    expect(schoolMonthlyPrice(60, frozen).totalCents).toBe(50 * 10_000 + 10 * 5_000)
    expect(schoolPriceBandsRefusal(SCHOOL_PRICE_BANDS)).toBeNull()
    expect(schoolPriceBandsRefusal([{ from: 1, to: 20, unitCents: 100 }])).toContain('última')
    expect(
      schoolPriceBandsRefusal([
        { from: 1, to: 20, unitCents: 100 },
        { from: 30, to: null, unitCents: 50 },
      ]),
    ).toContain('buraco')
  })

  test('os tetos: o preço da vaga, a implantação e o total do mês que cabe numa cobrança', () => {
    expect([SCHOOL_MAX_UNIT_CENTS, SCHOOL_MAX_IMPLANTATION_CENTS, SCHOOL_MAX_CHARGE_CENTS]).toEqual(
      [1_000_000, 10_000_000, 2 ** 31 - 1],
    )
    expect(schoolPriceBandsRefusal([{ from: 1, to: null, unitCents: 1_000_000 }])).toBeNull()
    expect(schoolPriceBandsRefusal([{ from: 1, to: null, unitCents: 1_000_001 }])).toContain(
      'R$ 10.000,00',
    )
    expect(schoolMonthlyTotalRefusal(5_000, SCHOOL_PRICE_BANDS)).toBeNull()
    // 2.147 vagas a R$ 10.000,00 cabem; 2.148 passam do integer do Postgres.
    const teto = [{ from: 1, to: null, unitCents: SCHOOL_MAX_UNIT_CENTS }]
    expect(schoolMonthlyTotalRefusal(2_147, teto)).toBeNull()
    expect(schoolMonthlyTotalRefusal(2_148, teto)).toContain('máximo de uma cobrança')
  })

  test('implantação e formato em reais', () => {
    expect(formatSchoolCents(SCHOOL_IMPLANTATION_CENTS)).toBe('R$ 1.490,00')
    expect(formatSchoolCents(14_900)).toBe('R$ 149,00')
  })
})
