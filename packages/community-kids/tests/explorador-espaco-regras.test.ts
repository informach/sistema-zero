import { describe, expect, test } from 'bun:test'
import { periodoDeFerias } from '../src/components/kids/explorador/espaco/dias-seguidos'
import { problemaDoApelido } from '../src/components/kids/explorador/espaco/mudar-nome'
import {
  fraseDoAcervo,
  lerAcervoDoExplorador,
  type RotaDoAcervo,
  somarAoAcervo,
} from '../src/lib/acervo-explorador'
import { assuntosDaAjuda, tutoriaisDoInicio } from '../src/lib/ajuda'
import {
  CONQUISTA_EXPLORADOR,
  conquistasDoExplorador,
  faltaPoucoPara,
} from '../src/lib/conquistas-explorador'

const criacao = (itemId: string, itemUpdatedAt: string, extra = {}) => ({
  itemId,
  name: itemId,
  itemUpdatedAt,
  ...extra,
})
const ler = (paginas: Partial<Record<RotaDoAcervo, unknown>>, abertas: string[]) =>
  lerAcervoDoExplorador({
    indice: async (rota) => ({ status: paginas[rota] ? 200 : 503, body: paginas[rota] ?? null }),
    ideias: async () => ({ items: [], complete: true }),
    abertas: new Set(abertas) as never,
  })

describe('acervo do Explorador', () => {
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
      },
      ['estudio-completo', 'pinta'],
    )
    expect(acervo.itens.map((item) => item.titulo)).toEqual(['desenho', 'modelo', 'jogo'])
    expect(acervo.cursores).toEqual({ studio: 'mais' })
    expect(acervo.falhou).toBe(false)
    expect(fraseDoAcervo(acervo)).toBe('Mais de 3 guardadas')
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

describe('conquistas do Explorador', () => {
  const todas = (ganhas: string[] = []) =>
    Object.keys(CONQUISTA_EXPLORADOR).map((slug) => ({
      slug,
      unlockedAt: ganhas.includes(slug) ? '2026-12-01T00:00:00Z' : null,
    })) as Parameters<typeof conquistasDoExplorador>[0]

  test('a sequência escondida pela família some, e a oficina só entra para quem participa', () => {
    const slugs = (opcoes: Parameters<typeof conquistasDoExplorador>[1]) =>
      conquistasDoExplorador(todas(['live-first-encounter']), opcoes)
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
  test('nenhuma frase usa travessão nem fala com a criança como "a gente ganhou"', () => {
    for (const { ganhou, como } of Object.values(CONQUISTA_EXPLORADOR)) {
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

describe('ajuda do Explorador', () => {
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
