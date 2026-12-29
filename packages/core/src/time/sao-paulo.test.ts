import { describe, expect, test } from 'bun:test'
import {
  addSaoPauloCalendarMonths,
  saoPauloDayKey,
  saoPauloMidnight,
  saoPauloNextMidnight,
} from './sao-paulo'

test('zero meses preserva o instante mesmo na hora repetida de São Paulo', () => {
  const instant = new Date('2018-02-18T02:30:00.123Z'),
    result = addSaoPauloCalendarMonths(instant, 0)
  expect(result.getTime()).toBe(instant.getTime())
  expect(result === instant).toBe(false)
})

describe('saoPauloDayKey', () => {
  test('mantém o dia anterior entre a meia-noite UTC e a virada civil de São Paulo', () => {
    expect(saoPauloDayKey(new Date('2026-08-16T00:30:00.000Z'))).toBe('2026-08-15')
  })

  test('vira o dia às 03:00 UTC durante o horário padrão', () => {
    expect(saoPauloDayKey(new Date('2026-08-16T02:59:59.999Z'))).toBe('2026-08-15')
    expect(saoPauloDayKey(new Date('2026-08-16T03:00:00.000Z'))).toBe('2026-08-16')
  })
})

describe('saoPauloMidnight (Famílias e Escolas, lote 16)', () => {
  test('00:00 de São Paulo é 03:00 UTC, inclusive na virada do ano e no 29 de fevereiro', () => {
    expect(saoPauloMidnight('2026-12-01').toISOString()).toBe('2026-12-01T03:00:00.000Z')
    expect(saoPauloMidnight('2027-01-01').toISOString()).toBe('2027-01-01T03:00:00.000Z')
    expect(saoPauloMidnight('2028-02-29').toISOString()).toBe('2028-02-29T03:00:00.000Z')
  })

  test('volta ao mesmo dia pelo saoPauloDayKey, e um milissegundo antes ainda é a véspera', () => {
    for (const day of ['2026-03-01', '2026-11-30', '2027-06-15']) {
      const midnight = saoPauloMidnight(day)
      expect(saoPauloDayKey(midnight)).toBe(day)
      expect(saoPauloDayKey(new Date(midnight.getTime() - 1)) < day).toBe(true)
    }
  })

  test('dia que não é data lança', () => {
    for (const value of ['2026-02-30', '2026-13-01', '2026-1-01', '', '2026-12-01T00:00:00Z'])
      expect(() => saoPauloMidnight(value)).toThrow(RangeError)
  })
})

test('prazo de fatos civis acaba na próxima meia-noiteSP, incluindo virada do ano e fevereiro', () => {
  expect(saoPauloNextMidnight(new Date('2026-12-10T02:59:59.900Z')).toISOString()).toBe(
    '2026-12-10T03:00:00.000Z',
  )
  expect(saoPauloNextMidnight(new Date('2027-01-01T02:59:59.900Z')).toISOString()).toBe(
    '2027-01-01T03:00:00.000Z',
  )
  expect(saoPauloNextMidnight(new Date('2028-02-29T12:00:00Z')).toISOString()).toBe(
    '2028-03-01T03:00:00.000Z',
  )
})
