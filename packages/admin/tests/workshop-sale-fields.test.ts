import { describe, expect, test } from 'bun:test'
import { priceCents, priceText, saleOf } from '../src/app/admin/oficinas/sale-fields'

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
})
