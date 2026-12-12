import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  ConstrutorAcervo,
  quandoComHora,
  quandoFoi,
  tamanhoLegivel,
} from '../src/components/kids/construtor/construtor-acervo'
import { acervoPublicados } from '../src/lib/acervo-marcas'
import { readCreationArchive } from '../src/lib/home-data-read'

afterEach(cleanup)

const criacao = (
  title: string,
  tool: 'estudio-completo' | 'pinta' | 'pensa',
  updatedAt: string,
) => ({
  kind: 'creation' as const,
  title,
  href: `/abrir/${title}`,
  description: '',
  coverImageUrl: null,
  updatedAt,
  tool,
})

test('quando foi: hoje, ontem, o dia da semana e depois a data', () => {
  const agora = new Date(2026, 11, 11, 15)
  expect(quandoFoi(new Date(2026, 11, 11, 9).toISOString(), agora)).toBe('hoje')
  expect(quandoFoi(new Date(2026, 11, 10, 22).toISOString(), agora)).toBe('ontem')
  expect(quandoFoi(new Date(2026, 11, 7, 10).toISOString(), agora)).toBe('segunda')
  expect(quandoFoi(new Date(2026, 10, 20).toISOString(), agora)).toContain('20')
  expect(quandoFoi('não é data', agora)).toBe('')
})

test('o acervo numa lista só, com os filtros das ferramentas que têm criação', () => {
  const view = render(
    <ConstrutorAcervo
      completo
      criacoes={[
        criacao('Coleta na floresta', 'estudio-completo', '2026-12-11T10:00:00Z'),
        criacao('Herói em 4 quadros', 'pinta', '2026-12-10T10:00:00Z'),
      ]}
    />,
  )
  expect(view.getAllByRole('listitem')).toHaveLength(2)
  expect(view.getByRole('button', { name: 'Tudo' }).getAttribute('aria-pressed')).toBe('true')
  expect(view.queryByRole('button', { name: 'Molda' }) === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Pinta' }))
  expect(view.getAllByRole('listitem')).toHaveLength(1)
  expect(view.getByRole('link', { name: 'Abrir Herói em 4 quadros' }).getAttribute('href')).toBe(
    '/abrir/Herói em 4 quadros',
  )
})

test('o leitor junta as ferramentas da mais nova para a mais antiga', async () => {
  const pagina = (name: string, itemUpdatedAt: string) => ({
    status: 200,
    body: { items: [{ itemId: name, name, itemUpdatedAt }], nextCursor: null },
  })
  const acervo = await readCreationArchive({
    read: (async (path: string) =>
      path === '/members/pensa/boards'
        ? { status: 200, body: [] }
        : { status: 500, body: null }) as never,
    cloudIndex: async (tool) =>
      tool === 'pinta'
        ? pagina('desenho', '2026-12-11T10:00:00Z')
        : tool === 'studio'
          ? pagina('jogo', '2026-12-09T10:00:00Z')
          : pagina('ponte', '2026-12-10T10:00:00Z'),
    available: ['estudio-completo', 'pinta'],
    plannerAvailable: false,
  })
  expect(acervo.items.map((item) => item.title)).toEqual(['desenho', 'ponte', 'jogo'])
  expect(acervo.items.find((item) => item.title === 'ponte')?.href).toBe('/criar#acervo')
  expect(acervo.complete).toBe(true)
})

test('Inventor: o formato de cada criação e quando mudou com a hora', () => {
  const agora = new Date(2026, 11, 11, 15)
  expect(quandoComHora(new Date(2026, 11, 10, 19, 40).toISOString(), agora)).toBe('ontem às 19h40')
  expect(quandoComHora('não é data', agora)).toBe('')
  const view = render(
    <ConstrutorAcervo
      completo
      inventor
      criacoes={[
        {
          ...criacao('Estação Órbita', 'estudio-completo', '2026-12-11T10:00:00Z'),
          bytes: 123_456,
        },
        criacao('Plano', 'pensa', '2026-12-10T10:00:00Z'),
      ]}
    />,
  )
  expect(view.getByText(/Projeto do Estúdio · editável · 123 KB/)).toBeTruthy()
  // O Pensa não manda tamanho: nada é inventado.
  expect(view.getByText(/Quadro do Pensa · editável/).textContent?.includes('KB')).toBe(false)
  expect(tamanhoLegivel(800)).toBe('800 B')
  expect(tamanhoLegivel(1_400_000)).toBe('1,4 MB')
  expect(
    view.getByRole('link', { name: 'Abrir Estação Órbita' }).className.includes('fx-botao--in'),
  ).toBe(true)
})

test('os selos vêm em duas leituras em lote: Publicado no Estúdio e Imagem no Pinta', async () => {
  const pagina = (itemId: string, itemUpdatedAt: string) => ({
    status: 200,
    body: { items: [{ itemId, name: itemId, itemUpdatedAt }], nextCursor: null },
  })
  const pedidos: string[][] = []
  let leiturasDeImagem = 0
  const acervo = await readCreationArchive({
    read: (async (path: string) =>
      path === '/members/pensa/boards'
        ? { status: 200, body: [] }
        : { status: 500, body: null }) as never,
    cloudIndex: async (tool) =>
      tool === 'pinta'
        ? pagina('desenho-1', '2026-12-11T10:00:00Z')
        : tool === 'studio'
          ? pagina('jogo-1', '2026-12-10T10:00:00Z')
          : { status: 200, body: { items: [], nextCursor: null } },
    available: ['estudio-completo', 'pinta'],
    plannerAvailable: false,
    marcas: {
      async publicados(ids) {
        pedidos.push([...ids])
        return new Map([['jogo-1', '/mural-dos-criadores?thread=t1']])
      },
      async imagens() {
        leiturasDeImagem += 1
        return new Map([['desenho-1', { formato: 'gif', exportadoEm: '2026-12-11T12:00:00.000Z' }]])
      },
    },
  })
  expect(pedidos).toEqual([['jogo-1']])
  expect(leiturasDeImagem).toBe(1)
  expect(acervo.items.find((item) => item.itemId === 'jogo-1')?.publicado).toEqual({
    href: '/mural-dos-criadores?thread=t1',
  })
  expect(acervo.items.find((item) => item.itemId === 'desenho-1')?.imagem).toEqual({
    formato: 'gif',
    exportadoEm: '2026-12-11T12:00:00.000Z',
  })
  // O selo de uma ferramenta nunca vai para a criação de outra.
  expect(acervo.items.find((item) => item.itemId === 'desenho-1')?.publicado).toBeUndefined()
})

test('selo que não carregou some, e a criação continua na lista', async () => {
  const acervo = await readCreationArchive({
    read: (async () => ({ status: 200, body: [] })) as never,
    cloudIndex: async (tool) => ({
      status: 200,
      body: {
        items:
          tool === 'studio'
            ? [{ itemId: 'jogo-1', name: 'Jogo', itemUpdatedAt: '2026-12-10T10:00:00Z' }]
            : [],
        nextCursor: null,
      },
    }),
    available: ['estudio-completo'],
    plannerAvailable: false,
    marcas: {
      publicados: async () => {
        throw new Error('hub fora do ar')
      },
      imagens: async () => new Map(),
    },
  })
  expect(acervo.items).toHaveLength(1)
  expect(acervo.items[0]?.publicado).toBeUndefined()
})

test('só o post no ar vira "Publicado"; resposta torta não inventa selo', () => {
  const url = (slug: string, threadId: string) => `/${slug}?thread=${threadId}`
  const posts = acervoPublicados(
    {
      items: [
        {
          projectId: 'no-ar',
          threadId: '11111111-1111-4111-8111-111111111111',
          playId: null,
          status: 'visible',
          wall: { slug: 'mural-dos-criadores' },
        },
        {
          projectId: 'na-fila',
          threadId: '22222222-2222-4222-8222-222222222222',
          playId: null,
          status: 'pending',
          wall: { slug: 'mural-dos-criadores' },
        },
      ],
    },
    url,
  )
  expect([...posts]).toEqual([
    ['no-ar', '/mural-dos-criadores?thread=11111111-1111-4111-8111-111111111111'],
  ])
  expect(() => acervoPublicados({ itens: [] }, url)).toThrow()
})

test('a lista mostra Publicado com o Ver do post e Imagem com o formato', () => {
  const view = render(
    <ConstrutorAcervo
      completo
      criacoes={[
        {
          ...criacao('Coleta na floresta', 'estudio-completo', '2026-12-11T10:00:00Z'),
          publicado: { href: '/mural-dos-criadores?thread=t1' },
        },
        {
          ...criacao('Herói em 4 quadros', 'pinta', '2026-12-10T10:00:00Z'),
          imagem: { formato: 'png', exportadoEm: '2026-12-10T12:00:00Z' },
        },
        criacao('Plano', 'pensa', '2026-12-09T10:00:00Z'),
      ]}
    />,
  )
  expect(view.getAllByText('Publicado')).toHaveLength(1)
  expect(
    view.getByRole('link', { name: 'Ver Coleta na floresta no Mural' }).getAttribute('href'),
  ).toBe('/mural-dos-criadores?thread=t1')
  expect(view.getByText(/PNG baixada/).textContent).toContain('PNG')
  expect(view.queryAllByRole('link', { name: /^Ver / })).toHaveLength(1)
})
