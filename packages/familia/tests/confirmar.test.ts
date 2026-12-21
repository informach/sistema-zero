import { describe, expect, test } from 'bun:test'
import {
  ACOES_DE_CONFIRMAR,
  confirmarHref,
  fraseDoPedido,
  oQueFoiPedido,
  PEDIDO_GERAL,
  readAcao,
  safeConfirmNext,
} from '../src/lib/confirmar'

/** "Confirme que é você" (Mesa da família, lote 7): a lista fechada, a frase e o endereço reserva. */
describe('confirmar: a lista fechada de ações', () => {
  test('a frase diz a ação e a criança pelo nome, sem artigo (o gênero não é dado)', () => {
    expect(fraseDoPedido({ tipo: 'convidar-adulto', crianca: 'Theo' })).toBe(
      'Você pediu: convidar um adulto para acompanhar Theo.',
    )
    expect(fraseDoPedido({ tipo: 'excluir-perfil', crianca: '  Sofia   Lima ' })).toBe(
      'Você pediu: excluir o perfil de Sofia Lima.',
    )
    expect(fraseDoPedido({ tipo: 'autorizar-aparelho', crianca: 'Theo' })).toBe(
      'Você pediu: autorizar um aparelho para Theo.',
    )
  })

  test('sem o nome, a frase geral da ação, sem criança', () => {
    expect(fraseDoPedido({ tipo: 'convidar-adulto' })).toBe(
      'Você pediu: convidar um adulto para acompanhar as crianças.',
    )
    expect(fraseDoPedido({ tipo: 'excluir-perfil', crianca: '   ' })).toBe(
      'Você pediu: excluir o perfil de uma criança.',
    )
    expect(fraseDoPedido({ tipo: 'mudar-autorizacao', crianca: 'x'.repeat(61) })).toBe(
      'Você pediu: mudar uma autorização de uma criança.',
    )
  })

  test('as ações da família inteira ignoram o nome', () => {
    expect(fraseDoPedido({ tipo: 'mudar-assinatura', crianca: 'Theo' })).toBe(
      'Você pediu: mudar a assinatura da família.',
    )
    expect(oQueFoiPedido({ tipo: 'incluir-extra' })).toBe(
      'incluir uma criança extra na mensalidade',
    )
  })

  test('sem ação conhecida, a frase geral', () => {
    expect(fraseDoPedido({ tipo: null, crianca: 'Theo' })).toBe(PEDIDO_GERAL)
    expect(oQueFoiPedido({ tipo: null })).toBeNull()
  })

  test('toda ação da lista tem frase, sem "pais", "IA" nem travessão', () => {
    expect(ACOES_DE_CONFIRMAR.length).toBeGreaterThanOrEqual(10)
    for (const tipo of ACOES_DE_CONFIRMAR) {
      for (const crianca of ['Theo', null]) {
        const frase = fraseDoPedido({ tipo, crianca })
        expect(frase.startsWith('Você pediu: ')).toBe(true)
        expect(frase.endsWith('.')).toBe(true)
        expect(/\bpais\b|\bIA\b|—/.test(frase)).toBe(false)
      }
    }
  })

  test('readAcao: fora da lista vira null (a frase geral)', () => {
    expect(readAcao('convidar-adulto')).toBe('convidar-adulto')
    for (const torto of ['', 'apagar-tudo', 'toString', '__proto__', 'CONVIDAR-ADULTO', 1, null])
      expect(readAcao(torto)).toBeNull()
  })
})

describe('confirmar: o endereço da página reserva', () => {
  test('o next passa por safeConfirmNext e a ação pela lista; o nome nunca vai junto', () => {
    expect(confirmarHref('/conta/compras', 'mudar-assinatura')).toBe(
      '/minha-familia/confirmar?next=%2Fconta%2Fcompras&acao=mudar-assinatura',
    )
    expect(confirmarHref('/conta/compras')).toBe('/minha-familia/confirmar?next=%2Fconta%2Fcompras')
    expect(confirmarHref('https://outro.site/conta', 'excluir-perfil')).toBe(
      '/minha-familia/confirmar?next=%2Fminha-familia&acao=excluir-perfil',
    )
    const url = new URL(
      confirmarHref('/minha-familia/responsaveis?perfil=abc', 'convidar-adulto'),
      'https://x.invalid',
    )
    expect(url.searchParams.get('next')).toBe('/minha-familia/responsaveis?perfil=abc')
    expect([...url.searchParams.keys()]).toEqual(['next', 'acao'])
  })

  test('ação fora da lista não entra no endereço', () => {
    expect(confirmarHref('/minha-familia', 'apagar-tudo' as never)).toBe(
      '/minha-familia/confirmar?next=%2Fminha-familia',
    )
  })

  test('safeConfirmNext continua recusando a própria página e o que sai da área', () => {
    expect(safeConfirmNext('/minha-familia/confirmar?next=%2Fconta')).toBe('/minha-familia')
    expect(safeConfirmNext('//conta')).toBe('/minha-familia')
    expect(safeConfirmNext('/minha-familia/crianca/x?aba=limites')).toBe(
      '/minha-familia/crianca/x?aba=limites',
    )
  })
})
