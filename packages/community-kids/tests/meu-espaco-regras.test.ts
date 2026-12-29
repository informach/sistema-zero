import { describe, expect, test } from 'bun:test'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { badgeColor } from '../src/components/kids/badges'
import { fraseDoPeriodo, periodoDeFerias } from '../src/components/kids/espaco/dias'
import { problemaDoApelido } from '../src/components/kids/espaco/mudar-nome'
import { fraseDoAcervo, lerAcervoDoExplorador, somarAoAcervo } from '../src/lib/acervo-explorador'
import { assuntosDaAjuda, tutoriaisDoInicio } from '../src/lib/ajuda'
import { completedTracks } from '../src/lib/band-tracks'
import { andamentoDa, CONQUISTAS, faltaPoucoPara, lerConquistas } from '../src/lib/conquistas'
import type { RotaDoIndice } from '../src/lib/ferramentas-do-criar'
import { minhasFaixas } from '../src/lib/minhas-faixas'

const criacao = (itemId: string, itemUpdatedAt: string, extra = {}) => ({
  itemId,
  name: itemId,
  itemUpdatedAt,
  ...extra,
})
const ler = (paginas: Partial<Record<RotaDoIndice, unknown>>, abertas: string[]) =>
  lerAcervoDoExplorador({
    indice: async (rota) => ({ status: paginas[rota] ? 200 : 503, body: paginas[rota] ?? null }),
    ideias: async () => ({ items: [], complete: true }),
    abertas: new Set(abertas) as never,
  })

describe('as criações da pessoa', () => {
  test('junta as ferramentas da mais nova para a mais antiga, sem as apagadas', async () => {
    const acervo = await ler(
      {
        studio: { items: [criacao('jogo', '2026-12-10T00:00:00Z')], nextCursor: 'mais' },
        pinta: {
          items: [
            criacao('desenho', '2026-12-20T00:00:00Z'),
            criacao('apagado', '2026-12-21T00:00:00Z', { deletedAt: '2026-12-22T00:00:00Z' }),
          ],
        },
        molda: { items: [criacao('modelo', '2026-12-15T00:00:00Z')] },
        sonora: { items: [criacao('canção', '2026-12-01T00:00:00Z')] },
      },
      ['estudio-completo', 'pinta', 'sonora'],
    )
    expect(acervo.itens.map((item) => item.titulo)).toEqual(['desenho', 'modelo', 'jogo', 'canção'])
    expect(acervo.cursores).toEqual({ studio: 'mais' })
    expect(acervo.falhou).toBe(false)
    expect(fraseDoAcervo(acervo)).toBe('Mais de 4 guardadas')
    // A Molda não abre para esta criança: o cartão aparece sem levar a nada.
    expect(acervo.itens[1]?.href).toBeNull()
    expect(acervo.itens[0]?.href).toContain('desenho=desenho')
  })
  test('uma ferramenta sem resposta não esconde as outras nem inventa a conta', async () => {
    const acervo = await ler(
      { pinta: { items: [criacao('a', '2026-12-20T00:00:00Z')] }, molda: { items: [] } },
      ['pinta'],
    )
    expect(acervo.itens).toHaveLength(1)
    expect(acervo.falhou).toBe(true)
    expect(fraseDoAcervo(acervo)).toBe('Tudo o que você fez')
  })
  test('o índice que recomeçou troca só as criações daquela ferramenta', () => {
    const item = (chave: string, quando: string) => ({ chave, quando }) as never
    expect(
      somarAoAcervo(
        [item('studio:velho', '2026-01-01'), item('pinta:fica', '2026-01-02')],
        [item('studio:novo', '2026-01-03')],
        'studio',
      ).map((i) => i.chave),
    ).toEqual(['studio:novo', 'pinta:fica'])
  })
})

describe('as conquistas', () => {
  const todas = (ganhas: string[] = []) =>
    Object.keys(CONQUISTAS).map((slug) => ({
      slug,
      unlockedAt: ganhas.includes(slug) ? '2026-12-01T00:00:00Z' : null,
    })) as Parameters<typeof lerConquistas>[0]

  test('a sequência escondida pela família some, e a oficina só entra para quem participa', () => {
    const slugs = (opcoes: Parameters<typeof lerConquistas>[1]) =>
      lerConquistas(todas(['live-first-encounter']), opcoes)
    const semDias = slugs({ comDias: false })
    expect([...semDias.ganhas, ...semDias.faltam].some((i) => i.slug.startsWith('streak-'))).toBe(
      false,
    )
    expect(semDias.ganhas.map((i) => i.slug)).toEqual(['live-first-encounter'])
    expect(semDias.faltam.some((i) => i.slug === 'live-course-complete')).toBe(false)
    expect(
      slugs({ comDias: true, comOficina: true }).faltam.some(
        (i) => i.slug === 'live-course-complete',
      ),
    ).toBe(true)
  })
  test('no Realizador não há faixa seguinte: os desafios que faltam saem, os ganhos ficam', () => {
    const { ganhas, faltam } = lerConquistas(todas(['went-beyond']), {
      comDias: true,
      comProximaFaixa: false,
    })
    expect(ganhas.map((i) => i.slug)).toEqual(['went-beyond'])
    expect(faltam.some((i) => i.slug.startsWith('went-beyond'))).toBe(false)
  })
  test('a barra de quanto falta só existe para dias seguidos e trilhas', () => {
    expect(andamentoDa('streak-30', { dias: 12, trilhas: 1 })).toEqual({ feito: 12, total: 30 })
    expect(andamentoDa('streak-7', { dias: 12, trilhas: 1 })).toEqual({ feito: 7, total: 7 })
    expect(andamentoDa('streak-30', { dias: null, trilhas: 1 })).toBeNull()
    expect(andamentoDa('track-complete-3', { dias: 1, trilhas: 2 })).toEqual({ feito: 2, total: 3 })
    expect(andamentoDa('track-complete-3', { dias: 1, trilhas: null })).toBeNull()
    expect(andamentoDa('first-lesson', { dias: 1, trilhas: 1 })).toBeNull()
  })
  test('a cor da conquista é a do assunto', () => {
    expect(badgeColor('streak-7')).toBe(badgeColor('streak-365'))
    expect(badgeColor('streak-7')).not.toBe(badgeColor('quiz-perfect'))
    expect(badgeColor('conquista-que-ainda-nao-existe')).toBe('azul')
  })
  test('nenhuma frase usa travessão nem fala com a criança como "a gente ganhou"', () => {
    for (const { ganhou, como } of Object.values(CONQUISTAS)) {
      expect(`${ganhou} ${como}`).not.toMatch(/[—–…]/)
      expect(ganhou).toMatch(/^(Você|Seu)/)
    }
  })
  test('"falta pouco" só aparece com até três dias', () => {
    const com = (current: number) =>
      faltaPoucoPara({ streak: { current } as never, badges: todas() }, true)
    expect(com(3)).toBeNull()
    expect(com(5)).toContain('mais 2 dias seguidos')
    expect(com(6)).toContain('mais 1 dia seguido!')
    expect(faltaPoucoPara({ streak: { current: 6 } as never, badges: todas() }, false)).toBeNull()
  })
})

describe('a ajuda', () => {
  const colecao = (id: string, tone: string, publishedCount = 1) =>
    ({ id, slug: id, title: `Título ${id}`, tone, icon: 'book', publishedCount }) as never
  test('o assunto usa as palavras da criança só quando a ferramenta tem uma coleção', () => {
    expect(
      assuntosDaAjuda(
        [
          colecao('a', 'pinta'),
          colecao('b', 'estudio'),
          colecao('c', 'estudio'),
          colecao('vazia', 'molda', 0),
        ],
        true,
      ).map((i) => i.titulo),
    ).toEqual(['Meu desenho', 'Título b', 'Título c'])
  })
  test('as perguntas vêm primeiro e nada se repete', () => {
    const tutorial = (id: string, collectionId: string, position: number, kind?: string) =>
      ({ id, collectionId, position, kind }) as never
    expect(
      tutoriaisDoInicio(
        [tutorial('1', 'a', 1), tutorial('2', 'a', 2, 'pergunta'), tutorial('3', 'b', 3)],
        [colecao('a', 'pinta'), colecao('b', 'molda')],
      ).map((i) => i.id),
    ).toEqual(['2', '1', '3'])
  })
})

describe('as faixas da pessoa', () => {
  const trilha = (over: Partial<LearnerTrackView>): LearnerTrackView => ({
    id: 'trilha',
    name: 'Criação de Jogos · Faísca',
    objective: '',
    areaSlug: 'criacao-de-jogos',
    ageBand: 'faisca',
    goals: [],
    items: [],
    done: 0,
    total: 4,
    ...over,
  })
  const view = (band: LearnerTracksView['band']['band'], desafios = 1): LearnerTracksView => ({
    band: { band, source: 'age', classEndsOn: null, stale: false },
    official: [
      trilha({ id: 'jogos', ageBand: band ?? 'faisca', done: 2 }),
      trilha({ id: 'arte', ageBand: band ?? 'faisca' }),
    ],
    challenges: {
      band: 'inventor',
      items: Array.from({ length: desafios }, () => ({ done: true })),
    } as never,
    free: [],
    allAges: [],
    review: [
      trilha({ id: 'jogos-f', done: 4 }),
      trilha({ id: 'arte-f', done: 4 }),
      trilha({ id: 'mat-f', done: 1 }),
    ],
  })
  test('por onde passou, onde está e a próxima; a que ficou sem nada feito não aparece', () => {
    expect(
      minhasFaixas(view('construtor'), null).map(({ faixa, estado, frase }) => [
        faixa,
        estado,
        frase,
      ]),
    ).toEqual([
      ['faisca', 'passou', '2 trilhas completas'],
      ['construtor', 'agora', 'Você está aqui, com 1 trilha começada'],
      ['inventor', 'proxima', 'A próxima faixa, com 1 desafio feito'],
    ])
    // Até o Explorador a frase não traz a conta das trilhas.
    expect(minhasFaixas(view('explorador', 0), null).map(({ frase }) => frase)).toEqual([
      '2 trilhas completas',
      'Você está aqui',
      'A próxima faixa',
    ])
  })
  test('sem data de nascimento não há faixas, e no Realizador não há próxima', () => {
    expect(minhasFaixas(view(null), null)).toEqual([])
    expect(minhasFaixas(view('realizador'), null).at(-1)?.estado).toBe('agora')
  })
  test('a trilha completa conta uma vez só', () => {
    const lida = view('construtor')
    expect(completedTracks(lida).map(({ id }) => id)).toEqual(['jogos-f', 'arte-f'])
    expect(completedTracks({ ...lida, free: [lida.review[0] as LearnerTrackView] })).toHaveLength(2)
  })
})

test('o apelido pede de 2 letras a 3 palavras curtas', () => {
  expect(problemaDoApelido(' L ')).toContain('2 letras')
  expect(problemaDoApelido('Lia Maria de Souza')).toContain('sem o sobrenome')
  expect(problemaDoApelido('Lia  Maria')).toBeNull()
})

test('as férias contam o dia de hoje no fuso da criança', () => {
  // 01h UTC do dia 25 ainda é dia 24 em São Paulo.
  expect(periodoDeFerias(3, new Date('2026-12-25T01:00:00Z'))).toEqual({
    from: '2026-12-24',
    to: '2026-12-26',
  })
  expect(periodoDeFerias(1, new Date('2026-12-31T12:00:00Z'))).toEqual({
    from: '2026-12-31',
    to: '2026-12-31',
  })
})

test('o período da viagem é dito por extenso, com quantos dias são', () => {
  expect(fraseDoPeriodo('2027-01-01', '2027-01-05')).toBe('De 1 a 5 de janeiro: 5 dias.')
  expect(fraseDoPeriodo('2027-01-30', '2027-02-02')).toBe(
    'De 30 de janeiro a 2 de fevereiro: 4 dias.',
  )
  expect(fraseDoPeriodo('2027-01-03', '2027-01-03')).toBe('Só 3 de janeiro: 1 dia.')
})
