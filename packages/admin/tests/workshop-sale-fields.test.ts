import { describe, expect, test } from 'bun:test'
import {
  formationStatusText,
  priceCents,
  priceText,
  saleOf,
} from '../src/app/admin/oficinas/sale-fields'

// Venda às famílias (proposta Família, Etapa 4): o preço por encontro e, opcional, o da turma
// inteira (turma exclusiva, decisão preservada 9).
describe('venda da oficina no Admin', () => {
  test('o preço por vaga e o da turma inteira, em centavos', () => {
    expect(priceCents('89,90')).toBe(8990)
    expect(priceText(39900)).toBe('399,00')
    expect(saleOf(true, '89,90')).toEqual({ ok: true, sale: { occurrencePriceCents: 8990 } })
    expect(saleOf(true, '89,90', '399,00')).toEqual({
      ok: true,
      sale: { occurrencePriceCents: 8990, groupOccurrencePriceCents: 39900 },
    })
    expect(saleOf(false, 'x', 'y')).toEqual({ ok: true, sale: null })
  })

  test('preço ilegível ou fora da régua não sai do formulário', () => {
    expect(saleOf(true, '89,90', 'abc')).toEqual({
      ok: false,
      error: 'Escreva o preço da turma inteira como 399,00, ou deixe em branco.',
    })
    expect(saleOf(true, '89,90', '0,05')).toMatchObject({ ok: false })
    expect(saleOf(true, 'oitenta')).toMatchObject({ ok: false })
  })

  test('o mínimo de crianças pagas (formação da turma), opcional, de 1 a 40', () => {
    expect(saleOf(true, '89,90', '', '4')).toEqual({
      ok: true,
      sale: { occurrencePriceCents: 8990, minimumPaidSeats: 4 },
    })
    expect(saleOf(true, '89,90', '', ' ')).toEqual({
      ok: true,
      sale: { occurrencePriceCents: 8990 },
    })
    expect(saleOf(true, '89,90', '', 'quatro')).toEqual({
      ok: false,
      error: 'Escreva o mínimo de crianças como um número inteiro, ou deixe em branco.',
    })
    expect(saleOf(true, '89,90', '', '0')).toEqual({
      ok: false,
      error: 'O mínimo de crianças pagas vai de 1 a 40.',
    })
    expect(saleOf(true, '89,90', '', '41')).toMatchObject({ ok: false })
  })

  test('o estado da formação para a equipe', () => {
    const base = {
      timeZone: 'America/Sao_Paulo',
      sale: { occurrencePriceCents: 8990, minimumPaidSeats: 4 },
    }
    expect(formationStatusText({ ...base, formation: null })).toBe(
      'Turma formando: precisa de 4 criança(s) paga(s) até 72 horas antes do primeiro encontro.',
    )
    expect(
      formationStatusText({
        ...base,
        formation: { state: 'canceled', decidedAt: '2026-11-11T17:00:00.000Z', paidSeats: 1 },
      }),
    ).toBe(
      'Turma cancelada em 11/11/2026, 14:00 por não juntar o mínimo de 4 (1 paga(s)). O funil devolve cada pagamento.',
    )
    expect(
      formationStatusText({
        ...base,
        formation: { state: 'confirmed', decidedAt: '2026-11-08T12:00:00.000Z', paidSeats: 4 },
      }),
    ).toBe('Turma confirmada em 08/11/2026, 09:00, com 4 criança(s) paga(s).')
    expect(
      formationStatusText({ timeZone: 'America/Sao_Paulo', sale: { occurrencePriceCents: 8990 } }),
    ).toBeNull()
  })
})
