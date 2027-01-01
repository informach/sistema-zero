import { afterEach, expect, mock, test } from 'bun:test'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { ACTIVITY_INTERACTION_VERSION } from '@sistemazero/core/activity-interactions'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import { PLAYER_IDS, playerView } from './activity-player-view'

const { FAISCA_PACE } = await import(
  '@sistemazero/member-shell/components/activity-library/games/faisca-game-kit'
)
// O barquinho conta junto antes de responder: aqui, depressa.
FAISCA_PACE.count = 5

// A tela de jogo da Faísca na tentativa (proposta "A tela é o jogo"): a barra, a festa de cada
// rodada, a gaveta do adulto, o Sair que guarda e a tela de fim com a próxima parada.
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
mock.module('server-only', () => ({}))
mock.module('@sistemazero/studio/player', () => ({
  StudioProjectPlayer: forwardRef<HTMLIFrameElement, { title: string }>(function Fake(props, ref) {
    return <iframe ref={ref} title={props.title} />
  }),
}))
mock.module('@sistemazero/studio/project-validation', () => ({
  sanitizeProjectForHost: (project: unknown) => project,
}))
const { renderNaFaixa } = await import('../support/plataforma')
const render = renderNaFaixa('faisca')
const { AttemptPlayer } = await import(
  '../../src/app/(app)/bibliotecas/tentativa/[attemptId]/attempt-player'
)

const originalFetch = globalThis.fetch
type Call = { url: string; method: string; body: unknown }
function network(read: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        url: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      }
      calls.push(call)
      return read(call)
    },
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  pushes.length = 0
})

const barquinhoDoCatalogo = FAISCA_BASICO_ACTIVITIES[1]
if (!barquinhoDoCatalogo) throw new Error('Sem o barquinho no catálogo.')
const barquinho = barquinhoDoCatalogo
const stepId = (index: number) => `9a000000-0000-4000-8000-00000000000${index + 1}`
const base = playerView()
const content = {
  ...base.content,
  title: barquinho.title,
  startingInstructions: 'Os sapos vão pular para o barco. Você adivinha quantos ficam?',
  steps: barquinho.rounds.map((round, index) => ({
    id: stepId(index),
    title: `Rodada ${index + 1}`,
    learnerDocument: base.content.steps[0]?.learnerDocument,
    workspace: {
      kind: 'interactive' as const,
      interaction: {
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game' as const,
        prompt: round.prompt,
        hints: round.hints,
        config: round.config,
      },
    },
    criterionIds: [],
    assets: [],
  })),
}
function gameView(done: number, state: 'in_progress' | 'paused' | 'completed' = 'in_progress') {
  return playerView({
    attempt: {
      ...base.attempt,
      state,
      version: 3 + done,
      completedAt: state === 'completed' ? '2027-02-01T13:20:00.000Z' : null,
      completionMode: state === 'completed' ? ('independent' as const) : null,
    },
    activityTitle: barquinho.title,
    content: content as never,
    steps: content.steps.map((step, index) => ({
      stepId: step.id,
      stage: 'create' as const,
      latestRevision: 0,
      done: index < done,
    })),
    checks: [],
    interactions: [],
    missing: content.steps.slice(done).map((step) => ({
      kind: 'interactive_response' as const,
      stepId: step.id,
      criterionId: null,
    })),
  })
}
const attemptUrl = `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`

test('a rodada vira tela de jogo: barra com estrelas, festa, adulto na gaveta e Sair que guarda', async () => {
  const calls = network(({ url, method, body }) => {
    if (method === 'POST' && url.endsWith('/interactions')) {
      const view = gameView(1)
      return Response.json({
        ...view,
        interactions: [
          {
            stepId: stepId(0),
            state: (body as { state: unknown }).state,
            result: 'passed',
            feedback: 'Isso! Três e mais dois dá cinco sapos.',
            summary: '',
            withSupport: false,
            recordedAt: '2027-02-01T13:05:00.000Z',
          },
        ],
      })
    }
    if (method === 'POST' && url.endsWith('/pause')) return Response.json(gameView(1, 'paused'))
    return Response.json(gameView(0))
  })
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  const rodadas = await screen.findByRole('group', { name: 'Rodadas' })
  expect(within(rodadas).getAllByRole('button')).toHaveLength(3)
  expect(within(rodadas).getByRole('button', { current: 'step' }).getAttribute('aria-label')).toBe(
    'Rodada 1',
  )
  // O cabeçalho de atividade sai: sem "Pausar", sem "Em andamento".
  expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull()
  expect(screen.queryByText('Em andamento')).toBeNull()

  // Como no canvas: tocar a carta mostra os sapos pulando, conta junto e já responde.
  expect(screen.queryByRole('button', { name: 'Conferir' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '5' }))
  const festa = await screen.findByRole('dialog', { name: 'Você ganhou uma estrela!' })
  // A festa fala também a frase da rodada (a devolutiva do acerto).
  expect(festa.textContent).toContain('Isso! Três e mais dois dá cinco sapos.')
  fireEvent.click(within(festa).getByRole('button', { name: 'Próxima rodada' }))
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: 'Você ganhou uma estrela!' })).toBeNull(),
  )
  expect(screen.getByRole('button', { name: 'Rodada 1, com estrela' })).toBeTruthy()
  expect(screen.getByRole('button', { current: 'step' }).getAttribute('aria-label')).toBe(
    'Rodada 2',
  )

  fireEvent.click(screen.getByRole('button', { name: 'Para o adulto' }))
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).toContain('Juntar e retirar')
  expect(adulto.textContent).toContain('1 de 3 rodadas feitas')
  fireEvent.click(within(adulto).getByRole('button', { name: 'Fechar' }))

  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao mapa' }))
  const sair = screen.getByRole('dialog', { name: /Quer parar agora\?/ })
  fireEvent.click(within(sair).getByRole('button', { name: 'Parar' }))
  await waitFor(() => expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`]))
  expect(calls.some((call) => call.method === 'POST' && call.url === `${attemptUrl}/pause`)).toBe(
    true,
  )
  expect(calls.filter((call) => call.url.endsWith('/resume'))).toHaveLength(0)
})

test('uma pausa indisponível não sai do jogo e a nova tentativa só pausa', async () => {
  let pauses = 0
  const calls = network(({ url }) => {
    if (!url.endsWith('/pause')) return Response.json(gameView(1))
    if (++pauses === 1)
      return Response.json({ error: { message: 'Não deu para pausar.' } }, { status: 503 })
    return Response.json(gameView(1, 'paused'))
  })
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  const parar = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Voltar ao mapa' }))
    fireEvent.click(screen.getByRole('button', { name: 'Parar' }))
  }
  await parar()
  await screen.findByText('Não deu para pausar.')
  expect(pushes).toHaveLength(0)
  await parar()
  await waitFor(() => expect(pushes).toHaveLength(1))
  expect(pauses).toBe(2)
  expect(calls.filter((call) => call.url.endsWith('/resume'))).toHaveLength(0)
})

for (const falhas of [1, 2]) {
  test(`Faísca mantém a mesma jogada após ${falhas} falha(s) de confirmação`, async () => {
    const enviados: unknown[] = []
    network(({ url, method, body }) => {
      if (method !== 'POST' || !url.endsWith('/interactions')) return Response.json(gameView(0))
      enviados.push(body)
      if (enviados.length <= falhas)
        return Response.json(
          { error: { code: 'ACTIVITY_UNAVAILABLE', message: 'Tente novamente.' } },
          { status: 503 },
        )
      return Response.json(gameView(1))
    })
    render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
    fireEvent.click(await screen.findByRole('button', { name: '5' }))
    if (falhas === 2) {
      const retry = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 4000 })
      expect(enviados).toHaveLength(2)
      fireEvent.click(retry)
    }
    await screen.findByRole('dialog', { name: 'Você ganhou uma estrela!' }, { timeout: 4000 })
    expect(enviados).toHaveLength(falhas + 1)
    for (const body of enviados.slice(1)) expect(body).toEqual(enviados[0])
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
  })
}

test('a última estrela conclui e abre o fim com a próxima parada da trilha', async () => {
  const id = (n: number) => `9b000000-0000-4000-8000-${String(n).padStart(12, '0')}`
  const items = FAISCA_BASICO_ACTIVITIES.map((activity) => ({
    activityId: activity.number === 2 ? PLAYER_IDS.activity : id(activity.number),
    revisionId: PLAYER_IDS.revision,
    number: activity.number,
    title: activity.title,
    publishedAt: '2026-12-15T00:00:00.000Z',
    variants: [{ id: PLAYER_IDS.variant, title: 'Jogar' }],
    levels: null,
  }))
  const restarts: unknown[] = []
  const calls = network(({ url, method, body }) => {
    if (url.includes('/acervo/')) return Response.json({ items, hasMore: false, nextCursor: null })
    if (url === '/api/bibliotecas')
      return Response.json({
        libraries: { items: [], hasMore: false, nextCursor: null },
        attempts: [
          {
            attemptId: id(101),
            activityId: id(1),
            libraryId: PLAYER_IDS.library,
            activityTitle: 'x',
            state: 'completed',
            sharedSessionId: null,
            updatedAt: '2026-12-15T00:00:00Z',
          },
        ],
      })
    if (method === 'POST' && url.endsWith('/complete'))
      return Response.json(gameView(3, 'completed'))
    if (method === 'POST' && url.endsWith('/restarts')) {
      restarts.push(body)
      if (restarts.length === 1)
        return Response.json({ error: { message: 'Tente jogar de novo.' } }, { status: 503 })
      const fresh = gameView(0)
      return Response.json({ ...fresh, attempt: { ...fresh.attempt, id: id(900) } })
    }
    return Response.json(gameView(3))
  })
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  // As três rodadas feitas (a festa só aparece no acerto): o "Ver as estrelas" conclui.
  fireEvent.click(await screen.findByRole('button', { name: 'Ver as estrelas' }))
  await screen.findByRole('heading', { name: 'Você fez o jogo todo!' })
  expect(calls.some((call) => call.method === 'POST' && call.url.endsWith('/complete'))).toBe(true)
  const proxima = await screen.findByRole('link', { name: 'Próxima parada' })
  expect(proxima.getAttribute('href')).toBe(
    `/bibliotecas/atividade/${id(3)}?revisao=${PLAYER_IDS.revision}&biblioteca=${PLAYER_IDS.library}`,
  )
  for (const mapa of screen.getAllByRole('link', { name: 'Voltar ao mapa' }))
    expect(mapa.getAttribute('href')).toBe(`/bibliotecas/${PLAYER_IDS.library}`)
  // Jogar de novo começa outra tentativa e vai direto à rodada 1 (sem passar pela abertura).
  fireEvent.click(screen.getByRole('button', { name: 'Jogar de novo' }))
  await screen.findByText('Tente jogar de novo.')
  expect(pushes).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: 'Jogar de novo' }))
  await waitFor(() => expect(pushes).toEqual([`/bibliotecas/tentativa/${id(900)}`]))
  expect(restarts).toHaveLength(2)
  expect(restarts[1]).toEqual(restarts[0])
  expect(calls.some((call) => call.method === 'POST' && call.url.endsWith('/restarts'))).toBe(true)
})

test('um jogo guardado com Parar e guardar volta jogando', async () => {
  const calls = network(({ url, method }) =>
    method === 'POST' && url.endsWith('/resume')
      ? Response.json(gameView(1))
      : Response.json(gameView(1, 'paused')),
  )
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  await screen.findByRole('group', { name: 'Rodadas' })
  await waitFor(() =>
    expect(calls.some((call) => call.method === 'POST' && call.url.endsWith('/resume'))).toBe(true),
  )
  // Ao reabrir, nenhuma festa da rodada que já estava feita.
  expect(screen.queryByRole('dialog', { name: /estrela/ })).toBeNull()
})

test('quem reabre uma partida pausada pode tentar retomar após indisponibilidade', async () => {
  let resumes = 0
  network(({ url }) => {
    if (!url.endsWith('/resume')) return Response.json(gameView(1, 'paused'))
    if (++resumes === 1)
      return Response.json({ error: { message: 'Não deu para retomar.' } }, { status: 503 })
    return Response.json(gameView(1))
  })
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  await screen.findByText('Não deu para retomar.')
  // O aviso chega antes de a janela de retomada abrir e entregar o foco.
  fireEvent.click(await screen.findByRole('button', { name: 'Voltar a jogar' }))
  await waitFor(() => expect(screen.queryByText('O jogo está descansando')).toBeNull())
  expect(resumes).toBe(2)
  expect(screen.getByRole('button', { current: 'step' }).getAttribute('aria-label')).toBe(
    'Rodada 2',
  )
})

for (const status of [503, 409]) {
  test(`Parar e guardar mantém a rodada aberta se o rascunho falhar (${status})`, async () => {
    const drafts: unknown[] = []
    const pauses: unknown[] = []
    network(({ url, body }) => {
      if (url.endsWith('/interactions')) {
        drafts.push(body)
        if (drafts.length === 1)
          return Response.json({ error: { message: 'Não deu para salvar a jogada.' } }, { status })
        const view = gameView(0)
        return Response.json({
          ...view,
          attempt: { ...view.attempt, version: 4 },
          interactions: [
            {
              stepId: stepId(0),
              state: (body as { state: unknown }).state,
              result: 'saved',
              feedback: '',
              summary: '',
              withSupport: true,
              recordedAt: '2027-02-01T13:05:00.000Z',
            },
          ],
        })
      }
      if (url.endsWith('/pause')) {
        pauses.push(body)
        return Response.json(gameView(0, 'paused'))
      }
      return Response.json(gameView(0))
    })
    render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Dica' }))
    const stop = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Voltar ao mapa' }))
      fireEvent.click(screen.getByRole('button', { name: 'Parar' }))
    }
    stop()
    await waitFor(() => expect(drafts).toHaveLength(1))
    expect(drafts[0]).toMatchObject({
      action: 'save',
      expectedVersion: 3,
      stepId: stepId(0),
      state: { kind: 'faisca_game' },
      support: { openedHints: 1 },
    })
    expect(pauses).toHaveLength(0)
    expect(pushes).toHaveLength(0)
    if (status === 409) {
      // A mesma partida andou em outro lugar: a decisão vem antes de sair.
      const aviso = await screen.findByRole('dialog', { name: 'Você jogou em outro lugar' })
      expect(within(aviso).getByText('Vamos seguir de onde parou lá?')).toBeTruthy()
      expect(within(aviso).getByRole('button', { name: 'Seguir de lá' })).toBeTruthy()
      expect(Boolean(screen.queryByRole('dialog', { name: /Quer parar agora/ }))).toBe(false)
      expect(drafts).toHaveLength(1)
      expect(pauses).toHaveLength(0)
      expect(pushes).toHaveLength(0)
    } else {
      await screen.findByText(/Não consegui guardar/)
      stop()
      await waitFor(() => expect(pushes).toHaveLength(1))
      expect(drafts).toEqual([drafts[0], drafts[0]])
      expect(pauses).toHaveLength(1)
      expect(pauses[0]).toMatchObject({ expectedVersion: 4 })
    }
  })
}

test('enquanto a resposta não volta, o Zappy diz que está conferindo', async () => {
  let responder = (_: Response) => {}
  network(({ method, url }) =>
    method === 'POST' && url.endsWith('/interactions')
      ? new Promise<Response>((ok) => {
          responder = ok
        })
      : Response.json(gameView(0)),
  )
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  await screen.findByRole('group', { name: 'Rodadas' })
  fireEvent.click(screen.getByRole('button', { name: '5' }))
  await screen.findByText('Estou conferindo.', undefined, { timeout: 3000 })
  // A pergunta continua no balão.
  expect(screen.queryAllByText(barquinho.rounds[0]?.prompt ?? '').length).toBeGreaterThan(0)
  responder(Response.json(gameView(1)))
  await waitFor(() => expect(screen.queryByText('Estou conferindo.') === null).toBe(true))
})

function trocarRodada(titulo: string, prompt: string, config: unknown) {
  const view = gameView(0)
  return {
    ...view,
    activityTitle: titulo,
    content: {
      ...view.content,
      title: titulo,
      steps: content.steps.map((step) => ({
        ...step,
        workspace: {
          ...step.workspace,
          interaction: { ...step.workspace.interaction, prompt, config },
        },
      })),
    },
  }
}

test('no desafio a criança pode trocar a carta antes de conferir', async () => {
  const desenho = { tipo: 'figuras', itens: [{ figura: 'moeda-de-um' }] }
  const view = trocarRodada('Desafio final de Matemática', 'Quantas moedas?', {
    mechanic: 'pergunta',
    cena: { quadros: [desenho] },
    cartas: ['Uma moeda', 'Duas moedas', 'Três moedas'].map((fala) => ({ fala, desenho })),
  })
  const calls = network(() => Response.json(view))
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  const uma = await screen.findByRole('button', { name: 'Uma moeda' })
  const duas = screen.getByRole('button', { name: 'Duas moedas' })
  fireEvent.click(uma)
  expect(uma.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(duas)
  expect(duas.getAttribute('aria-pressed')).toBe('true')
  expect(uma.getAttribute('aria-pressed')).toBe('false')
  const envios = () =>
    calls.filter(
      (c) => c.url.endsWith('/interactions') && (c.body as { action: string }).action === 'submit',
    )
  expect(envios()).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
  await waitFor(() => expect(envios()).toHaveLength(1))
  expect(envios()[0]?.body).toMatchObject({ state: { play: { carta: 1 } } })
})

test('ninhos apresenta a contagem só depois de preencher as quatro casas', async () => {
  const ninho = FAISCA_BASICO_ACTIVITIES[0]
  const rodada = ninho?.rounds[0]
  if (!ninho || !rodada) throw Error('Sem ninhos no catálogo')
  const view = trocarRodada(ninho.title, rodada.prompt, rodada.config)
  network(() => Response.json(view))
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  await screen.findByRole('button', { name: 'Passarinho 1' })
  expect(screen.queryByText(/Quantos passarinhos estão/)).toBeNull()
  for (let i = 1; i <= 4; i++) {
    fireEvent.click(screen.getByRole('button', { name: 'Passarinho ' + i }))
    fireEvent.click(screen.getByRole('button', { name: 'Ninho ' + i + ', vazio' }))
  }
  expect(screen.getByText(/Quantos passarinhos estão/)).toBeTruthy()
  expect(screen.getByRole('button', { name: '4' })).toBeTruthy()
})

test('o desafio retoma a história pendente e só recomeça com confirmação e versão da tentativa', async () => {
  const { AberturaDoJogoDaTrilha } = await import('../../src/components/kids/jogos/abertura')
  const view = gameView(2)
  const desafio = { ...view.content, title: 'Desafio final de Matemática' }
  const calls = network((c) => Response.json(c.method === 'GET' ? view : gameView(0)))
  const continuar = mock(() => {})
  const navegar = mock((_id: string) => {})
  render(
    <AberturaDoJogoDaTrilha
      mecanica="pergunta"
      content={desafio}
      recado={null}
      voltar={{ href: '/trilhas', label: 'Voltar ao mapa' }}
      acao={{
        tipo: 'continuar',
        tentativa: PLAYER_IDS.attempt,
        onClick: continuar,
        aoRecomecar: navegar,
      }}
    />,
  )
  const janela = await screen.findByText('Você parou na história 3')
  const dialogo = janela.closest('dialog')
  if (!dialogo) throw Error('Faltou a janela para retomar')
  const clicar = (texto: string) => fireEvent.click(within(dialogo).getByText(texto))
  clicar('Continuar')
  expect(continuar).toHaveBeenCalledTimes(1)
  clicar('Começar de novo')
  clicar('Voltar')
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0)
  clicar('Começar de novo')
  clicar('Sim, começar de novo')
  await waitFor(() => expect(navegar).toHaveBeenCalledWith(PLAYER_IDS.attempt))
  expect(calls.filter((c) => c.method === 'POST')).toEqual([
    expect.objectContaining({
      url: attemptUrl + '/restarts',
      body: expect.objectContaining({
        expectedVersion: view.attempt.version,
        reason: 'learner_restart',
      }),
    }),
  ])
})

test('a abertura comum da Faísca só lê o progresso ao abrir Para o adulto e não inventa zero', async () => {
  const { AberturaDoJogoDaTrilha } = await import('../../src/components/kids/jogos/abertura')
  const view = gameView(2)
  const leitura = Promise.withResolvers<Response>()
  const calls = network(() => leitura.promise)
  render(
    <AberturaDoJogoDaTrilha
      mecanica="barquinho"
      content={view.content}
      recado={null}
      voltar={{ href: '/trilhas', label: 'Voltar ao mapa' }}
      acao={{ tipo: 'continuar', tentativa: PLAYER_IDS.attempt, onClick: () => {} }}
    />,
  )
  expect(calls).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: 'Para o adulto' }))
  const adulto = screen.getByRole('dialog', { name: 'Para o adulto' })
  expect(adulto.textContent).not.toContain('0 de 3 rodadas feitas')
  leitura.resolve(Response.json(view))
  await waitFor(() => expect(adulto.textContent).toContain('2 de 3 rodadas feitas'))
  expect(calls.map((c) => c.url)).toEqual([attemptUrl])
})
