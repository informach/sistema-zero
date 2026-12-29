import { expect, test } from 'bun:test'
import { acervoPublicados } from '../src/lib/acervo-marcas'
import { readCreationArchive, readCreationsGrid } from '../src/lib/home-data-read'

/** As criações que estão na conta, das quatro ferramentas, como o Início e o Criar as leem. */
const QUADRO = 'data:image/svg+xml,%3Csvg%2F%3E'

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
          : tool === 'molda'
            ? pagina('ponte', '2026-12-10T10:00:00Z')
            : pagina('canção', '2026-12-08T10:00:00Z'),
    available: ['estudio-completo', 'pinta', 'sonora'],
    plannerAvailable: false,
  })
  expect(acervo.items.map((item) => item.title)).toEqual(['desenho', 'ponte', 'jogo', 'canção'])
  expect(acervo.items.at(-1)).toMatchObject({
    tool: 'sonora',
    href: `/sonora?musica=${encodeURIComponent('canção')}`,
  })
  expect(acervo.items.find((item) => item.title === 'ponte')?.href).toBe('/criar#acervo')
  expect(acervo.complete).toBe(true)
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

test('o quadro do Pensa chega ao Início e às listas com a miniatura desenhada', async () => {
  const read = (async (path: string) => {
    if (path === '/members/pensa/boards')
      return {
        status: 200,
        body: [
          {
            id: '00000000-0000-4000-8000-000000000001',
            title: 'Castelo',
            revision: 2,
            updatedAt: '2026-12-12T10:00:00.000Z',
            thumb: QUADRO,
          },
        ],
      }
    return { status: 503, body: null }
  }) as unknown as Parameters<typeof readCreationsGrid>[0]['read']
  const grade = await readCreationsGrid({ read, editable: () => true })
  const quadro = grade.items.find((item) => item.tool === 'pensa')
  expect(quadro?.coverImageUrl).toBe(QUADRO)
})
