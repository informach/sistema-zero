import { describe, expect, test } from 'bun:test'
import {
  COMBINADOS_DO_MURAL,
  capaDoPedido,
  DecisaoPedidoMuralSchema,
  PEDIDO_MURAL_APELIDO_MAX,
  PEDIDO_MURAL_CAPA_MAX,
  PedidoMuralNovoSchema,
  PedidoMuralPedirSchema,
  PedidoMuralSchema,
  PedidosMuralDoResponsavelSchema,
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

  test('a decisão: aprovar e recusar com recado curto opcional', () => {
    // Sem recado, o aprovar segue igual ao de antes (sem `recado` no corpo).
    expect(DecisaoPedidoMuralSchema.parse({ decisao: 'aprovar' })).toEqual({ decisao: 'aprovar' })
    expect(DecisaoPedidoMuralSchema.parse({ decisao: 'recusar' })).toEqual({
      decisao: 'recusar',
      recado: null,
    })
    expect(
      DecisaoPedidoMuralSchema.parse({ decisao: 'aprovar', recado: '  Adorei o farol! ' }),
    ).toEqual({ decisao: 'aprovar', recado: 'Adorei o farol!' })
    expect(DecisaoPedidoMuralSchema.parse({ decisao: 'aprovar', recado: null })).toEqual({
      decisao: 'aprovar',
      recado: null,
    })
    for (const decisao of ['aprovar', 'recusar'] as const) {
      expect(DecisaoPedidoMuralSchema.safeParse({ decisao, recado: 'x'.repeat(141) }).success).toBe(
        false,
      )
      expect(DecisaoPedidoMuralSchema.safeParse({ decisao, recado: '   ' }).success).toBe(false)
    }
    expect(DecisaoPedidoMuralSchema.safeParse({ decisao: 'aprovar', outro: 1 }).success).toBe(false)
  })
})

describe('o que o responsável lê', () => {
  const PERFIL = '3c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
  const item = {
    id: '00000000-0000-4000-8000-000000000001',
    titulo: 'Noite no farol',
    descricao: null,
    capa: null,
    criadoEm: '2026-12-16T15:00:00.000Z',
  }

  test('o Members de antes (sem apelido nem projeto) continua valendo', () => {
    expect(
      PedidosMuralDoResponsavelSchema.safeParse({ profileId: PERFIL, pedidos: [item] }).success,
    ).toBe(true)
  })

  test('com o apelido público e o projeto de cada pedido', () => {
    const lido = PedidosMuralDoResponsavelSchema.parse({
      profileId: PERFIL,
      apelidoPublico: ' Estrela Rosa ',
      pedidos: [{ ...item, projetoId: 'noite-no-farol' }],
    })
    expect(lido.apelidoPublico).toBe('Estrela Rosa')
    expect(lido.pedidos[0]?.projetoId).toBe('noite-no-farol')
    expect(
      PedidosMuralDoResponsavelSchema.safeParse({
        profileId: PERFIL,
        apelidoPublico: null,
        pedidos: [],
      }).success,
    ).toBe(true)
  })

  test('recusa apelido vazio ou longo, projeto torto e campo a mais', () => {
    const base = { profileId: PERFIL, pedidos: [item] }
    expect(
      PedidosMuralDoResponsavelSchema.safeParse({ ...base, apelidoPublico: ' ' }).success,
    ).toBe(false)
    expect(
      PedidosMuralDoResponsavelSchema.safeParse({
        ...base,
        apelidoPublico: 'x'.repeat(PEDIDO_MURAL_APELIDO_MAX + 1),
      }).success,
    ).toBe(false)
    expect(
      PedidosMuralDoResponsavelSchema.safeParse({
        ...base,
        pedidos: [{ ...item, projetoId: '../fora' }],
      }).success,
    ).toBe(false)
    expect(
      PedidosMuralDoResponsavelSchema.safeParse({ ...base, nomeCompleto: 'Sofia Silva' }).success,
    ).toBe(false)
  })
})

describe('o recado que a criança lê', () => {
  test('vale no aprovado e no publicado, como na recusa', () => {
    const pedido = {
      id: '00000000-0000-4000-8000-000000000001',
      projetoId: 'noite-no-farol',
      titulo: 'Noite no farol',
      capa: null,
      recado: 'Adorei o farol!',
      criadoEm: '2026-12-16T15:00:00.000Z',
      decididoEm: '2026-12-16T16:00:00.000Z',
    }
    for (const estado of ['aprovado', 'publicado', 'recusado'] as const)
      expect(PedidoMuralSchema.parse({ ...pedido, estado }).recado).toBe('Adorei o farol!')
  })
})
