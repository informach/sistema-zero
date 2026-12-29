import { describe, expect, test } from 'bun:test'
import {
  contractDaysBetween,
  FamilyProrationError,
  prorateByRemainingDays,
  refundUnusedDays,
} from '../src/family-commerce'

const DAY = 86_400_000
// Meia-noite de São Paulo (UTC−3, sem horário de verão desde 2019).
const start = '2026-01-01T03:00:00.000Z'
const end = '2027-01-01T03:00:00.000Z'
const daysBefore = (iso: string, days: number) =>
  new Date(Date.parse(iso) - days * DAY).toISOString()

describe('proporcionalidade por dias restantes (proposta Família)', () => {
  test('exemplo da proposta: extra anual de R$ 539 com 180 de 365 dias = R$ 265,81', () => {
    const memory = prorateByRemainingDays({
      referenceCents: 53900,
      referenceStart: start,
      referenceEnd: end,
      componentStart: daysBefore(end, 180),
    })
    expect(memory).toMatchObject({
      kind: 'remaining_days',
      timeZone: 'America/Sao_Paulo',
      referenceDays: 365,
      remainingDays: 180,
      chargedCents: 26581,
    })
  })

  test('exemplo da proposta: encerrar com 90 dos 180 dias sem uso devolve R$ 132,91', () => {
    const componentStart = daysBefore(end, 180)
    const refund = refundUnusedDays({
      paidCents: 26581,
      purchasedStart: componentStart,
      purchasedEnd: end,
      exitAt: daysBefore(end, 90),
    })
    // O denominador é o período do próprio extra (180), não o anual da base.
    expect(refund).toMatchObject({ purchasedDays: 180, unusedDays: 90, refundCents: 13291 })
  })

  test('ano bissexto conta 366 dias pelas datas reais, sem 365 fixo', () => {
    expect(contractDaysBetween('2028-01-01T03:00:00.000Z', '2029-01-01T03:00:00.000Z')).toBe(366)
    const memory = prorateByRemainingDays({
      referenceCents: 53900,
      referenceStart: '2028-01-01T03:00:00.000Z',
      referenceEnd: '2029-01-01T03:00:00.000Z',
      componentStart: daysBefore('2029-01-01T03:00:00.000Z', 183),
    })
    expect(memory.referenceDays).toBe(366)
    expect(memory.chargedCents).toBe(26950)
  })

  test('dias são do calendário de São Paulo, não do UTC', () => {
    // 23h de 31/12 em São Paulo ainda é o dia 31; em UTC já seria 01/01.
    expect(contractDaysBetween('2027-01-01T02:00:00.000Z', '2027-01-01T03:00:00.000Z')).toBe(1)
    expect(contractDaysBetween('2027-01-01T03:00:00.000Z', '2027-01-01T23:59:00.000Z')).toBe(0)
  })

  test('entrada antes do início paga o período cheio; no fim não há o que cobrar', () => {
    expect(
      prorateByRemainingDays({
        referenceCents: 4990,
        referenceStart: start,
        referenceEnd: '2026-02-01T03:00:00.000Z',
        componentStart: daysBefore(start, 3),
      }).chargedCents,
    ).toBe(4990)
    expect(() =>
      prorateByRemainingDays({
        referenceCents: 4990,
        referenceStart: start,
        referenceEnd: '2026-02-01T03:00:00.000Z',
        componentStart: '2026-02-01T03:00:00.000Z',
      }),
    ).toThrow(FamilyProrationError)
  })

  test('devolução respeita o saldo ainda não devolvido e recusa dados incoerentes', () => {
    expect(
      refundUnusedDays({
        paidCents: 319000,
        alreadyRefundedCents: 300000,
        purchasedStart: start,
        purchasedEnd: end,
        exitAt: daysBefore(end, 200),
      }),
    ).toMatchObject({ proportionalCents: 174795, refundCents: 19000 })
    // Base reduzida a R$ 0 pelo crédito do avulso: nada a devolver em dinheiro.
    expect(
      refundUnusedDays({ paidCents: 0, purchasedStart: start, purchasedEnd: end, exitAt: start })
        .refundCents,
    ).toBe(0)
    expect(
      refundUnusedDays({ paidCents: 29700, purchasedStart: start, purchasedEnd: end, exitAt: end })
        .refundCents,
    ).toBe(0)
    expect(() =>
      refundUnusedDays({
        paidCents: 100,
        alreadyRefundedCents: 101,
        purchasedStart: start,
        purchasedEnd: end,
        exitAt: start,
      }),
    ).toThrow('passa do valor pago')
    expect(() =>
      refundUnusedDays({ paidCents: 1.5, purchasedStart: start, purchasedEnd: end, exitAt: start }),
    ).toThrow('inteiro de centavos')
    expect(() =>
      refundUnusedDays({ paidCents: 1, purchasedStart: 'x', purchasedEnd: end, exitAt: start }),
    ).toThrow('inválido')
  })
})
