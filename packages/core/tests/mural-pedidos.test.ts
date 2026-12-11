import { describe, expect, test } from 'bun:test'
import {
  COMBINADOS_DO_MURAL,
  capaDoPedido,
  DecisaoPedidoMuralSchema,
  PEDIDO_MURAL_CAPA_MAX,
  PedidoMuralNovoSchema,
  PedidoMuralPedirSchema,
} from '../src/mural/pedidos'

const CAPA = 'data:image/png;base64,iVBORw0KGgo='

describe('o pedido do Mural do Explorador', () => {
  test('a tela só pede com os três combinados marcados', () => {
    expect(COMBINADOS_DO_MURAL.map((item) => item.titulo)).toEqual([
      'Sem o seu nome completo',
      'Sem foto de pessoas',
      'Sem escola, endereço ou telefone',
    ])
    expect(PedidoMuralPedirSchema.safeParse({ projetoId: 'p-1', combinados: true }).success).toBe(
      true,
    )
    expect(PedidoMuralPedirSchema.safeParse({ projetoId: 'p-1', combinados: false }).success).toBe(
      false,
    )
    expect(PedidoMuralPedirSchema.safeParse({ projetoId: 'p-1' }).success).toBe(false)
    // O id do projeto segue o formato do Estúdio (nada de caminho nem espaço).
    expect(PedidoMuralPedirSchema.safeParse({ projetoId: '../x', combinados: true }).success).toBe(
      false,
    )
  })

  test('a capa é só a miniatura em data URL, até o teto', () => {
    expect(capaDoPedido(CAPA)).toBe(CAPA)
    expect(capaDoPedido('https://exemplo.com/capa.png')).toBeNull()
    expect(capaDoPedido('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull()
    expect(capaDoPedido(`data:image/png;base64,${'A'.repeat(PEDIDO_MURAL_CAPA_MAX)}`)).toBeNull()
    expect(capaDoPedido(null)).toBeNull()
  })

  test('o pedido que vai ao Members leva o nome da criação e recusa campo a mais', () => {
    const parsed = PedidoMuralNovoSchema.parse({
      projetoId: 'abc',
      combinados: true,
      titulo: '  Gato na praia ',
      capa: CAPA,
    })
    expect(parsed).toEqual({
      projetoId: 'abc',
      combinados: true,
      titulo: 'Gato na praia',
      descricao: null,
      capa: CAPA,
    })
    expect(PedidoMuralNovoSchema.safeParse({ ...parsed, estado: 'aprovado' }).success).toBe(false)
  })

  test('a decisão: aprovar sem recado; recusar com recado curto opcional', () => {
    expect(DecisaoPedidoMuralSchema.parse({ decisao: 'aprovar' })).toEqual({ decisao: 'aprovar' })
    expect(DecisaoPedidoMuralSchema.parse({ decisao: 'recusar' })).toEqual({
      decisao: 'recusar',
      recado: null,
    })
    expect(DecisaoPedidoMuralSchema.safeParse({ decisao: 'aprovar', recado: 'oi' }).success).toBe(
      false,
    )
    expect(
      DecisaoPedidoMuralSchema.safeParse({ decisao: 'recusar', recado: 'x'.repeat(141) }).success,
    ).toBe(false)
  })
})
