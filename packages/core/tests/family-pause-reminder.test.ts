import { describe, expect, test } from 'bun:test'
import {
  FAMILY_SUBSCRIPTION_RULES,
  familyPauseReminderAt,
  isFamilyPauseReminderDays,
} from '../src/family-commerce'

describe('proposta Família: lembrete da pausa mensal', () => {
  test('só 30 ou 60 dias, os da tabela oficial', () => {
    expect(FAMILY_SUBSCRIPTION_RULES.pauseReminderDays).toEqual([30, 60])
    expect(isFamilyPauseReminderDays(30)).toBe(true)
    expect(isFamilyPauseReminderDays(60)).toBe(true)
    for (const value of [0, 7, 31, 90, '30', null, undefined, 30.5])
      expect(isFamilyPauseReminderDays(value)).toBe(false)
  })

  test('conta a partir do fim pago quando ele ainda está por vir', () => {
    expect(
      familyPauseReminderAt({
        paidEndsAt: '2026-12-20T03:00:00.000Z',
        requestedAt: '2026-12-04T15:00:00.000Z',
        days: 30,
      }),
    ).toBe('2027-01-19T03:00:00.000Z')
  })

  test('fim pago vencido (carência) ou desconhecido conta a partir do pedido', () => {
    expect(
      familyPauseReminderAt({
        paidEndsAt: '2026-12-01T03:00:00.000Z',
        requestedAt: '2026-12-04T15:00:00.000Z',
        days: 60,
      }),
    ).toBe('2027-02-02T15:00:00.000Z')
    expect(
      familyPauseReminderAt({
        paidEndsAt: null,
        requestedAt: '2026-12-04T15:00:00.000Z',
        days: 30,
      }),
    ).toBe('2027-01-03T15:00:00.000Z')
  })

  test('recusa data ou dias inválidos', () => {
    expect(() =>
      familyPauseReminderAt({ paidEndsAt: null, requestedAt: 'ontem', days: 30 }),
    ).toThrow()
    expect(() =>
      familyPauseReminderAt({
        paidEndsAt: null,
        requestedAt: '2026-12-04T15:00:00.000Z',
        days: 45 as 30,
      }),
    ).toThrow()
  })
})
