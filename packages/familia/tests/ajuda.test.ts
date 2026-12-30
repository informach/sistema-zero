import { describe, expect, test } from 'bun:test'
import type { HelpCollectionView } from '@sistemazero/core/help'
import {
  abertoDoEndereco,
  colecoesEmDestaque,
  contagemDaBusca,
  corDaColecao,
  estadoDoSuporte,
  fraseDaVisita,
  hrefDoAberto,
  rotuloDoResultado,
  SITUACAO_DO_CHAMADO,
  tipoDoChamado,
} from '../src/lib/ajuda'
import { FERRAMENTA } from '../src/lib/criar'

/** As regras puras da Ajuda (Mesa da família, lote 6). */
const colecao = (slug: string, position: number, publishedCount = 3) =>
  ({
    id: `c-${slug}`,
    slug,
    title: slug,
    tone: 'marca',
    position,
    publishedCount,
  }) as unknown as HelpCollectionView

describe('o Como fazer na Ajuda', () => {
  test('as coleções em destaque: só com passo a passo publicado, na ordem, até oito', () => {
    const lista = [
      colecao('conta', 8),
      colecao('primeiros-passos', 1),
      colecao('vazia', 2, 0),
      ...Array.from({ length: 9 }, (_, n) => colecao(`extra-${n}`, 10 + n)),
    ]
    const destaque = colecoesEmDestaque(lista)
    expect(destaque).toHaveLength(8)
    expect(destaque[0]?.slug).toBe('primeiros-passos')
    expect(destaque.some((item) => item.slug === 'vazia')).toBe(false)
    expect(corDaColecao(colecao('pinta', 1))).toBe(FERRAMENTA.pinta.cor)
    expect(corDaColecao({ slug: 'nova', tone: 'molda' })).toBe(FERRAMENTA.molda.cor)
    expect(corDaColecao({ slug: 'nova', tone: 'marca' })).toBe('var(--parte-conta)')
  })

  test('cada resultado diz o tipo e a coleção; a contagem fica dentro da caixa', () => {
    const colecoes = [{ id: 'c1', slug: 'conta', title: 'Conta e acesso' }]
    expect(
      rotuloDoResultado(
        { kind: 'pergunta', collectionId: 'c1', collectionSlug: 'conta' },
        colecoes,
      ),
    ).toBe('Pergunta · Conta e acesso')
    expect(rotuloDoResultado({ collectionId: 'x', collectionSlug: 'conta' }, colecoes)).toBe(
      'Passo a passo · Conta e acesso',
    )
    expect(rotuloDoResultado({ collectionId: 'x', collectionSlug: 'y' }, colecoes)).toBe(
      'Passo a passo',
    )
    expect(contagemDaBusca(0)).toBe('Nenhum resultado')
    expect(contagemDaBusca(1)).toBe('1 resultado')
    expect(contagemDaBusca(3)).toBe('3 resultados')
  })
})

describe('os chamados', () => {
  test('o tipo é a fila; fora das filas, "Outro"; a situação com os nomes da prancha', () => {
    expect(tipoDoChamado({ queue: 'denuncia_comunidade', purpose: 'safety', category: null })).toBe(
      'Denúncia na comunidade',
    )
    // Um helpdesk anterior ao lote 6 não manda a fila: ela vem do par propósito e categoria.
    expect(tipoDoChamado({ purpose: 'financial', category: null })).toBe('Pagamento e assinatura')
    expect(tipoDoChamado({ queue: null, purpose: 'support', category: 'outro' })).toBe('Outro')
    expect(tipoDoChamado({ queue: null, purpose: 'privacy', category: null })).toBe('Seus dados')
    expect(SITUACAO_DO_CHAMADO.waiting.rotulo).toBe('Aguardando você')
    expect(SITUACAO_DO_CHAMADO.resolved.tag).toBe('sz-tag-ok')
  })

  test('o endereço abre o assunto, os dados ou o chamado; o resto não abre nada', () => {
    const TICKET = '11111111-aaaa-4111-8111-111111111111'
    for (const aberto of [
      { kind: 'fila', fila: 'incidente_tecnico' },
      { kind: 'dados' },
      { kind: 'financeiro' },
      { kind: 'chamado', id: TICKET },
    ] as const) {
      const url = new URL(hrefDoAberto(aberto), 'https://familia.test')
      expect(url.pathname).toBe('/ajuda')
      expect(url.hash).toBe('#falar')
      expect(abertoDoEndereco(Object.fromEntries(url.searchParams))).toEqual(aberto)
    }
    expect(abertoDoEndereco({ fila: 'outra' })).toBeNull()
    expect(abertoDoEndereco({ chamado: '../x' })).toBeNull()
    expect(abertoDoEndereco({})).toBeNull()
  })
})

describe('a tela das crianças', () => {
  const linha = (state: string, kind = 'platform') => ({
    purpose: 'support_access',
    context: { kind },
    state,
  })
  test('ligado só com a autorização da plataforma valendo', () => {
    expect(estadoDoSuporte({ items: [linha('allowed')] as never })).toBe('ligado')
    expect(estadoDoSuporte({ items: [linha('withdrawn')] as never })).toBe('desligado')
    expect(estadoDoSuporte({ items: [linha('temporarily_unavailable')] as never })).toBe('falhou')
    expect(estadoDoSuporte({ items: [linha('allowed', 'workshop')] as never })).toBe('desligado')
    expect(estadoDoSuporte({ items: [] })).toBe('desligado')
  })

  test('a última entrada da equipe, no dia de São Paulo', () => {
    const agora = new Date('2026-12-16T15:00:00Z')
    expect(fraseDaVisita({ at: '2026-12-16T13:00:00Z', staffName: 'Ana' }, agora)).toBe(
      'Ana consultou o perfil hoje.',
    )
    expect(fraseDaVisita({ at: '2026-12-15T13:00:00Z', staffName: null }, agora)).toBe(
      'A equipe consultou o perfil ontem.',
    )
    expect(fraseDaVisita({ at: '2026-12-12T13:00:00Z', staffName: 'Ana' }, agora)).toBe(
      'Ana consultou o perfil em 12/12.',
    )
  })
})
