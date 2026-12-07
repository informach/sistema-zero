import { describe, expect, test } from 'bun:test'
import { rankingMonthName } from '../src/lib/ranking-month'

describe('o mês do ranking no cabeçalho', () => {
  test('a chave do members vira o nome do mês', () => {
    expect(rankingMonthName('m:2026-12')).toBe('dezembro')
    expect(rankingMonthName('m:2027-01')).toBe('janeiro')
  })

  test('sem a chave ou fora do formato, nada inventado', () => {
    expect(rankingMonthName(undefined)).toBeNull()
    expect(rankingMonthName('2026-12')).toBeNull()
    expect(rankingMonthName('m:2026-13')).toBeNull()
  })
})
