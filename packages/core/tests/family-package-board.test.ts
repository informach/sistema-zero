import { describe, expect, test } from 'bun:test'
import {
  FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS,
  FAMILY_PACKAGE_ANNUAL_SAVINGS_CENTS,
  FAMILY_PACKAGE_BOARD,
  FAMILY_PACKAGE_BOARD_TEXT,
  familyPackagePrice,
} from '../src/family-commerce'
import { FAMILY_ADULT_CAPACITY } from '../src/family-membership'

describe('os números da anual no quadro do pacote (Mesa da família, lote 6)', () => {
  test('o preço por mês da anual sai dos centavos, arredondado para baixo no centavo', () => {
    expect(FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS).toBe(
      Math.floor(FAMILY_PACKAGE_BOARD.annualCents / 12),
    )
    expect(FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS * 12).toBeLessThanOrEqual(
      FAMILY_PACKAGE_BOARD.annualCents,
    )
    expect(FAMILY_PACKAGE_BOARD_TEXT.anualPorMes).toBe(
      `${familyPackagePrice(FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS)} por mês`,
    )
    // Com a tabela de hoje (R$ 3.190 por 12 meses).
    expect(FAMILY_PACKAGE_BOARD_TEXT.anualPorMes).toBe('R$ 265,83 por mês')
  })

  test('a economia no ano é 12 mensalidades menos a anual', () => {
    expect(FAMILY_PACKAGE_ANNUAL_SAVINGS_CENTS).toBe(
      FAMILY_PACKAGE_BOARD.monthlyCents * 12 - FAMILY_PACKAGE_BOARD.annualCents,
    )
    expect(FAMILY_PACKAGE_ANNUAL_SAVINGS_CENTS).toBeGreaterThan(0)
    expect(FAMILY_PACKAGE_BOARD_TEXT.economiaNoAno).toBe('R$ 374 a menos no ano')
  })

  test('quem cabe vem da capacidade do quadro, igual à da pertença adulta', () => {
    expect(FAMILY_PACKAGE_BOARD.adults).toBe(FAMILY_ADULT_CAPACITY)
    expect(FAMILY_PACKAGE_BOARD_TEXT.capacidade).toBe('2 adultos e 2 crianças')
  })

  test('o que o funil lê não mudou', () => {
    expect(FAMILY_PACKAGE_BOARD_TEXT.inclui).toHaveLength(4)
    expect(FAMILY_PACKAGE_BOARD_TEXT.quem).toBe(
      '2 adultos responsáveis e 2 crianças, cada pessoa com a própria conta.',
    )
  })
})
