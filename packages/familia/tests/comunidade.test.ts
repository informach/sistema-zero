import { describe, expect, test } from 'bun:test'
import {
  alternarReacao,
  autoria,
  canalInicial,
  consultaDasRespostas,
  consultaDoFiltro,
  conversaNova,
  conversasHref,
  estadoDaReacao,
  filtroDaConversa,
  inicial,
  juntarPagina,
  novidadesDoCanal,
  novidadesFaladas,
  quandoFoi,
  respostasParaMostrar,
  respostasQueFaltam,
  respostasTexto,
  rotuloDaReacao,
  TONS_DE_ADULTO,
  tomDoAdulto,
} from '../src/lib/comunidade'
import { conviteHref, lerConvite } from '../src/lib/convite-comunidade'
import {
  capaDoJogo,
  chaveDaPessoa,
  legendaDoCartao,
  pedidosTexto,
  pessoasDoMural,
  publicadoTexto,
} from '../src/lib/family-showcase'
import type { HubCommentView } from '../src/lib/types'

/**
 * As regras puras da Comunidade e do Mural (Mesa da família, lote 5): filtros e endereços da lista,
 * as novidades dos canais, as datas como a prancha escreve, as reações curadas, as respostas
 * apagadas e o filtro por pessoa do Mural.
 */

// 16/12/2026, 15:00 em São Paulo (18:00 UTC).
const NOW = new Date('2026-12-16T18:00:00.000Z')

describe('a lista de conversas', () => {
  test('o filtro desconhecido é Recentes; cada filtro pede ao Hub o seu parâmetro', () => {
    expect(filtroDaConversa(null)).toBe('recentes')
    expect(filtroDaConversa('qualquer')).toBe('recentes')
    expect(filtroDaConversa('sem-resposta')).toBe('sem-resposta')
    expect(filtroDaConversa('minhas')).toBe('minhas')
    expect(consultaDoFiltro('recentes')).toEqual({})
    expect(consultaDoFiltro('sem-resposta')).toEqual({ semResposta: '1' })
    expect(consultaDoFiltro('minhas')).toEqual({ mine: '1' })
  })

  test('o endereço guarda o canal, o filtro e a conversa nova, nada além disso', () => {
    expect(conversasHref({})).toBe('/comunidade')
    expect(conversasHref({ canal: 'telas-e-aparelhos' })).toBe(
      '/comunidade?canal=telas-e-aparelhos',
    )
    expect(conversasHref({ canal: 'telas', filtro: 'minhas', nova: true })).toBe(
      '/comunidade?canal=telas&filtro=minhas&nova=1',
    )
    expect(conversasHref({ filtro: 'recentes' })).toBe('/comunidade')
  })

  test('novidades do canal: o número, "99+", o ponto do Hub antigo ou nada', () => {
    expect(novidadesDoCanal({ hasUnread: true, unreadCount: 6 })).toEqual({
      tipo: 'numero',
      texto: '6',
      total: 6,
    })
    expect(novidadesDoCanal({ hasUnread: true, unreadCount: 140 })).toMatchObject({ texto: '99+' })
    expect(novidadesDoCanal({ hasUnread: false, unreadCount: 0 })).toBeNull()
    expect(novidadesDoCanal({ hasUnread: true })).toEqual({ tipo: 'ponto' })
    expect(novidadesDoCanal({ hasUnread: false })).toBeNull()
    expect(novidadesFaladas(1)).toBe('1 conversa nova')
    expect(novidadesFaladas(4)).toBe('4 conversas novas')
    expect(novidadesFaladas(120)).toBe('mais de 99 conversas novas')
  })

  test('"Novo" vale nas primeiras 48 horas', () => {
    expect(conversaNova('2026-12-16T17:00:00.000Z', NOW)).toBe(true)
    expect(conversaNova('2026-12-14T19:00:00.000Z', NOW)).toBe(true)
    expect(conversaNova('2026-12-14T17:00:00.000Z', NOW)).toBe(false)
    expect(conversaNova('data torta', NOW)).toBe(false)
  })

  test('autoria: o apelido; sem ele, "Você" ou "Alguém da comunidade"', () => {
    expect(autoria({ authorId: 'u1', authorDisplayName: 'Lua Criadora' }, 'u1')).toEqual({
      nome: 'Lua Criadora',
      voce: true,
    })
    expect(autoria({ authorId: null, authorDisplayName: ' ' }, 'u1')).toEqual({
      nome: 'Alguém da comunidade',
      voce: false,
    })
    expect(autoria({ authorId: 'u1', authorDisplayName: null }, 'u1').nome).toBe('Você')
    // Sem sessão, ninguém é "você", nem quem vem sem autor.
    expect(autoria({ authorId: null }, '').voce).toBe(false)
    expect(inicial(' céu de abril')).toBe('C')
    expect(inicial('')).toBe('?')
  })

  test('a cor do adulto é neutra e estável pelo nome', () => {
    expect(TONS_DE_ADULTO).toContain(tomDoAdulto('Céu de Abril'))
    expect(tomDoAdulto('Céu de Abril')).toBe(tomDoAdulto('Céu de Abril'))
  })

  test('juntar a página nova não repete o que já está na lista', () => {
    expect(juntarPagina([{ id: 'a' }, { id: 'b' }], [{ id: 'b' }, { id: 'c' }])).toEqual([
      { id: 'a' },
      { id: 'b' },
      { id: 'c' },
    ])
  })
})

describe('quando foi, no fuso de São Paulo', () => {
  test('agora, minutos, a hora, hoje, ontem, o dia da semana e a data', () => {
    expect(quandoFoi('2026-12-16T17:59:40.000Z', NOW)).toBe('agora')
    expect(quandoFoi('2026-12-16T17:40:00.000Z', NOW)).toBe('há 20 min')
    expect(quandoFoi('2026-12-16T16:30:00.000Z', NOW)).toBe('há 1 hora')
    expect(quandoFoi('2026-12-16T12:40:00.000Z', NOW)).toBe('hoje, 9:40')
    expect(quandoFoi('2026-12-15T12:00:00.000Z', NOW)).toBe('ontem')
    // 12/12/2026 é um sábado; 11/12, sexta-feira, sem o "-feira".
    expect(quandoFoi('2026-12-12T15:00:00.000Z', NOW)).toBe('sábado')
    expect(quandoFoi('2026-12-11T15:00:00.000Z', NOW)).toBe('sexta')
    expect(quandoFoi('2026-12-09T15:00:00.000Z', NOW)).toBe('9 de dez.')
    expect(quandoFoi('2025-12-09T15:00:00.000Z', NOW)).toBe('9 de dez. de 2025')
    expect(quandoFoi('data torta', NOW)).toBe('')
  })

  test('a virada do dia é a de São Paulo, não a do UTC', () => {
    // 16/12 às 01:00 UTC ainda é 15/12 em São Paulo.
    expect(quandoFoi('2026-12-16T01:00:00.000Z', NOW)).toBe('ontem')
  })
})

describe('as reações curadas', () => {
  test('rótulos e contagem só das curadas', () => {
    expect(rotuloDaReacao('tambem-passo')).toBe('Também passo por isso')
    expect(rotuloDaReacao('ajudou')).toBe('Ajudou')
    expect(rotuloDaReacao('obrigado')).toBe('Obrigado')
    const reacoes = [
      { emoji: 'ajudou', count: 4, reactedByMe: true },
      { emoji: '👍', count: 9, reactedByMe: false },
    ]
    expect(estadoDaReacao(reacoes, 'ajudou')).toEqual({ total: 4, minha: true })
    expect(estadoDaReacao(reacoes, 'obrigado')).toEqual({ total: 0, minha: false })
  })

  test('alternar na tela: soma, tira e some quando chega a zero', () => {
    const uma = alternarReacao([], 'ajudou', false)
    expect(uma).toEqual([{ emoji: 'ajudou', count: 1, reactedByMe: true }])
    expect(alternarReacao(uma, 'ajudou', true)).toEqual([])
    expect(
      alternarReacao([{ emoji: 'ajudou', count: 3, reactedByMe: false }], 'ajudou', false),
    ).toEqual([{ emoji: 'ajudou', count: 4, reactedByMe: true }])
    expect(
      alternarReacao([{ emoji: 'ajudou', count: 3, reactedByMe: true }], 'ajudou', true),
    ).toEqual([{ emoji: 'ajudou', count: 2, reactedByMe: false }])
  })
})

describe('as respostas', () => {
  test('a consulta sempre traz as apagadas; recentes descem pelo `before`', () => {
    expect(consultaDasRespostas('antigas', null).toString()).toBe('apagadas=1')
    expect(consultaDasRespostas('antigas', 'c1').toString()).toBe('apagadas=1&after=c1')
    expect(consultaDasRespostas('recentes', null).toString()).toBe('apagadas=1&order=desc')
    expect(consultaDasRespostas('recentes', 'c1').toString()).toBe(
      'apagadas=1&order=desc&before=c1',
    )
  })

  test('a apagada só fica quando alguma visível responde a ela', () => {
    const resposta = (id: string, extra: Partial<HubCommentView> = {}) =>
      ({ id, deleted: false, replyToId: null, ...extra }) as HubCommentView
    const lista = [
      resposta('r1', { deleted: true }),
      resposta('r2', { replyToId: 'r1' }),
      resposta('r3', { deleted: true }),
      resposta('r4', { deleted: true, replyToId: 'r3' }),
    ]
    expect(respostasParaMostrar(lista).map((r) => r.id)).toEqual(['r1', 'r2'])
  })

  test('quantas faltam e o texto do total', () => {
    expect(respostasQueFaltam(12, 3)).toBe(9)
    expect(respostasQueFaltam(3, 3)).toBeNull()
    expect(respostasQueFaltam(2, 3)).toBeNull()
    expect(respostasTexto(1)).toBe('1 resposta')
    expect(respostasTexto(12)).toBe('12 respostas')
  })
})

describe('o Mural da família', () => {
  const item = (
    authorKind: 'adult' | 'child',
    authorId: string,
    displayName: string,
    extra: Record<string, unknown> = {},
  ) => ({
    threadId: `t-${authorId}-${String(extra.title ?? '')}`,
    playId: 'p1',
    title: 'Jogo',
    coverImageUrl: null,
    createdAt: '2026-12-16T12:00:00.000Z',
    authorKind,
    authorId,
    displayName,
    isViewer: false,
    ...extra,
  })

  test('a legenda: quando foi e as jogadas, ou "abre no Kids" para a criança', () => {
    expect(publicadoTexto('2026-12-16T12:00:00.000Z', NOW)).toBe('Publicado hoje')
    expect(publicadoTexto('2026-12-15T12:00:00.000Z', NOW)).toBe('Publicado ontem')
    expect(publicadoTexto('2026-12-09T12:00:00.000Z', NOW)).toBe('Publicado em 9 de dezembro')
    expect(publicadoTexto('2025-10-02T15:00:00.000Z', NOW)).toBe(
      'Publicado em 2 de outubro de 2025',
    )
    expect(legendaDoCartao(item('child', 'c1', 'Sofia') as never, NOW)).toBe(
      'Publicado hoje · abre no Kids',
    )
    expect(legendaDoCartao(item('adult', 'a1', 'Mariana', { playsCount: 14 }) as never, NOW)).toBe(
      'Publicado hoje · 14 jogadas',
    )
    // Sem o número do Hub, a legenda não inventa jogadas.
    expect(legendaDoCartao(item('adult', 'a1', 'Mariana') as never, NOW)).toBe('Publicado hoje')
  })

  test('as pessoas do filtro: você, os outros adultos e as crianças na ordem do trilho', () => {
    const itens = [
      item('child', 'sofia', 'Sofia'),
      item('adult', 'rafael', 'Rafael'),
      item('child', 'theo', 'Theo'),
      item('adult', 'mariana', 'Mariana', { isViewer: true }),
      item('child', 'sofia', 'Sofia', { title: 'Outro' }),
    ]
    const criancas = [
      { id: 'theo', name: 'Theo', band: null },
      { id: 'sofia', name: 'Sofia', band: null },
    ]
    const pessoas = pessoasDoMural(itens as never, criancas)
    expect(pessoas.map((p) => p.nome)).toEqual(['Mariana', 'Rafael', 'Theo', 'Sofia'])
    expect(pessoas.map((p) => p.chave)).toEqual([
      'adult:mariana',
      'adult:rafael',
      'child:theo',
      'child:sofia',
    ])
    expect(chaveDaPessoa({ authorKind: 'child', authorId: 'theo' })).toBe('child:theo')
  })

  test('pedidos esperando e a capa estável do jogo', () => {
    expect(pedidosTexto(0)).toBeNull()
    expect(pedidosTexto(1)).toBe('1 pedido esperando você')
    expect(pedidosTexto(3)).toBe('3 pedidos esperando você')
    expect(capaDoJogo('jogo-1')).toBe(capaDoJogo('jogo-1'))
    expect(capaDoJogo('jogo-1')).toMatch(/^bg-\(--parte-[a-z]+-suave\) text-\(--parte-[a-z]+\)$/)
  })
})

describe('entrada na Comunidade', () => {
  test('um convite preserva o canal escolhido e tem volta definida pelo app', () => {
    expect(conviteHref('vivi')).toBe('/comunidade?canal=dia-a-dia-em-casa&de=vivi')
    expect(lerConvite('helena')?.canal).toBe('telas-e-aparelhos')
    expect(lerConvite('criar-juntos')?.href).toBe('/criar?ideia=juntos')
    expect(lerConvite('criar-__proto__')).toBeNull()
    expect(lerConvite('https://exemplo.com')).toBeNull()
  })
  test('prioriza a troca entre adultos e respeita links diretos e canais disponíveis', () => {
    const canais = [
      { slug: 'recados-da-equipe', postingPolicy: 'staff_only' },
      { slug: 'geral', postingPolicy: 'members' },
      { slug: 'dia-a-dia-em-casa', postingPolicy: 'members' },
    ] as import('../src/lib/types').HubChannelView[]
    expect(canalInicial(canais, null)?.slug).toBe('dia-a-dia-em-casa')
    expect(canalInicial(canais, 'recados-da-equipe')?.slug).toBe('recados-da-equipe')
    expect(canalInicial(canais.slice(0, 2), 'antigo')?.slug).toBe('geral')
    expect(canalInicial([], null)).toBeNull()
  })
})
