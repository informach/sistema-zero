import { afterEach, expect, mock, test } from 'bun:test'
import {
  EXPLORADOR_BASICO_ISLANDS,
  EXPLORADOR_BASICO_PAGINAS,
  EXPLORADOR_BASICO_STOPS,
} from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { EXPLORADOR_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-financas'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { ACTIVITY_INTERACTION_VERSION } from '@sistemazero/core/activity-interactions'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { PLAYER_IDS, playerView } from './activity-player-view'

// Os jogos da Faísca no Kids: a abertura da atividade e a trilha da biblioteca, com HTTP de mentira.
const pushes: string[] = []
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
}))
mock.module('next/link', () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string
    children: ReactNode
    prefetch?: boolean
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
const { renderNaFaixa } = await import('../support/plataforma')
const render = renderNaFaixa('faisca')
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)
const { LibraryActivities } = await import(
  '../../src/app/(app)/bibliotecas/[libraryId]/library-activities'
)
const originalFetch = globalThis.fetch
function network(read: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => read(String(input), init),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  pushes.length = 0
})

const props = {
  subjectKey: 'child',
  activityId: PLAYER_IDS.activity,
  revisionId: PLAYER_IDS.revision,
  libraryId: PLAYER_IDS.library,
}
const pistas = FAISCA_BASICO_ACTIVITIES[9]
function gameSheet(
  game: (typeof FAISCA_BASICO_ACTIVITIES)[number] | undefined = pistas,
  instructions = 'Ajude o Zappy a achar o monstrinho escondido.',
) {
  const base = playerView().content
  return {
    ...props,
    libraryAccess: {
      libraryId: PLAYER_IDS.library,
      title: 'Matemática · Faísca · Básico',
      description: '',
      libraryLicenseId: PLAYER_IDS.license,
    },
    withdrawn: false,
    variants: [{ id: PLAYER_IDS.variant, title: 'Jogar' }],
    content: {
      ...base,
      title: game?.title,
      startingInstructions: instructions,
      steps: game?.rounds.map((round, index) => ({
        id: `9a000000-0000-4000-8000-00000000000${index + 1}`,
        title: `Rodada ${index + 1}`,
        learnerDocument: base.steps[0]?.learnerDocument,
        workspace: {
          kind: 'interactive',
          interaction: {
            version: ACTIVITY_INTERACTION_VERSION,
            kind: 'faisca_game',
            prompt: round.prompt,
            hints: round.hints,
            config: round.config,
          },
        },
        criterionIds: [],
        assets: [],
      })),
    },
  }
}

test('a atividade de jogo abre com a brincadeira, as 3 rodadas, o Vamos! e a gaveta do adulto', async () => {
  const posts: unknown[] = []
  network((url, init) => {
    if (init?.method === 'POST') {
      posts.push(JSON.parse(String(init.body)))
      return Response.json({ attempt: { id: PLAYER_IDS.attempt } })
    }
    if (url.includes('/tentativas?')) return Response.json([])
    return Response.json(gameSheet())
  })
  render(<ActivitySheet {...props} />)
  const vamos = await screen.findByRole('button', { name: 'Vamos!' })
  expect(screen.getByRole('heading', { name: 'Quem é o monstrinho?' })).toBeTruthy()
  const rodadas = screen.getByRole('list', { name: '3 rodadas' })
  expect(within(rodadas).getAllByRole('listitem')).toHaveLength(3)
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
  // A gaveta do adulto fala de raciocínio; o objetivo olímpico fica só com a equipe.
  // A tela de jogo: a parada da trilha na barra e o próprio jogo parado no lugar do ícone.
  expect(screen.getByText('Ilha 3 · Tempo, pistas e descobertas')).toBeTruthy()
  expect(screen.getByRole('figure', { name: 'Veja como joga' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Voltar ao mapa da trilha' })).toBeTruthy()
  expect(screen.queryByText('Bibliotecas')).toBeNull()
  // Na abertura há dois: na barra (computador) e embaixo (celular).
  fireEvent.click(screen.getAllByRole('button', { name: 'Para o adulto' })[0] as HTMLElement)
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('Eliminar o que não serve')
  expect(adulto.textContent).toContain('Ainda não começou: 0 de 3 rodadas')
  fireEvent.click(within(adulto).getByRole('button', { name: 'Fechar' }))
  expect(document.body.textContent?.toLowerCase()).not.toContain('olimp')
  // Nada da solução chega à abertura.
  expect(JSON.stringify(gameSheet())).not.toContain('"solution"')
  fireEvent.click(vamos)
  await waitFor(() => expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}`]))
  expect(posts[0]).toMatchObject({ revisionId: PLAYER_IDS.revision, variantId: PLAYER_IDS.variant })
})

test('com o jogo começado, a abertura oferece continuar', async () => {
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([
          {
            attemptId: PLAYER_IDS.attempt,
            activityId: PLAYER_IDS.activity,
            libraryId: PLAYER_IDS.library,
            activityTitle: 'Quem é o monstrinho?',
            state: 'in_progress',
            sharedSessionId: null,
            updatedAt: '2026-12-15T00:00:00Z',
          },
        ])
      : Response.json(gameSheet()),
  )
  render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Continuar o jogo' }))
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}`])
})

const id = (n: number) => `9b000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const item = (n: number, title: string) => ({
  activityId: id(n),
  revisionId: PLAYER_IDS.revision,
  number: n,
  title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: [{ id: PLAYER_IDS.variant, title: 'Jogar' }],
  levels: null,
})
const attempt = (n: number, state: string) => ({
  attemptId: id(100 + n),
  activityId: id(n),
  libraryId: PLAYER_IDS.library,
  activityTitle: 'x',
  state,
  sharedSessionId: null,
  updatedAt: '2026-12-15T00:00:00Z',
})

const INTERMEDIARIO = '9d000000-0000-4000-8000-000000000002'
const AVANCADO = '9d000000-0000-4000-8000-000000000003'
const EXPLORADOR = '9d000000-0000-4000-8000-000000000004'
/** A casa da criança (`/api/bibliotecas`): as bibliotecas (para o nível) e as tentativas. */
const casa = (attempts: unknown[]) => ({
  libraries: {
    items: [
      {
        libraryId: PLAYER_IDS.library,
        title: 'Matemática · Faísca · Básico',
        description: '',
        libraryLicenseId: PLAYER_IDS.license,
      },
      {
        libraryId: INTERMEDIARIO,
        title: 'Matemática · Faísca · Intermediário',
        description: '',
        libraryLicenseId: PLAYER_IDS.license,
      },
      {
        libraryId: AVANCADO,
        title: 'Matemática · Faísca · Avançado',
        description: '',
        libraryLicenseId: PLAYER_IDS.license,
      },
      {
        libraryId: EXPLORADOR,
        title: 'Matemática · Explorador · Básico',
        description: '',
        libraryLicenseId: PLAYER_IDS.license,
      },
    ],
    hasMore: false,
    nextCursor: null,
  },
  attempts,
})
const paradas = () =>
  within(screen.getByRole('list', { name: 'Paradas da trilha' }))
    .getAllByRole('link')
    .map((link) => link.getAttribute('aria-label'))

for (const falha of [false, true]) {
  test(`o mapa mantém as estrelas quando a próxima página de níveis ${falha ? 'falha' : 'chega'}`, async () => {
    const items = FAISCA_BASICO_ACTIVITIES.map((activity) => item(activity.number, activity.title))
    const inicio = casa([attempt(1, 'completed')])
    const cursor = {
      kind: 'libraries',
      libraryId: null,
      createdAt: '2026-12-15T00:00:00.000000Z',
      id: id(500),
    }
    const outras = Array.from({ length: 18 }, (_, n) => ({
      libraryId: id(500 + n),
      title: `Outra ${n}`,
      description: '',
      libraryLicenseId: PLAYER_IDS.license,
    }))
    const consultas: string[] = []
    network((url) => {
      if (url === '/api/bibliotecas')
        return Response.json({
          ...inicio,
          libraries: {
            items: [...inicio.libraries.items.slice(0, 2), ...outras],
            hasMore: true,
            nextCursor: cursor,
          },
        })
      if (url.startsWith('/api/bibliotecas?')) {
        consultas.push(url)
        if (falha) return new Response(null, { status: 503 })
        return Response.json({
          libraries: {
            items: inicio.libraries.items.slice(2, 3),
            hasMore: false,
            nextCursor: null,
          },
          attempts: [],
        })
      }
      return Response.json({ items, hasMore: false, nextCursor: null })
    })
    render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
    await waitFor(() => expect(consultas).toHaveLength(1))
    expect(
      JSON.parse(
        new URL(consultas[0] ?? '', 'https://kids.test').searchParams.get('after') ?? 'null',
      ),
    ).toEqual(cursor)
    if (!falha)
      expect((await screen.findByRole('link', { name: 'Mistérios' })).getAttribute('href')).toBe(
        `/bibliotecas/${AVANCADO}`,
      )
    expect(await screen.findByRole('link', { name: 'Surpresas' })).toBeTruthy()
    expect(screen.getByRole('status', { name: '3 estrelas' })).toBeTruthy()
  })
}

test('as estrelas do mapa voltam mesmo depois de 50 outras tentativas', async () => {
  const items = FAISCA_BASICO_ACTIVITIES.map((a) => item(a.number, a.title))
  network((url) => {
    if (url === '/api/bibliotecas')
      return Response.json(
        casa(
          Array.from({ length: 50 }, (_, i) => ({
            ...attempt(30 + i, 'completed'),
            libraryId: INTERMEDIARIO,
          })),
        ),
      )
    if (url === `/api/bibliotecas/tentativas?libraryId=${PLAYER_IDS.library}`)
      return Response.json([attempt(1, 'completed'), attempt(2, 'paused')])
    if (url === `/api/bibliotecas/tentativas/${id(102)}`)
      return Response.json({ interactions: [{ stepId: 'r1', result: 'passed' }] })
    return Response.json({ items, hasMore: false, nextCursor: null })
  })
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  expect(await screen.findByRole('status', { name: '4 estrelas' })).toBeTruthy()
  expect(paradas()[1]).toContain('começada, 1 de 3 estrelas')
})

test('a biblioteca dos jogos vira o mapa: trilha de 13 paradas, estrelas, nível e o Zappy', async () => {
  // O acervo chega fora de ordem: a trilha segue a ordem das paradas.
  const items = [...FAISCA_BASICO_ACTIVITIES]
    .reverse()
    .map((activity) => item(activity.number, activity.title))
  const seen: string[] = []
  network((url) => {
    seen.push(url)
    if (url === '/api/bibliotecas')
      return Response.json(
        casa([attempt(1, 'completed'), attempt(2, 'completed'), attempt(3, 'paused')]),
      )
    // A parada começada: duas rodadas certas (a mesma duas vezes conta uma).
    if (url === `/api/bibliotecas/tentativas/${id(103)}`)
      return Response.json({
        interactions: [
          { stepId: 'r1', result: 'passed' },
          { stepId: 'r1', result: 'passed' },
          { stepId: 'r2', result: 'passed' },
          { stepId: 'r3', result: 'failed' },
        ],
      })
    return Response.json({ items, hasMore: false, nextCursor: null })
  })
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  await screen.findByRole('list', { name: 'Paradas da trilha' })
  await waitFor(() => expect(screen.getByRole('status', { name: '8 estrelas' })).toBeTruthy())
  expect(paradas().slice(0, 5)).toEqual([
    'Parada 1: Cada passarinho no seu ninho, feita, 3 de 3 estrelas',
    'Parada 2: O barquinho dos sapos, feita, 3 de 3 estrelas',
    'Parada 3: A balança das maçãs, começada, 2 de 3 estrelas',
    'Parada 4: O colar que se repete, para jogar, 0 de 3 estrelas',
    'Parada 5: Gira e encaixa, para jogar, 0 de 3 estrelas',
  ])
  expect(paradas()).toHaveLength(13)
  const agora = screen.getByRole('link', { name: /^Parada 3:/ })
  expect(agora.getAttribute('aria-current')).toBe('step')
  expect(agora.getAttribute('href')).toBe(
    `/bibliotecas/atividade/${id(3)}?revisao=${PLAYER_IDS.revision}&biblioteca=${PLAYER_IDS.library}`,
  )
  // A barra: voltar, o nome da ilha, o seletor (Bichinhos marcado) e o Ouvir com a fala do Zappy.
  expect(screen.getByRole('heading', { level: 1, name: 'A Ilha dos Bichinhos' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Voltar às bibliotecas' }).getAttribute('href')).toBe(
    '/bibliotecas',
  )
  const nivel = screen.getByRole('navigation', { name: 'Nível' })
  expect(within(nivel).getByRole('link', { current: 'page' }).textContent).toBe('Bichinhos')
  expect(within(nivel).getByRole('link', { name: 'Surpresas' }).getAttribute('href')).toBe(
    `/bibliotecas/${INTERMEDIARIO}`,
  )
  expect(screen.getByText('Toque numa parada para brincar. Eu estou na 3!')).toBeTruthy()
  // A lista comum e o cabeçalho "Atividades" saem: a página é o mapa.
  expect(screen.queryByText('Ver a atividade')).toBeNull()
  expect(screen.queryByRole('heading', { name: 'Atividades' })).toBeNull()
  expect(seen).not.toContain(`/api/bibliotecas/tentativas/${id(101)}`)
})

test('uma atividade fora da trilha devolve a lista comum', async () => {
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(casa([]))
      : Response.json({
          items: [item(1, 'Cada passarinho no seu ninho'), item(30, 'Outra atividade')],
          hasMore: false,
          nextCursor: null,
        }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  await screen.findByText('Outra atividade')
  expect(screen.queryByRole('list', { name: 'Paradas da trilha' })).toBeNull()
  expect(screen.getByRole('heading', { name: 'Atividades' })).toBeTruthy()
  expect(screen.getAllByText('Ver a atividade')).toHaveLength(2)
})

test('Aprender abre a mesma trilha de 13 jogos com progresso, revisão e volta à origem', async () => {
  const { LibraryStep } = await import('../../src/components/kids/band-tracks/library-step')
  const activities = [...FAISCA_BASICO_ACTIVITIES].reverse().map((a) => ({
    id: id(a.number),
    title: a.title,
    revisionId: PLAYER_IDS.revision,
    done: a.number === 1,
  }))
  const trackId = id(61)
  const consultas: string[] = []
  network((url) => {
    consultas.push(url)
    if (url === '/api/bibliotecas')
      return Response.json(
        casa([attempt(1, 'paused'), attempt(3, 'paused'), attempt(4, 'created')]),
      )
    if (url === `/api/bibliotecas/tentativas/${id(103)}`)
      return Response.json({ interactions: [{ stepId: 'r1', result: 'passed' }] })
    return new Response('sem dados', { status: 200 })
  })
  render(
    <LibraryStep
      trackId={trackId}
      trackName="Matemática"
      faixa="faisca"
      item={{
        kind: 'library',
        id: PLAYER_IDS.library,
        slug: null,
        title: 'Matemática · Faísca · Básico',
        subtitle: null,
        coverImageUrl: null,
        ageBand: 'faisca',
        done: false,
        lessons: null,
        activity: null,
        library: { libraryId: PLAYER_IDS.library, activities, done: 1, total: 13 },
      }}
    />,
  )
  expect(paradas()).toHaveLength(13)
  expect(paradas()[0]).toBe('Parada 1: Cada passarinho no seu ninho, feita, 3 de 3 estrelas')
  const atual = await screen.findByRole('link', {
    name: 'Parada 3: A balança das maçãs, começada, 1 de 3 estrelas',
  })
  expect(atual.getAttribute('aria-current')).toBe('step')
  expect(paradas()[1]).toContain('para jogar')
  expect(paradas()[3]).toContain('começada, 0 de 3 estrelas')
  expect(consultas).not.toContain(`/api/bibliotecas/tentativas/${id(101)}`)
  expect(atual.getAttribute('href')).toBe(
    `/bibliotecas/atividade/${id(3)}?revisao=${PLAYER_IDS.revision}&biblioteca=${PLAYER_IDS.library}&de=trilha-${trackId}`,
  )
})

test('o Intermediário abre com o que a parada treina, o cartão de desafio e o jogo do Básico para rever', async () => {
  const onibus = FAISCA_INTERMEDIARIO_ACTIVITIES[1] as never
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([])
      : Response.json(gameSheet(onibus, 'Quantas pessoas ficam no ônibus?')),
  )
  render(<ActivitySheet {...props} />)
  await screen.findByRole('button', { name: 'Vamos!' })
  expect(screen.getByLabelText(/Cartão de desafio/)).toBeTruthy()
  // Na abertura há dois: na barra (computador) e embaixo (celular).
  fireEvent.click(screen.getAllByRole('button', { name: 'Para o adulto' })[0] as HTMLElement)
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('Entra, sai e volta o filme')
  expect(adulto.textContent).toContain('cartão de desafio')
  expect(adulto.textContent).toContain('“O barquinho dos sapos”')
  expect(JSON.stringify(gameSheet(onibus))).not.toContain('"solution"')
  expect(JSON.stringify(gameSheet(onibus))).not.toContain('reasons')
})

test('a biblioteca do Intermediário vira o mapa nas cores das ilhas (azul, verde, roxa e o 3D)', async () => {
  const items = [...FAISCA_INTERMEDIARIO_ACTIVITIES]
    .reverse()
    .map((activity) => item(activity.number, activity.title))
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(casa([{ ...attempt(1, 'completed'), libraryId: INTERMEDIARIO }]))
      : Response.json({ items, hasMore: false, nextCursor: null }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={INTERMEDIARIO} />)
  await screen.findByRole('list', { name: 'Paradas da trilha' })
  await waitFor(() => expect(screen.getByRole('status', { name: '3 estrelas' })).toBeTruthy())
  // As cores do mapa aprovado: Ilha 1 azul, Ilha 2 verde, Ilha 3 roxa; a parada 13 em azul-marinho.
  const cor = (n: number) =>
    screen.getByRole('link', { name: new RegExp(`^Parada ${n}:`) }).getAttribute('style')
  expect(cor(1)).toContain('#1b5cf3')
  expect(cor(5)).toContain('#0d874b')
  expect(cor(9)).toContain('#6d3bf5')
  expect(cor(13)).toContain('#0f1a33')
  expect(paradas()).toHaveLength(13)
  expect(
    screen.getByRole('link', { name: 'Parada 2: O ônibus da Debinha, a próxima, 0 de 3 estrelas' }),
  ).toBeTruthy()
  expect(
    within(screen.getByRole('navigation', { name: 'Nível' })).getByRole('link', {
      current: 'page',
    }).textContent,
  ).toBe('Surpresas')
  expect(
    screen.getByText(
      'Esta é a Ilha das Surpresas! Agora cada jogo junta duas ideias. Eu estou na 2!',
    ),
  ).toBeTruthy()
})

test('o Avançado abre com o que a parada treina, o cartão A–E e o jogo do Intermediário para rever', async () => {
  const dominos = FAISCA_AVANCADO_ACTIVITIES[6] as never
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([])
      : Response.json(gameSheet(dominos, 'Dá para cobrir tudo com dominós?')),
  )
  render(<ActivitySheet {...props} />)
  await screen.findByRole('button', { name: 'Vamos!' })
  expect(
    screen.getByText('Cada dominó cobre duas casas. Será que sempre dá para cobrir tudo?'),
  ).toBeTruthy()
  expect(screen.getByLabelText(/Cartão A–E/)).toBeTruthy()
  fireEvent.click(screen.getAllByRole('button', { name: 'Para o adulto' })[0] as HTMLElement)
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('cartão de desafio')
  expect(adulto.textContent).toContain('vale rever o jogo do Intermediário')
  expect(adulto.textContent).toContain('“A peça que sobra”')
  expect(JSON.stringify(gameSheet(dominos))).not.toContain('"solution"')
})

test('a biblioteca do Avançado vira o mapa lilás, com as 13 paradas e a fala do nível', async () => {
  const items = [...FAISCA_AVANCADO_ACTIVITIES]
    .reverse()
    .map((activity) => item(activity.number, activity.title))
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(casa([{ ...attempt(1, 'completed'), libraryId: AVANCADO }]))
      : Response.json({ items, hasMore: false, nextCursor: null }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={AVANCADO} />)
  await screen.findByRole('list', { name: 'Paradas da trilha' })
  await waitFor(() => expect(screen.getByRole('status', { name: '3 estrelas' })).toBeTruthy())
  const mapa = screen.getByRole('region', { name: 'Mapa · A Ilha dos Mistérios' })
  expect(mapa.getAttribute('style')).toMatch(/#e3dcfa|rgb\(227, 220, 250\)/i)
  expect(paradas()).toHaveLength(13)
  expect(
    screen.getByRole('link', {
      name: 'Parada 2: O elevador da Debinha, a próxima, 0 de 3 estrelas',
    }),
  ).toBeTruthy()
  const cor = (n: number) =>
    screen.getByRole('link', { name: new RegExp(`^Parada ${n}:`) }).getAttribute('style')
  expect(cor(1)).toContain('#1b5cf3')
  expect(cor(13)).toContain('#0f1a33')
  expect(
    within(screen.getByRole('navigation', { name: 'Nível' })).getByRole('link', {
      current: 'page',
    }).textContent,
  ).toBe('Mistérios')
  expect(
    screen.getByText(
      'Esta é a Ilha dos Mistérios! Aqui você inventa, acha todos e descobre quando eu erro. Eu estou na 2!',
    ),
  ).toBeTruthy()
})

/** Uma página do acervo, do tamanho pedido em `limit`, como o servidor manda. */
function paginaDoAcervo<T extends { activityId: string }>(url: string, items: readonly T[]) {
  const pedido = new URL(url, 'http://kids.test').searchParams
  const depois = pedido.get('after')
  const limite = Number(pedido.get('limit') ?? 20)
  const inicio = depois ? items.findIndex((i) => i.activityId === JSON.parse(depois).id) + 1 : 0
  const pagina = items.slice(inicio, inicio + limite)
  const ultimo = pagina.at(-1)
  const hasMore = inicio + limite < items.length
  return {
    items: pagina,
    hasMore,
    nextCursor:
      hasMore && ultimo
        ? {
            kind: 'activities',
            libraryId: '9d000000-0000-4000-8000-000000000001',
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: ultimo.activityId,
          }
        : null,
  }
}

test('a biblioteca do Explorador vira o mapa da expedição: 32 paradas, 8 acampamentos e o Dedé', async () => {
  // O mesmo nível (Básico) da Faísca: a trilha vem do perfil, reconhecida pelos títulos.
  const items = [...EXPLORADOR_BASICO_STOPS].reverse().map((stop) => item(stop.number, stop.title))
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(casa([]))
      : Response.json(paginaDoAcervo(url, items)),
  )
  const { container } = render(<LibraryActivities subjectKey="child" libraryId={EXPLORADOR} />)
  await screen.findByRole('list', { name: 'Paradas da trilha' })
  const total = EXPLORADOR_BASICO_STOPS.length * 3
  await waitFor(() =>
    expect(screen.getByRole('status', { name: `0 de ${total} estrelas` })).toBeTruthy(),
  )
  expect(screen.getByRole('region', { name: 'Mapa · A Floresta dos Números' })).toBeTruthy()
  expect(paradas()).toHaveLength(EXPLORADOR_BASICO_STOPS.length)
  const [primeira] = EXPLORADOR_BASICO_STOPS
  expect(paradas()[0]).toBe(`Parada 1: ${primeira?.title}, a próxima, 0 de 3 estrelas`)
  // Cada acampamento com a sua cor.
  const cores = [
    '#1b5cf3',
    '#0b7a54',
    '#6d3bf5',
    '#c2410c',
    '#a3195b',
    '#0b6b84',
    '#855700',
    '#b4232c',
  ]
  for (const stop of EXPLORADOR_BASICO_STOPS) {
    const link = screen.getByRole('link', { name: new RegExp(`^Parada ${stop.number}:`) })
    expect(link.getAttribute('style')).toContain(cores[stop.island - 1] ?? 'sem cor')
  }
  for (const acampamento of EXPLORADOR_BASICO_ISLANDS)
    expect(screen.getByText(new RegExp(`^Acampamento ${acampamento.number} · `))).toBeTruthy()
  // O Dedé (decorativo) fica na parada de agora.
  expect(
    container.querySelector('img[src="/ilustra/dede-flat.webp"]')?.getAttribute('alt') ?? null,
  ).toBe('')
  expect(screen.getByRole('heading', { level: 1, name: 'A Floresta dos Números' })).toBeTruthy()
  expect(screen.getByText('Expedição dos Números · 1 de 3')).toBeTruthy()
  // O Começar abre a parada de agora, a mesma do link dela no mapa.
  const comecar = screen.getByRole('link', { name: `Começar: ${primeira?.title}` })
  expect(comecar.getAttribute('href')).toBe(
    screen.getByRole('link', { name: /^Parada 1:/ }).getAttribute('href'),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Para o adulto' }))
  expect(screen.getByText('O que cada parada treina')).toBeTruthy()
  // Sem o seletor de nível: o Explorador só tem o Básico e não se mistura com a Faísca.
  expect(screen.queryByRole('navigation', { name: 'Nível' })).toBeNull()
  expect(
    screen.getAllByText(
      'Bem-vindo à expedição! Cada parada é um jogo de três rodadas. Comece pela 1.',
    ).length,
  ).toBeGreaterThan(0)
})

test('o jogo do Explorador abre no acampamento, com a fala da parada e o cartão A–E desenhado', async () => {
  const [loja] = EXPLORADOR_BASICO_ACTIVITIES
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([])
      : Response.json(gameSheet(loja as never, 'Arrume as figurinhas.')),
  )
  render(<ActivitySheet {...props} />)
  await screen.findByRole('button', { name: 'Vamos!' })
  const acampamento = EXPLORADOR_BASICO_ISLANDS.find(
    (each) => each.number === EXPLORADOR_BASICO_STOPS[0]?.island,
  )
  expect(
    screen.getByText(`Acampamento ${acampamento?.number} · ${acampamento?.title}`),
  ).toBeTruthy()
  expect(screen.getByText(EXPLORADOR_BASICO_PAGINAS[1]?.fala ?? '')).toBeTruthy()
  expect(
    within(screen.getByRole('list', { name: '3 rodadas' })).getAllByRole('listitem'),
  ).toHaveLength(3)
  expect(screen.getByLabelText(/Cartão A–E/)).toBeTruthy()
  expect(JSON.stringify(gameSheet(loja as never))).not.toContain('"solution"')
})

test('a biblioteca da Educação financeira vira o mapa amarelo: 4 ilhas, 9 paradas e o Desafio da Faísca', async () => {
  const FINANCAS = '9d000000-0000-4000-8000-000000000004'
  const items = [...FAISCA_FINANCAS_BASICO_ACTIVITIES]
    .reverse()
    .map((activity) => item(activity.number, activity.title))
  const daCasa = casa([{ ...attempt(1, 'completed'), libraryId: FINANCAS }])
  daCasa.libraries.items.push({
    libraryId: FINANCAS,
    title: 'Educação financeira • Faísca • Básico',
    description: '',
    libraryLicenseId: PLAYER_IDS.license,
  })
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(daCasa)
      : Response.json({ items, hasMore: false, nextCursor: null }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={FINANCAS} />)
  await screen.findByRole('list', { name: 'Paradas da trilha' })
  await waitFor(() => expect(screen.getByRole('status', { name: '3 estrelas' })).toBeTruthy())
  const mapa = screen.getByRole('region', { name: 'Mapa · O Mercadinho da Vila' })
  expect(mapa.getAttribute('style')).toMatch(/#fff0b8|rgb\(255, 240, 184\)/i)
  expect(paradas()).toHaveLength(9)
  expect(screen.getByRole('link', { name: /^Parada 1: Troca-troca, feita/ })).toBeTruthy()
  expect(
    screen.getByRole('link', {
      name: 'Parada 2: Mercadinho do piquenique, a próxima, 0 de 3 estrelas',
    }),
  ).toBeTruthy()
  const cor = (n: number) =>
    screen.getByRole('link', { name: new RegExp(`^Parada ${n}:`) }).getAttribute('style')
  expect(cor(1)).toContain('#1b5cf3')
  expect(cor(7)).toContain('#b45309')
  expect(cor(9)).toContain('#0f1a33')
  // A barra diz o nome da biblioteca e não mostra os níveis da Matemática.
  expect(screen.getByRole('heading', { level: 1, name: 'O Mercadinho da Vila' })).toBeTruthy()
  expect(screen.queryByRole('navigation', { name: 'Nível' })).toBeNull()
  expect(
    screen.getByText('Toque numa parada para brincar com as moedinhas. Eu estou na 2!'),
  ).toBeTruthy()
})

test('Financeira intermediária agrupa os 16 jogos em pares e preserva cada revisão no link', async () => {
  const { PLANOS_FINANCEIROS } = await import(
    '@sistemazero/core/activity-games/catalog-planejamento'
  )
  const libraryId = '9d000000-0000-4000-8000-000000000005'
  const items = PLANOS_FINANCEIROS.map((activity) =>
    item(activity.number, activity.title),
  ).reverse()
  const home = casa([])
  home.libraries.items.push({
    libraryId,
    title: 'Educação financeira • Faísca • Intermediário',
    description: '',
    libraryLicenseId: PLAYER_IDS.license,
  })
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(home)
      : Response.json({ items, hasMore: false, nextCursor: null }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={libraryId} />)
  const lista = await screen.findByRole('list', { name: 'Paradas da trilha' })
  const stops = within(lista).getAllByRole('button')
  expect(stops).toHaveLength(9)
  for (const [i, stop] of stops.entries()) {
    fireEvent.click(stop)
    const dialog = screen.getByRole('region', { name: 'Escolha um jogo' })
    if (i === 8) expect(dialog.textContent).toContain('Complete uma rodada')
    else {
      const links = within(dialog).getAllByRole('link').slice(0, 2)
      expect(links).toHaveLength(2)
      for (const [k, link] of links.entries())
        expect(link.getAttribute('href')).toContain(
          `/${id(2 * i + 1 + k)}?revisao=${PLAYER_IDS.revision}&biblioteca=${libraryId}`,
        )
    }
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ver o caminho' }))
  }
})

test('Financeira avançada agrupa os 16 jogos em pares e preserva cada revisão no link', async () => {
  const { DECISOES_FINANCEIRAS } = await import('@sistemazero/core/activity-games/catalog-decisoes')
  const libraryId = '9d000000-0000-4000-8000-000000000006'
  const items = DECISOES_FINANCEIRAS.map((activity) =>
    item(activity.number, activity.title),
  ).reverse()
  const home = casa([])
  home.libraries.items.push({
    libraryId,
    title: 'Educação financeira • Faísca • Avançado',
    description: '',
    libraryLicenseId: PLAYER_IDS.license,
  })
  network((url) =>
    url === '/api/bibliotecas'
      ? Response.json(home)
      : Response.json({ items, hasMore: false, nextCursor: null }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={libraryId} />)
  const lista = await screen.findByRole('list', { name: 'Paradas da trilha' })
  expect(screen.getByRole('heading', { name: /O Cofrinho dos Planos/ })).toBeTruthy()
  const stops = within(lista).getAllByRole('button')
  expect(stops).toHaveLength(9)
  for (const [i, stop] of stops.entries()) {
    fireEvent.click(stop)
    const dialog = screen.getByRole('region', { name: 'Escolha um jogo' })
    if (i === 8) expect(dialog.textContent).toContain('Complete uma rodada')
    else {
      const links = within(dialog).getAllByRole('link').slice(0, 2)
      expect(links).toHaveLength(2)
      for (const [k, link] of links.entries())
        expect(link.getAttribute('href')).toContain(
          `/${id(2 * i + 1 + k)}?revisao=${PLAYER_IDS.revision}&biblioteca=${libraryId}`,
        )
    }
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ver o caminho' }))
  }
})
