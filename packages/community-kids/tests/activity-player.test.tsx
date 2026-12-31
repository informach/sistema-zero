import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import type { ActivityMeasurement } from '@sistemazero/core/activity-attempts'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PLAYER_IDS, playerView } from './fixtures/activity-player-view'
import { naTela } from './fixtures/atividade-na-tela'

/**
 * P1-11 no Kids: o player (etapas, jogar, fechar e concluir), os BFFs da criança (projeto e
 * material pelo bucket privado, com o hash conferido) e a fábrica da dupla do responsável
 * (`createGuardianPairRoutes` do member-shell), que o Kids não monta mais desde a fase 1 da remoção
 * da área dos pais (05/12/2026) e o Família monta.
 */
mock.module('server-only', () => ({}))
const { ActivityPlayer } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player'
)
const { createActivityPlayerApi } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player-api'
)
const { createActivityPlayerRoutes, createGuardianPairRoutes } = await import(
  '@sistemazero/member-shell/routes/activity-player'
)

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

type Call = { url: string; method: string; body: unknown }
function fakeFetch(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return handler(call)
  }) as unknown as typeof fetch
  return calls
}

const unavailable = () =>
  Response.json(
    { error: { code: 'ACTIVITY_UNAVAILABLE', message: 'Tente novamente.' } },
    { status: 503 },
  )

test('conclusão após indisponibilidade repete a mesma operação sem reenviar respostas', async () => {
  const initial = playerView({ missing: [] })
  const result = playerView({
    missing: [],
    attempt: {
      ...initial.attempt,
      state: 'completed',
      completedAt: '2027-02-01T13:01:00Z',
      completionMode: 'independent',
    },
  })
  let first = true
  const calls = fakeFetch(() => {
    if (!first) return Response.json(result)
    first = false
    return unavailable()
  })
  const api = createActivityPlayerApi('/api/bibliotecas')
  const view = await api.complete(initial.attempt.id, initial.attempt.version)
  expect(view.attempt.state).toBe('completed')
  expect(calls).toHaveLength(2)
  expect(calls[0]).toMatchObject({
    url: `/api/bibliotecas/tentativas/${initial.attempt.id}/complete`,
    method: 'POST',
    body: { operationId: expect.any(String), expectedVersion: initial.attempt.version },
  })
  expect(calls[1]).toEqual(calls[0])
})

test('conclusão para no segundo 503 e nunca repete uma recusa de acesso', async () => {
  const api = createActivityPlayerApi('/api/bibliotecas')
  const calls = fakeFetch(unavailable)
  await expect(api.complete(PLAYER_IDS.attempt, 2)).rejects.toMatchObject({ status: 503 })
  expect(calls).toHaveLength(2)
  const denied = fakeFetch(() => Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }))
  await expect(api.complete(PLAYER_IDS.attempt, 2)).rejects.toMatchObject({ status: 403 })
  expect(denied).toHaveLength(1)
})

test('recupera a confirmação com a mesma operação e a resposta original após 503', async () => {
  const api = createActivityPlayerApi('/api/bibliotecas')
  const initial = playerView()
  const order = ['a', 'b']
  const command = {
    operationId: randomUUID(),
    stepId: PLAYER_IDS.play,
    expectedVersion: initial.attempt.version,
    action: 'submit' as const,
    state: { kind: 'ordering' as const, order },
    withSupport: false,
  }
  const calls = fakeFetch(() => {
    if (order[0] === 'b') return Response.json(initial)
    // O aluno pode continuar a mexer enquanto o servidor confirma a jogada.
    order.reverse()
    return unavailable()
  })
  const result = await api.interact(initial.attempt.id, command)
  expect(result.attempt.id).toBe(initial.attempt.id)
  expect(calls).toHaveLength(2)
  expect(calls[0]).toMatchObject({
    url: `/api/bibliotecas/tentativas/${initial.attempt.id}/interactions`,
    method: 'POST',
    body: { operationId: command.operationId, state: { order: ['a', 'b'] } },
  })
  expect(calls[1]).toEqual(calls[0])
})

test('salvar para no segundo 503 e respeita conflito, acesso e falhas alheias à atividade', async () => {
  const api = createActivityPlayerApi('/api/bibliotecas')
  const save = (signal?: AbortSignal) =>
    api.interact(
      PLAYER_IDS.attempt,
      {
        operationId: randomUUID(),
        expectedVersion: 1,
        stepId: PLAYER_IDS.play,
        action: 'save',
        state: { kind: 'ordering', order: [] },
        withSupport: false,
      },
      signal,
    )
  const ctrl = new AbortController()
  const abandoned = fakeFetch(() => {
    ctrl.abort()
    return unavailable()
  })
  await expect(save(ctrl.signal)).rejects.toMatchObject({ name: 'AbortError' })
  expect(abandoned).toHaveLength(1)
  const calls = fakeFetch(unavailable)
  await expect(save()).rejects.toMatchObject({ status: 503 })
  expect(calls).toHaveLength(2)
  for (const status of [401, 403, 409, 429, 503]) {
    const denied = fakeFetch(() => Response.json({ error: { code: 'UNAVAILABLE' } }, { status }))
    await expect(save()).rejects.toMatchObject({ status })
    expect(denied).toHaveLength(1)
  }
})

const PROJECT_TEXT = JSON.stringify({ blocksState: { blocks: { blocks: [] } } })
const Workspace = ({ onRevision }: { onRevision: (saved: never) => void }) => (
  <button
    type="button"
    onClick={() => onRevision({ revision: 1, sha256: 'x', text: PROJECT_TEXT } as never)}
  >
    projeto salvo
  </button>
)
const PlayStage = ({ title }: { title: string }) => <p>jogo {title}</p>

describe('player da atividade', () => {
  test('jogar pendente: quem segue é o Joguei; a partida vai com a revisão do projeto', async () => {
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(playerView({ missing: [] })),
    )
    render(
      <ActivityPlayer
        atividade={naTela}
        initial={playerView()}
        api={createActivityPlayerApi('/api/bibliotecas')}
        workspace={Workspace as never}
        playStage={PlayStage}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Concluir atividade' }) === null).toBe(true)
    // O Zappy diz o que falta, uma vez só.
    expect(screen.getAllByText('Jogue a versão mais recente do projeto.').length).toBe(1)
    // A etapa de jogar abre a revisão salva pelo BFF.
    fireEvent.click(screen.getByRole('button', { name: /Jogar: Jogar o que criou/ }))
    await waitFor(() =>
      expect(screen.queryByText('jogo Regra que muda o jogo') !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tive ajuda de alguém' }))
    fireEvent.click(screen.getByRole('button', { name: 'Joguei esta versão' }))
    await waitFor(() =>
      expect(calls.some((call) => call.url.endsWith('/participation-records'))).toBe(true),
    )
    const declared = calls.find((call) => call.url.endsWith('/participation-records'))
    expect(declared?.body).toMatchObject({
      stepId: PLAYER_IDS.play,
      criterionId: null,
      projectRevision: 1,
      withSupport: true,
    })
    expect(Object.keys(declared?.body as object)).not.toContain('completed')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Concluir atividade' }) !== null).toBe(true),
    )
  })

  test('o jogo conta a partida: a primeira rodada registra uma vez, sem a criança declarar', async () => {
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(playerView({ missing: [] })),
    )
    type Round = { round: number; total: number; correct: boolean; firstTry: boolean }
    const RoundStage = ({ onRoundPlayed }: { onRoundPlayed?: (round: Round) => void }) => (
      <button
        type="button"
        onClick={() => onRoundPlayed?.({ round: 1, total: 10, correct: true, firstTry: true })}
      >
        rodada jogada
      </button>
    )
    render(
      <ActivityPlayer
        atividade={naTela}
        initial={playerView()}
        api={createActivityPlayerApi('/api/bibliotecas')}
        workspace={Workspace as never}
        playStage={RoundStage}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Jogar: Jogar o que criou/ }))
    await waitFor(() => expect(screen.queryByText('rodada jogada') !== null).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'rodada jogada' }))
    fireEvent.click(screen.getByRole('button', { name: 'rodada jogada' }))
    await waitFor(() =>
      expect(screen.queryByText('O jogo registrou a sua partida.') !== null).toBe(true),
    )
    const declared = calls.filter((call) => call.url.endsWith('/participation-records'))
    expect(declared.length).toBe(1)
    expect(declared[0]?.body).toMatchObject({
      stepId: PLAYER_IDS.play,
      criterionId: null,
      projectRevision: 1,
      statement: 'Partida registrada pelo jogo',
      withSupport: false,
    })
    // Com a partida registrada, outra rodada não registra de novo.
    fireEvent.click(screen.getByRole('button', { name: 'rodada jogada' }))
    expect(calls.filter((call) => call.url.endsWith('/participation-records')).length).toBe(1)
    expect(screen.queryByRole('button', { name: 'Concluir atividade' }) !== null).toBe(true)
  })

  test('as rodadas do jogo entram na medição agregada, sem perfil, ao sair da tela', async () => {
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : url.endsWith('/measurements')
          ? Response.json({ recorded: 2 })
          : Response.json(playerView({ missing: [] })),
    )
    type Round = { round: number; total: number; correct: boolean; firstTry: boolean }
    let next = 1
    const RoundStage = ({ onRoundPlayed }: { onRoundPlayed?: (round: Round) => void }) => (
      <button
        type="button"
        onClick={() => {
          onRoundPlayed?.({ round: next, total: 10, correct: next === 1, firstTry: next === 1 })
          next += 1
        }}
      >
        rodada jogada
      </button>
    )
    // Estas duas jogadas são instantâneas. O teste de tempo visível abaixo avança o relógio.
    const clock = spyOn(performance, 'now').mockReturnValue(1_000_000)
    try {
      const view = render(
        <ActivityPlayer
          atividade={naTela}
          initial={playerView()}
          api={createActivityPlayerApi('/api/bibliotecas')}
          workspace={Workspace as never}
          playStage={RoundStage}
        />,
      )
      fireEvent.click(screen.getByRole('button', { name: /Jogar: Jogar o que criou/ }))
      await waitFor(() => expect(screen.queryByText('rodada jogada') !== null).toBe(true))
      fireEvent.click(screen.getByRole('button', { name: 'rodada jogada' }))
      fireEvent.click(screen.getByRole('button', { name: 'rodada jogada' }))
      expect(calls.some((call) => call.url.endsWith('/measurements'))).toBe(false)
      view.unmount()
    } finally {
      clock.mockRestore()
    }
    const measured = calls.filter((call) => call.url.endsWith('/measurements'))
    expect(measured.length).toBe(1)
    expect(measured[0]?.url).toBe(`/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}/measurements`)
    const items = (measured[0]?.body as { items: unknown[] }).items
    expect(items).toEqual([
      {
        kind: 'round',
        afterCompletion: false,
        stepId: PLAYER_IDS.play,
        correct: true,
        firstTry: true,
      },
      {
        kind: 'round',
        afterCompletion: false,
        stepId: PLAYER_IDS.play,
        correct: false,
        firstTry: false,
      },
    ])
    expect(JSON.stringify(measured[0]?.body).includes('profile')).toBe(false)
  })

  test('tempo visível sai durante a visita e a conclusão separa as fases já coletadas', async () => {
    const initial = playerView({ missing: [] })
    const completed = playerView({
      missing: [],
      attempt: {
        ...initial.attempt,
        state: 'completed',
        completedAt: '2027-02-01T13:01:00Z',
        completionMode: 'independent',
      },
    })
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : url.endsWith('/measurements')
          ? Response.json({ recorded: 1 })
          : Response.json(completed),
    )
    // Um começo inteiro: com o `performance.now()` real (fracionário), somar e subtrair os
    // milissegundos às vezes dá 9.999,999… e o `Math.floor` do cronômetro perde um segundo.
    const monotonic = { at: 1_000_000 }
    const clock = spyOn(performance, 'now').mockImplementation(() => monotonic.at)
    const intervals = spyOn(globalThis, 'setInterval')
    const visibility = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    const items = () =>
      calls
        .filter((call) => call.url.endsWith('/measurements'))
        .flatMap((call) => (call.body as { items: ActivityMeasurement[] }).items)
    const tick = () => {
      const callback = intervals.mock.calls.filter((call) => call[1] === 10_000).at(-1)?.[0]
      if (typeof callback !== 'function') throw new Error('Intervalo de medição ausente')
      act(() => callback())
    }
    const view = render(
      <ActivityPlayer
        atividade={naTela}
        initial={initial}
        api={createActivityPlayerApi('/api/bibliotecas')}
        workspace={Workspace as never}
        playStage={PlayStage}
      />,
    )
    try {
      await waitFor(() => expect(screen.queryByText(/jogo Regra/) !== null).toBe(true))
      monotonic.at += 10_500
      tick()
      expect(items()).toEqual([])
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
      fireEvent(document, new Event('visibilitychange'))
      expect(items()).toEqual([
        { kind: 'time', stepId: PLAYER_IDS.play, seconds: 10, afterCompletion: false },
      ])
      const hiddenCount = items().length
      monotonic.at += 30_000
      tick()
      expect(items().length).toBe(hiddenCount)
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
      fireEvent(document, new Event('visibilitychange'))
      monotonic.at += 2000
      fireEvent.click(screen.getByRole('button', { name: 'Concluir atividade' }))
      await waitFor(() =>
        expect(screen.queryByText(/Você concluiu esta atividade/) !== null).toBe(true),
      )
      // A fatia final sai na limpeza do efeito (passiva, depois da tela mudar): esperar por ela, e não
      // pela mensagem de conclusão, que pode aparecer antes.
      await waitFor(() =>
        expect(
          items()
            .filter((item) => !item.afterCompletion)
            .reduce((sum, item) => sum + (item.kind === 'time' ? item.seconds : 0), 0),
        ).toBe(12),
      )
      for (let i = 1; i <= 3; i++) {
        monotonic.at += 10_000
        tick()
        expect(items().filter((item) => item.afterCompletion)).toHaveLength(i === 3 ? 3 : 0)
      }
      expect(items().filter((item) => item.afterCompletion)).toEqual(
        Array(3).fill({
          kind: 'time',
          stepId: PLAYER_IDS.play,
          seconds: 10,
          afterCompletion: true,
        }),
      )
    } finally {
      view.unmount()
      if (visibility) Object.defineProperty(document, 'visibilityState', visibility)
      else Reflect.deleteProperty(document, 'visibilityState')
      intervals.mockRestore()
      clock.mockRestore()
    }
  })

  test('conferir manda o texto salvo e mostra o resultado do servidor; sem XP na tela', async () => {
    const calls = fakeFetch(() =>
      Response.json(
        playerView({
          checks: [
            {
              stepId: PLAYER_IDS.build,
              criterionId: PLAYER_IDS.criterion,
              revision: 1,
              result: 'not_yet',
            },
          ],
        }),
      ),
    )
    const { container } = render(
      <ActivityPlayer
        atividade={naTela}
        initial={playerView()}
        api={createActivityPlayerApi('/api/bibliotecas')}
        workspace={Workspace as never}
        playStage={PlayStage}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Montar: Construir a regra/ }))
    fireEvent.click(screen.getByRole('button', { name: 'projeto salvo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Conferir' }))
    await waitFor(() =>
      expect(calls.some((call) => call.url.endsWith('/verifications'))).toBe(true),
    )
    expect(calls.find((call) => call.url.endsWith('/verifications'))?.body).toMatchObject({
      stepId: PLAYER_IDS.build,
      revision: 1,
      project: JSON.parse(PROJECT_TEXT),
    })
    await waitFor(() => expect(screen.queryByText(/Ainda não/) !== null).toBe(true))
    expect(/\bXP\b|ranking|moedas?/i.test(container.textContent ?? '')).toBe(false)
  })

  test('a atividade mudou em outra tela: concluir não muda o estado e oferece seguir de lá', async () => {
    fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(
            {
              error: {
                code: 'ATTEMPT_VERSION_CONFLICT',
                message: 'A atividade mudou em outra tela.',
              },
            },
            { status: 409 },
          ),
    )
    render(
      <ActivityPlayer
        atividade={naTela}
        initial={playerView({ missing: [] })}
        api={createActivityPlayerApi('/api/bibliotecas')}
        workspace={Workspace as never}
        playStage={PlayStage}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Concluir atividade' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Seguir de lá' }) !== null).toBe(true),
    )
    expect(screen.queryByText('Você conseguiu!') === null).toBe(true)
  })
})

describe('BFFs do player', () => {
  const ID = PLAYER_IDS.attempt
  const STEP = PLAYER_IDS.build
  const sessionOf = (user: unknown) => ({ getSession: async () => user as never })
  const student = { status: 'active', kids: { kind: 'student' }, activeProfile: { id: ID } }
  const parent = {
    id: '22222222-aaaa-4222-8222-222222222222',
    status: 'active',
    regularSessionId: '33333333-aaaa-4333-8333-333333333333',
  }
  const params = <T,>(value: T) => ({ params: Promise.resolve(value) })
  const memoryStorage = () => {
    const objects = new Map<string, Uint8Array>()
    return {
      objects,
      storage: {
        read: async (key: string) => {
          const bytes = objects.get(key)
          if (!bytes) throw new Error('sem objeto')
          return { bytes, contentType: 'application/json' }
        },
        create: async (key: string, bytes: Uint8Array) => {
          if (!objects.has(key)) objects.set(key, bytes)
        },
      },
    }
  }

  const inicio = {
    operationId: ID,
    revisionId: PLAYER_IDS.revision,
    variantId: PLAYER_IDS.variant,
    origin: { kind: 'family_library', libraryLicenseId: PLAYER_IDS.license },
  }
  const abrir = (body: unknown, signal?: AbortSignal) =>
    new Request('http://kids.test/api/bibliotecas/tentativas', {
      method: 'POST',
      body: JSON.stringify(body),
      signal,
    })

  test('na retomada, consulta a mesma partida uma vez após 503 e respeita a nova decisão', async () => {
    for (const final of [200, 403, 503]) {
      const calls: string[] = []
      const view = playerView()
      const routes = createActivityPlayerRoutes({
        session: sessionOf(student),
        storage: memoryStorage().storage,
        gateway: async (path, options) => {
          calls.push(`${options.method} ${path}`)
          const status = calls.length === 1 ? 503 : final
          return {
            status,
            body: status === 200 ? view : { error: { code: 'ERROR', message: 'Falhou' } },
          }
        },
      })
      const url = `http://kids.test/api/bibliotecas/tentativas/${ID}`
      const res = await routes.attempt.GET(new Request(url), params({ attemptId: ID }))
      expect(res.status).toBe(final)
      expect(calls).toEqual(Array(2).fill(`GET /members/activity-attempts/${ID}`))
      if (final === 200) expect(await res.json()).toEqual(view)
    }
  })

  test('recupera o início da biblioteca após um 503 com a mesma operação e o tempo restante', async () => {
    const calls: unknown[] = []
    const budgets: number[] = []
    const view = playerView()
    const routes = createActivityPlayerRoutes({
      storage: memoryStorage().storage,
      session: sessionOf(student),
      gateway: async (path, options) => {
        calls.push([path, options.method, options.body])
        budgets.push(options.timeoutMs)
        return calls.length === 1 ? { status: 503, body: null } : { status: 200, body: view }
      },
    })
    const response = await routes.attempts.POST(abrir(inicio))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(view)
    const req = ['/members/activity-attempts', 'POST', inicio]
    expect(calls).toEqual([req, req])
    expect(budgets[1]!).toBeLessThan(budgets[0]!)
    expect(budgets[1]!).toBeGreaterThan(0)
  })

  test('respeita recusa, espera do servidor, corpo inválido, origem e limite de uma repetição', async () => {
    for (const [body, status, retryAfter, max, final] of [
      [inicio, 403, undefined, 1, 403],
      [inicio, 429, undefined, 1, 429],
      [inicio, 503, '5', 1, 503],
      [{ ...inicio, operationId: undefined }, 503, undefined, 1, 503],
      [{ ...inicio, origin: { kind: 'assignment', recipientId: ID } }, 503, undefined, 1, 503],
      [inicio, 503, undefined, 2, 503],
      [inicio, 503, undefined, 2, 403],
    ] as const) {
      let calls = 0
      const routes = createActivityPlayerRoutes({
        session: sessionOf(student),
        storage: memoryStorage().storage,
        gateway: async () => ({
          status: ++calls === 1 ? status : final,
          retryAfter,
          body: { error: { code: 'ERROR', message: 'Falhou' } },
        }),
      })
      const res = await routes.attempts.POST(abrir(body))
      expect(res.status).toBe(final)
      expect(calls).toBe(max)
    }
  })

  test('interrompe o início se a criança sair da atividade', async () => {
    const ac = new AbortController()
    let calls = 0
    const routes = createActivityPlayerRoutes({
      session: sessionOf(student),
      storage: memoryStorage().storage,
      gateway: async () => {
        calls++
        ac.abort()
        return { status: 503, body: null }
      },
    })
    await expect(routes.attempts.POST(abrir(inicio, ac.signal))).rejects.toThrow()
    expect(calls).toBe(1)
  })

  test('só a sessão de estudo; suporte só lê; o responsável não pede pela criança', async () => {
    const { storage } = memoryStorage()
    const asParent = createActivityPlayerRoutes({
      session: sessionOf({ ...parent, activeProfile: { id: ID } }),
      gateway: async () => ({ status: 200, body: {} }),
      storage,
    })
    expect((await asParent.home.GET(new Request('http://kids.test/api/bibliotecas'))).status).toBe(
      403,
    )
    const support = createActivityPlayerRoutes({
      session: sessionOf({ ...student, act: { mode: 'readonly' } }),
      gateway: async () => ({ status: 200, body: {} }),
      storage,
    })
    expect(
      (
        await support.attempts.POST(
          new Request('http://kids.test/api/bibliotecas/tentativas', {
            method: 'POST',
            body: '{}',
          }),
        )
      ).status,
    ).toBe(403)
  })

  test('progresso usa apenas o identificador da biblioteca e a sessão do aluno', async () => {
    const calls: string[] = []
    const routes = createActivityPlayerRoutes({
      session: sessionOf(student),
      storage: memoryStorage().storage,
      gateway: async (path) => {
        calls.push(path)
        return { status: 200, body: [] }
      },
    })
    const get = (q: string) =>
      routes.attempts.GET(new Request(`http://kids.test/api/bibliotecas/tentativas?${q}`))
    expect((await get(`libraryId=${ID}`)).status).toBe(200)
    expect((await get(`libraryId=${ID}&activityId=${STEP}`)).status).toBe(400)
    expect((await get(`libraryId=${ID}&profileId=${STEP}`)).status).toBe(400)
    expect(calls).toEqual([`/members/activity-libraries/${ID}/progress`])
  })

  test('salvar: o BFF calcula hash e tamanho, grava na chave do Members e só então confirma', async () => {
    const { storage, objects } = memoryStorage()
    const calls: { path: string; body?: unknown }[] = []
    const routes = createActivityPlayerRoutes({
      session: sessionOf(student),
      storage,
      gateway: async (path, options) => {
        calls.push({ path, body: options.body })
        if (path.includes('/key/'))
          return { status: 200, body: { storageKey: `activity-attempts/${ID}/${STEP}/k.json` } }
        return {
          status: 200,
          body: { stepId: STEP, revision: 1, sha256: (options.body as { sha256: string }).sha256 },
        }
      },
    })
    const project = { blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }] } } }
    const operationId = randomUUID()
    const saved = await routes.project.POST(
      new Request(`http://kids.test/api/bibliotecas/tentativas/${ID}/projetos/${STEP}`, {
        method: 'POST',
        body: JSON.stringify({ operationId, expectedRevision: 0, project }),
      }),
      params({ attemptId: ID, stepId: STEP }),
    )
    expect(saved.status).toBe(200)
    const text = JSON.stringify(project)
    const sha = createHash('sha256').update(text).digest('hex')
    expect(calls[0]?.path).toBe(`/members/activity-attempts/${ID}/projects/${STEP}/key/${sha}`)
    expect(objects.has(`activity-attempts/${ID}/${STEP}/k.json`)).toBe(true)
    expect(calls[1]?.body).toEqual({
      operationId,
      expectedRevision: 0,
      sha256: sha,
      bytes: Buffer.byteLength(text),
    })
    // O navegador não informa hash nem tamanho.
    const forged = await routes.project.POST(
      new Request(`http://kids.test/api/bibliotecas/tentativas/${ID}/projetos/${STEP}`, {
        method: 'POST',
        body: JSON.stringify({ operationId, expectedRevision: 0, project, sha256: 'f'.repeat(64) }),
      }),
      params({ attemptId: ID, stepId: STEP }),
    )
    expect(forged.status).toBe(400)
  })

  test('abrir projeto e material confere o hash do bucket com o que o Members fixou', async () => {
    const { storage, objects } = memoryStorage()
    const good = new TextEncoder().encode(PROJECT_TEXT)
    const sha = createHash('sha256').update(good).digest('hex')
    objects.set(`activity-materials/${sha}`, good)
    objects.set(`activity-materials/${'e'.repeat(64)}`, good)
    const routes = createActivityPlayerRoutes({
      session: sessionOf(student),
      storage,
      gateway: async (path) =>
        path.includes('/materials/')
          ? {
              status: 200,
              body: {
                materialId: 'doc-1',
                sha256: 'e'.repeat(64),
                mime: 'text/plain',
                bytes: 10,
                title: 'Doc',
              },
            }
          : {
              status: 200,
              body: { kind: 'material', materialId: 'baseline-1', sha256: sha, revision: 0 },
            },
    })
    const opened = await routes.project.GET(
      new Request(`http://kids.test/api/bibliotecas/tentativas/${ID}/projetos/${STEP}`),
      params({ attemptId: ID, stepId: STEP }),
    )
    expect(opened.status).toBe(200)
    expect(await opened.json()).toMatchObject({ revision: 0, text: PROJECT_TEXT })
    // Bytes que não batem com o hash fixado: indisponível, nunca servidos.
    const material = await routes.material.GET(
      new Request(`http://kids.test/api/bibliotecas/tentativas/${ID}/materiais/doc-1`),
      params({ attemptId: ID, materialId: 'doc-1' }),
    )
    expect(material.status).toBe(503)
  })

  test('ficha da atividade: remontada pelo contrato do conteúdo da criança', async () => {
    const { storage } = memoryStorage()
    const content = playerView().content
    const routes = createActivityPlayerRoutes({
      session: sessionOf(student),
      storage,
      gateway: async (path) =>
        path.endsWith('/access')
          ? {
              status: 200,
              body: {
                libraryId: PLAYER_IDS.library,
                title: 'Biblioteca',
                description: '',
                libraryLicenseId: ID,
              },
            }
          : {
              status: 200,
              body: {
                activityId: PLAYER_IDS.activity,
                libraryId: PLAYER_IDS.library,
                revisionId: PLAYER_IDS.revision,
                number: 1,
                current: true,
                withdrawn: false,
                variants: [{ id: PLAYER_IDS.variant, title: 'Construção em casa' }],
                content,
              },
            },
    })
    const sheet = await routes.sheet.GET(
      new Request(
        `http://kids.test/api/bibliotecas/fichas/${PLAYER_IDS.activity}/${PLAYER_IDS.revision}`,
      ),
      params({ activityId: PLAYER_IDS.activity, revisionId: PLAYER_IDS.revision }),
    )
    expect(sheet.status).toBe(200)
    expect(await sheet.json()).toMatchObject({ content: { title: content.title } })
  })

  test('resposta do Members fora do contrato vira indisponível; recusa chega como recusa', async () => {
    const { storage } = memoryStorage()
    const routes = createActivityPlayerRoutes({
      session: sessionOf(student),
      storage,
      gateway: async (path) =>
        path.endsWith('/complete')
          ? {
              status: 422,
              body: { error: { code: 'ATTEMPT_INCOMPLETE', message: 'Ainda falta uma parte.' } },
            }
          : { status: 200, body: { attempt: { id: ID }, extra: true } },
    })
    const view = await routes.attempt.GET(
      new Request(`http://kids.test/api/bibliotecas/tentativas/${ID}`),
      params({ attemptId: ID }),
    )
    expect(view.status).toBe(503)
    const refused = await routes.action.POST(
      new Request(`http://kids.test/api/bibliotecas/tentativas/${ID}/complete`, {
        method: 'POST',
        body: JSON.stringify({ operationId: randomUUID(), expectedVersion: 1 }),
      }),
      params({ attemptId: ID, action: 'complete' }),
    )
    expect(refused.status).toBe(422)
    expect(await refused.json()).toEqual({
      error: { code: 'ATTEMPT_INCOMPLETE', message: 'Ainda falta uma parte.' },
    })
  })

  test('dupla: só a sessão do responsável, duas crianças e escrita auditável', async () => {
    const calls: string[] = []
    const routes = createGuardianPairRoutes({
      session: sessionOf(parent),
      gateway: async (path, options) => {
        calls.push(`${options.method} ${path} ${JSON.stringify(options.query ?? {})}`)
        return {
          status: 200,
          body: { kind: 'libraries', page: { items: [], nextCursor: null, hasMore: false } },
        }
      },
    })
    const a = randomUUID(),
      b = randomUUID()
    expect(
      (
        await routes.options.GET(
          new Request(`http://kids.test/api/parents/duplas/opcoes?profileIds=${a}`, {
            headers: { 'x-sz-session': parent.regularSessionId, 'x-sz-viewer': parent.id },
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await routes.options.GET(
          new Request(`http://kids.test/api/parents/duplas/opcoes?profileIds=${a},${b}`, {
            headers: { 'x-sz-session': parent.regularSessionId, 'x-sz-viewer': parent.id },
          }),
        )
      ).status,
    ).toBe(200)
    expect(calls[0]).toContain('/members/parents/shared-learning-options')
    const asChild = createGuardianPairRoutes({
      session: sessionOf(student),
      gateway: async () => ({ status: 200, body: [] }),
    })
    expect(
      (
        await asChild.create.POST(
          new Request('http://kids.test/api/parents/duplas', { method: 'POST', body: '{}' }),
        )
      ).status,
    ).toBe(403)
  })
})
