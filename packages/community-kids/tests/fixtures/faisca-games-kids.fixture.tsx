import { afterEach, expect, mock, test } from 'bun:test'
import {
  EXPLORADOR_BASICO_PAGINAS,
  EXPLORADOR_BASICO_STOPS,
} from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { EXPLORADOR_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { PLANOS_FINANCEIROS } from '@sistemazero/core/activity-games/catalog-planejamento'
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
const { origemDoMapa } = await import('../../src/components/kids/explorador/volta-ao-mapa')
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

test('a atividade de jogo abre com a brincadeira, o Vamos! e a gaveta do adulto', async () => {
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
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
  // A placa com o número da parada, e o próprio jogo na telinha.
  expect(document.querySelector('.kz-placa__numero')?.textContent).toBe('10')
  expect(await screen.findByRole('figure', { name: 'Veja como joga' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Voltar ao mapa' }).getAttribute('href')).toBe(
    `/bibliotecas/${PLAYER_IDS.library}`,
  )
  // A gaveta do adulto fala de raciocínio; o objetivo olímpico fica só com a equipe.
  fireEvent.click(screen.getByRole('button', { name: 'Para o adulto' }))
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('Eliminar o que não serve')
  expect(adulto.textContent).toContain('0 de 3 rodadas feitas')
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

test('quem já ganhou as três estrelas joga de novo, e quem tem um jogo novo no lugar volta ao mapa', async () => {
  let retirada = false
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([
          {
            attemptId: PLAYER_IDS.attempt,
            activityId: PLAYER_IDS.activity,
            libraryId: PLAYER_IDS.library,
            activityTitle: 'Quem é o monstrinho?',
            state: 'completed',
            sharedSessionId: null,
            updatedAt: '2026-12-15T00:00:00Z',
          },
        ])
      : Response.json({ ...gameSheet(), withdrawn: retirada }),
  )
  render(<ActivitySheet {...props} />)
  expect(await screen.findByRole('button', { name: 'Jogar de novo' })).toBeTruthy()
  cleanup()
  retirada = true
  render(<ActivitySheet {...props} />)
  await screen.findByText('Este jogo mudou de lugar')
  expect(screen.getByRole('link', { name: 'Ir para o mapa' }).getAttribute('href')).toBe(
    `/bibliotecas/${PLAYER_IDS.library}`,
  )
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

const EXPLORADOR = '9d000000-0000-4000-8000-000000000004'
const FINANCAS = '9d000000-0000-4000-8000-000000000005'

/** O mapa se monta na largura que a janela dá, e o happy-dom não mede nada. */
Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 1172 })
globalThis.ResizeObserver = class {
  constructor(private readonly mudou: ResizeObserverCallback) {}
  observe() {
    this.mudou([], this)
  }
  unobserve() {}
  disconnect() {}
}
/** A rede de um mapa: o acervo, as tentativas da criança e uma partida aberta com `prontas` rodadas. */
function mapa(items: readonly { activityId: string }[], attempts: unknown[], prontas = 1) {
  const pedidos: string[] = []
  network((url) => {
    pedidos.push(url)
    if (url.startsWith('/mapas/'))
      return new Response('<svg xmlns="http://www.w3.org/2000/svg"></svg>')
    if (url.startsWith('/api/bibliotecas/acervo/')) return Response.json(paginaDoAcervo(url, items))
    if (url.startsWith('/api/bibliotecas/tentativas/'))
      return Response.json({
        content: { steps: ['r1', 'r2', 'r3'].map((step) => ({ id: step })) },
        steps: ['r1', 'r2', 'r3'].map((stepId, i) => ({ stepId, done: i < prontas })),
        interactions: [],
      })
    if (url.startsWith('/api/bibliotecas/tentativas?')) return Response.json(attempts)
    return Response.json({
      libraries: { items: [], hasMore: false, nextCursor: null },
      attempts,
    })
  })
  return pedidos
}
const ordenadas = (jogos: readonly { number: number; title: string }[]) =>
  [...jogos].reverse().map((jogo) => item(jogo.number, jogo.title))
/** As paradas do mapa, na ordem do caminho: um link ou, no baú fechado, um botão. */
const paradas = async () =>
  within(await screen.findByRole('list', { name: 'Paradas do mapa' }))
    .getAllByRole('listitem')
    .map((parada) => parada.querySelector('a, button') as HTMLElement)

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

test('a biblioteca dos jogos vira o mapa: 13 paradas na ordem do caminho, com as estrelas', async () => {
  const pedidos = mapa(
    ordenadas(FAISCA_BASICO_ACTIVITIES),
    [attempt(1, 'completed'), attempt(2, 'completed'), attempt(3, 'paused')],
    2,
  )
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  const todas = await paradas()
  expect(todas.map((parada) => parada.getAttribute('href'))).toEqual(
    FAISCA_BASICO_ACTIVITIES.map(
      ({ number }) =>
        `/bibliotecas/atividade/${id(number)}?revisao=${PLAYER_IDS.revision}&biblioteca=${PLAYER_IDS.library}`,
    ),
  )
  const ilha = screen.getByRole('region', { name: 'A Ilha dos Bichinhos' })
  expect(within(ilha).getByRole('heading', { level: 1, name: 'Matemática' })).toBeTruthy()
  expect(within(ilha).getByText('Próxima parada: A balança das maçãs')).toBeTruthy()
  expect(within(ilha).getByText('2 de 13 paradas')).toBeTruthy()
  expect(within(ilha).getByRole('img', { name: '2 de 3 estrelas nesta parada' })).toBeTruthy()
  expect(screen.getByRole('img', { name: '8 de 39 estrelas' })).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'Voltar para as bibliotecas' }).getAttribute('href'),
  ).toBe('/bibliotecas')
  expect(screen.queryByText('Ver a atividade')).toBeNull()
  // A parada terminada já diz as três estrelas: não busca a partida dela.
  expect(pedidos).toContain(`/api/bibliotecas/tentativas/${id(103)}`)
  expect(pedidos).not.toContain(`/api/bibliotecas/tentativas/${id(101)}`)
})

test('uma atividade fora da trilha devolve a lista comum', async () => {
  mapa([item(1, 'Cada passarinho no seu ninho'), item(30, 'Outra atividade')], [])
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  await screen.findByText('Outra atividade')
  expect(screen.queryByRole('list', { name: 'Paradas do mapa' })).toBeNull()
  expect(screen.getByRole('heading', { name: 'Vamos brincar?' })).toBeTruthy()
  expect(screen.getAllByText('Brincar')).toHaveLength(2)
})

test('aberto pela trilha, o mapa volta para ela, e cada jogo volta para o mapa', async () => {
  const trackId = id(61)
  mapa(ordenadas(FAISCA_BASICO_ACTIVITIES), [])
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} trilhaId={trackId} />)
  const [primeira] = await paradas()
  expect(screen.getByRole('link', { name: 'Voltar para a trilha' }).getAttribute('href')).toBe(
    `/trilhas/${trackId}`,
  )
  expect(new URLSearchParams(primeira?.getAttribute('href')?.split('?')[1]).get('de')).toBe(
    origemDoMapa(trackId),
  )
})

test('o Intermediário abre com o que a parada treina e o jogo do Básico para rever', async () => {
  const onibus = FAISCA_INTERMEDIARIO_ACTIVITIES[1] as never
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([])
      : Response.json(gameSheet(onibus, 'Quantas pessoas ficam no ônibus?')),
  )
  render(<ActivitySheet {...props} />)
  await screen.findByRole('button', { name: 'Vamos!' })
  fireEvent.click(screen.getByRole('button', { name: 'Para o adulto' }))
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('Entra, sai e volta o filme')
  expect(adulto.textContent).toContain('cartão de desafio')
  expect(adulto.textContent).toContain('“O barquinho dos sapos”')
  expect(JSON.stringify(gameSheet(onibus))).not.toContain('"solution"')
  expect(JSON.stringify(gameSheet(onibus))).not.toContain('reasons')
})

test('o Avançado abre com o que a parada treina e o jogo do Intermediário para rever', async () => {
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
  fireEvent.click(screen.getByRole('button', { name: 'Para o adulto' }))
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('cartão de desafio')
  expect(adulto.textContent).toContain('Vale rever o jogo do Intermediário')
  expect(adulto.textContent).toContain('“A peça que sobra”')
  expect(JSON.stringify(gameSheet(dominos))).not.toContain('"solution"')
})

test('a biblioteca do Explorador junta as páginas do acervo e abre as 32 paradas', async () => {
  // O mesmo nível (Básico) da Faísca: a trilha vem do perfil, reconhecida pelos títulos.
  mapa(ordenadas(EXPLORADOR_BASICO_STOPS), [])
  render(<LibraryActivities subjectKey="child" libraryId={EXPLORADOR} />)
  const todas = await paradas()
  expect(todas).toHaveLength(EXPLORADOR_BASICO_STOPS.length)
  expect(screen.getByRole('heading', { level: 1, name: 'A Floresta dos Números' })).toBeTruthy()
  expect(screen.getByRole('img', { name: '0 de 96 estrelas' })).toBeTruthy()
})

test('o jogo do Explorador abre com a fala da parada, os nomes das rodadas e a matéria na placa', async () => {
  const [loja] = EXPLORADOR_BASICO_ACTIVITIES
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([])
      : Response.json(gameSheet(loja as never, 'Arrume as figurinhas.')),
  )
  render(<ActivitySheet {...props} />)
  await screen.findByRole('button', { name: 'Vamos!' })
  expect(screen.getByText('São 3 rodadas')).toBeTruthy()
  expect(screen.getByText(EXPLORADOR_BASICO_PAGINAS[1]?.fala ?? '')).toBeTruthy()
  for (const rodada of EXPLORADOR_BASICO_PAGINAS[1]?.rodadas ?? [])
    expect(screen.getByText(rodada)).toBeTruthy()
  expect(document.querySelector('.kz-placa')?.textContent).toContain('Matemática')
  expect(JSON.stringify(gameSheet(loja as never))).not.toContain('"solution"')
})

test('em Finanças a parada abre o jogo que falta dos dois, e o baú espera as oito', async () => {
  mapa(ordenadas(PLANOS_FINANCEIROS), [{ ...attempt(1, 'completed'), libraryId: FINANCAS }])
  render(<LibraryActivities subjectKey="child" libraryId={FINANCAS} />)
  const todas = await paradas()
  expect(todas).toHaveLength(9)
  // O jogo 1 está pronto: a parada 1 abre o 2; as outras, o primeiro dos dois.
  expect(todas.slice(0, 8).map((p) => p.getAttribute('href')?.split('?')[0])).toEqual(
    [2, 3, 5, 7, 9, 11, 13, 15].map((n) => `/bibliotecas/atividade/${id(n)}`),
  )
  fireEvent.click(todas[8] as HTMLElement)
  const bau = screen.getByRole('dialog', { name: 'Faltam 7 paradas para abrir' })
  // Cada cartão leva à primeira atividade de sua parada. O botão principal abre a primeira pendente.
  const atalhos = within(bau).getAllByRole('listitem')
  expect(
    atalhos.map((item) => within(item).getByRole('link').getAttribute('href')?.split('?')[0]),
  ).toEqual([3, 5, 7, 9, 11, 13, 15].map((n) => `/bibliotecas/atividade/${id(n)}`))
  expect(
    within(bau)
      .getByRole('link', { name: 'Ir para a parada 2' })
      .getAttribute('href')
      ?.split('?')[0],
  ).toBe(`/bibliotecas/atividade/${id(3)}`)
})
