import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

let editorSaved: ((saved: { revision: number; sha256: string; text: string }) => void) | null = null
let playedProject: unknown = null
let editorReadOnly: boolean | null = null

/**
 * "Experimentar como adulto" (proposta Família, Etapa 3): a tela abre a demonstração do adulto
 * pelo BFF e não tem conferir, jogada registrada nem concluir. O Estúdio real não roda no
 * happy-dom: o editor e o palco viram dublês que mostram o que receberam.
 * ⚠️ `mock.module` não é isolado por arquivo no bun: só este arquivo importa este módulo.
 */
mock.module(
  '@sistemazero/member-shell/components/activity-library/activity-studio-workspace',
  () => ({
    ActivityStudioEditor: ({
      source,
      idleText,
      onRevision,
      readOnly,
    }: {
      source: { key: string }
      idleText?: string
      readOnly: boolean
      onRevision(saved: { revision: number; sha256: string; text: string }): void
    }) => {
      editorSaved = onRevision
      editorReadOnly = readOnly
      return (
        <p data-testid="editor">
          {source.key} · {idleText}
        </p>
      )
    },
    ActivityStudioPlayStage: ({ project }: { project: unknown }) => {
      playedProject = project
      return <p data-testid="palco">jogo</p>
    },
  }),
)
const { DemoClient, materialFileName } = await import(
  '../src/components/familia/learn/libraries/demo-client'
)

const THEO = { id: '11111111-aaaa-4111-8111-111111111111', name: 'Theo' }
const LIBRARY = '33333333-aaaa-4333-8333-333333333333'
const ACTIVITY = '44444444-aaaa-4444-8444-444444444444'
const REVISION = '55555555-aaaa-4555-8555-555555555555'
const VARIANT = '66666666-aaaa-4666-8666-666666666666'
const DEMO = '77777777-aaaa-4777-8777-777777777777'
const BUILD = '88888888-aaaa-4888-8888-888888888888'
const PLAY = '99999999-aaaa-4999-8999-999999999999'
const CLOSE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const CRITERION = 'bbbbbbbb-aaaa-4bbb-8bbb-bbbbbbbbbbbb'
const OBJECTIVE = 'cccccccc-aaaa-4ccc-8ccc-cccccccccccc'
const baseline = {
  kind: 'project',
  tool: 'studio',
  materialId: 'baseline-1',
  sha256: 'a'.repeat(64),
  formatVersion: 'p111',
}
const doc = (materialId: string, char: string) => ({
  kind: 'learner_document',
  materialId,
  sha256: char.repeat(64),
})
const demo = (revisionCurrent = true) => ({
  demoId: DEMO,
  libraryId: LIBRARY,
  activityId: ACTIVITY,
  revisionId: REVISION,
  variantId: VARIANT,
  revisionCurrent,
  capabilities: {
    state: 'active',
    canEdit: true,
    canExecute: true,
    canRead: true,
    canExport: true,
    editUntil: null,
    readUntil: null,
    lastCoverageEnd: null,
    retentionEligibleAt: null,
    noticeState: 'not_required',
    noticeDeliveredAt: null,
    cleanupNotBefore: null,
  },
  content: {
    title: 'Jogo de treino',
    variantId: VARIANT,
    variantTitle: 'Completar a regra',
    devices: ['desktop'],
    format: 'complete',
    estimatedMinutes: 20,
    levels: null,
    startingInstructions: 'Abra o Estúdio.',
    objectives: [{ id: OBJECTIVE, observableResult: 'O jogo conta ponto.' }],
    criteria: [{ id: CRITERION, statement: 'A regra muda o jogo.' }],
    baseline,
    steps: [
      {
        id: BUILD,
        title: 'Construir',
        learnerDocument: doc('doc-1', 'b'),
        workspace: {
          kind: 'project',
          tool: 'studio',
          start: { kind: 'material', project: baseline },
          importFromSteps: [],
        },
        criterionIds: [CRITERION],
        assets: [],
      },
      {
        id: PLAY,
        title: 'Jogar',
        learnerDocument: doc('doc-2', 'c'),
        workspace: { kind: 'playtest', projectStepId: BUILD },
        criterionIds: [],
        assets: [],
      },
      {
        id: CLOSE,
        title: 'Contar',
        learnerDocument: doc('doc-3', 'd'),
        workspace: { kind: 'reflection' },
        criterionIds: [],
        assets: [],
      },
    ],
  },
  steps: [
    { stepId: BUILD, kind: 'project', projectStepId: BUILD, latestRevision: 0 },
    { stepId: PLAY, kind: 'playtest', projectStepId: BUILD, latestRevision: 0 },
    { stepId: CLOSE, kind: 'reflection', projectStepId: null, latestRevision: 0 },
  ],
})

const interactiveDemo = (prompt = 'Como você organizaria o começo de uma criação?') => {
  const projectDemo = demo()
  return {
    ...projectDemo,
    content: {
      ...projectDemo.content,
      title: 'Passos de uma criação',
      modality: 'interactive',
      format: 'solve',
      baseline: null,
      steps: [
        {
          id: BUILD,
          title: 'Organizar os passos',
          learnerDocument: null,
          workspace: {
            kind: 'interactive',
            interaction: {
              kind: 'ordering',
              version: 1,
              prompt,
              hints: ['Pense no que precisa acontecer antes de testar.'],
              config: {
                steps: [
                  { id: 'testar', label: 'Testar' },
                  { id: 'planejar', label: 'Planejar' },
                  { id: 'criar', label: 'Criar' },
                ],
              },
            },
          },
          criterionIds: [CRITERION],
          assets: [],
        },
        {
          id: CLOSE,
          title: 'Contar',
          learnerDocument: null,
          workspace: { kind: 'reflection' },
          criterionIds: [],
          assets: [],
        },
      ],
    },
    steps: [
      { stepId: BUILD, kind: 'interactive', projectStepId: null, latestRevision: 0 },
      { stepId: CLOSE, kind: 'reflection', projectStepId: null, latestRevision: 0 },
    ],
  }
}

const originalFetch = globalThis.fetch
type Call = { path: string; method: string; body: unknown; viewer: string | null }
let calls: Call[] = []
let lookups: Call[] = []
function install(
  respond: (call: Call) => Response | Promise<Response>,
  lookup: () => Response | Promise<Response> = () => Response.json({ demo: null }),
) {
  lookups = []
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        viewer: new Headers(init?.headers).get('x-sz-viewer'),
      }
      if (call.method === 'GET' && call.path.includes('/demonstracoes?resume=')) {
        lookups.push(call)
        return lookup()
      }
      calls.push(call)
      return respond(call)
    }),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  editorSaved = null
  playedProject = null
  editorReadOnly = null
  globalThis.fetch = originalFetch
})

const base = `/api/familia/children/${THEO.id}/bibliotecas`
const VIEWER = 'dddddddd-aaaa-4ddd-8ddd-dddddddddddd'
const props = {
  viewerId: VIEWER,
  child: THEO,
  revisionId: REVISION,
  variantId: null,
  backHref: '/aprender/bibliotecas',
}

test('o contrato rápido da Digitação preserva os campos e as recusas do validador geral', async () => {
  const { GuardianActivityDemoSchema } = await import('@sistemazero/core/activity-guidance')
  const { SimulatorDemoSchema, ResumeSimulatorDemoSchema } = await import(
    '@sistemazero/core/activity-guidance/simulator'
  )
  const activity = interactiveDemo()
  const step = activity.content.steps[0]!
  const config = {
    mechanic: 'simulador',
    version: 1,
    id: 'teste',
    band: 'construtor',
    title: 'Teste',
    goal: 'Faça a missão.',
    help: 'Olhe a tela.',
    apps: ['Digitação'],
    files: [],
    pages: [],
    fields: [],
    model: 'desktop',
    data: [],
    labels: [],
    typing: { level: 1, round: 1, phrase: 'Ação!' },
  }
  const withConfig = (settings: object, extra = {}) => ({
    ...activity,
    content: {
      ...activity.content,
      steps: [
        {
          ...step,
          workspace: {
            kind: 'interactive',
            interaction: {
              ...step.workspace.interaction,
              kind: 'faisca_game',
              config: settings,
              ...extra,
            },
          },
        },
        ...activity.content.steps.slice(1),
      ],
    },
  })
  const valid = withConfig(config)
  const expected = GuardianActivityDemoSchema.parse(valid)
  expect(expected).toEqual(SimulatorDemoSchema.parse(valid))
  expect(expected).toEqual(ResumeSimulatorDemoSchema.parse({ demo: valid }).demo)
  expect(ResumeSimulatorDemoSchema.safeParse({ demo: valid, secret: true }).success).toBe(false)
  for (const bad of [
    withConfig({ ...config, band: 'faisca' }),
    withConfig({ ...config, apps: ['Arquivos'] }),
    withConfig(config, { solution: {} }),
    { ...valid, capabilities: {} },
    { ...valid, content: { ...valid.content, solution: {} } },
  ]) {
    expect(GuardianActivityDemoSchema.safeParse(bad).success).toBe(false)
    expect(SimulatorDemoSchema.safeParse(bad).success).toBe(false)
  }
  expect(SimulatorDemoSchema.safeParse(activity).success).toBe(false)
  expect(GuardianActivityDemoSchema.safeParse(activity).success).toBe(true)
})

describe('a tela de experimentar como adulto', () => {
  test('reabre a variante existente com uma leitura, sem enviar comando', async () => {
    install(
      () => Response.error(),
      () => Response.json({ demo: demo() }),
    )
    render(<DemoClient {...props} variantId={VARIANT} />)
    expect(await screen.findByRole('heading', { name: 'Jogo de treino' })).toBeTruthy()
    expect(lookups).toEqual([
      {
        path: `${base}/demonstracoes?resume=${REVISION}&variantId=${VARIANT}`,
        method: 'GET',
        body: null,
        viewer: VIEWER,
      },
    ])
    expect(calls).toHaveLength(0)
  })

  test('a primeira abertura aguarda a confirmação de ausência e só mostra o trabalho gravado', async () => {
    const lookup = Promise.withResolvers<Response>()
    const write = Promise.withResolvers<Response>()
    install(
      () => write.promise,
      () => lookup.promise,
    )
    render(<DemoClient {...props} variantId={VARIANT} />)
    await waitFor(() => expect(lookups).toHaveLength(1))
    expect(calls).toHaveLength(0)
    lookup.resolve(Response.json({ demo: null }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]?.method).toBe('POST')
    expect(calls[0]?.body).toMatchObject({ revisionId: REVISION, variantId: VARIANT })
    expect(screen.queryByRole('heading', { name: 'Jogo de treino' })).toBeNull()
    write.resolve(Response.json(demo()))
    expect(await screen.findByRole('heading', { name: 'Jogo de treino' })).toBeTruthy()
    expect(calls).toHaveLength(1)
  })

  test('uma resposta de retomada incompleta não autoriza criar um trabalho', async () => {
    install(
      () => Response.error(),
      () => Response.json({}),
    )
    render(<DemoClient {...props} />)
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeTruthy()
    expect(calls).toHaveLength(0)
  })

  test('demo nula com um campo inesperado não autoriza a primeira gravação', async () => {
    install(
      () => Response.error(),
      () => Response.json({ demo: null, error: 'indisponível' }),
    )
    render(<DemoClient {...props} />)
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeTruthy()
    expect(calls).toHaveLength(0)
  })

  test('uma recusa na consulta não inicia uma gravação', async () => {
    install(
      () => Response.error(),
      () =>
        Response.json({ error: { code: 'FORBIDDEN', message: 'Sem acesso.' } }, { status: 403 }),
    )
    render(<DemoClient {...props} />)
    expect(await screen.findByText('Sem acesso.')).toBeTruthy()
    expect(lookups).toHaveLength(1)
    expect(calls).toHaveLength(0)
  })

  test('abre a demonstração, diz que nada conta para a criança e não tem concluir', async () => {
    install(() => Response.json(demo()))
    render(<DemoClient {...props} />)
    expect(await screen.findByRole('heading', { name: 'Jogo de treino' })).toBeTruthy()
    expect(screen.getByText(/Nada daqui conta como trabalho de Theo/)).toBeTruthy()
    expect(lookups[0]?.path).toBe(`${base}/demonstracoes?resume=${REVISION}`)
    expect(calls[0]).toEqual({
      path: `${base}/demonstracoes`,
      method: 'POST',
      body: { operationId: expect.any(String), revisionId: REVISION, variantId: null },
      viewer: VIEWER,
    })
    expect(screen.getByTestId('editor').textContent).toBe(
      `${DEMO}:${BUILD} · O que você fizer fica salvo na sua conta enquanto trabalha.`,
    )
    // O material pede o cabeçalho da conta: não há link direto para ele.
    expect(screen.queryByRole('link', { name: /instruções/ }) === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Baixar as instruções desta etapa' })).toBeTruthy()
    for (const name of [/Verificar/, /Concluir/, /Enviar/])
      expect(screen.queryByRole('button', { name }) === null).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: '3. Contar' }))
    expect(screen.getByText(/não há nada para registrar/)).toBeTruthy()
    expect(screen.queryByTestId('editor') === null).toBe(true)
  })

  test('jogar sem nada salvo pede para salvar antes; versão nova avisa', async () => {
    install((call) =>
      call.method === 'POST'
        ? Response.json(demo(false))
        : Response.json({ revision: 0, project: {}, text: '{}' }),
    )
    render(<DemoClient {...props} />)
    expect(await screen.findByText(/ganhou uma versão nova/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '2. Jogar' }))
    expect(await screen.findByText(/salve uma mudança para poder jogar/)).toBeTruthy()
    expect(
      calls.some(
        (call) =>
          call.path === `${base}/demonstracoes/${DEMO}/projetos/${BUILD}` && call.viewer === VIEWER,
      ),
    ).toBe(true)
    expect(screen.queryByTestId('palco') === null).toBe(true)
  })

  const unavailable = () =>
    Response.json(
      { error: { code: 'ACTIVITY_UNAVAILABLE', message: 'Tente mais tarde.' } },
      { status: 503 },
    )

  test('recupera a abertura temporariamente indisponível com a mesma operação', async () => {
    install(() => (calls.length === 1 ? unavailable() : Response.json(demo())))
    render(<DemoClient {...props} />)
    expect(
      await screen.findByRole('heading', { name: 'Jogo de treino' }, { timeout: 2500 }),
    ).toBeTruthy()
    expect(calls).toHaveLength(2)
    expect(calls[1]).toEqual(calls[0])
  })

  test('mantém a opção de tentar manualmente depois de dois 503', async () => {
    install(unavailable)
    render(<DemoClient {...props} />)
    expect(await screen.findByText('Tente mais tarde.', {}, { timeout: 2500 })).toBeTruthy()
    expect(calls).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy()
  })

  test('o navegador não repete o pedido já recuperado pelo servidor', async () => {
    install(() =>
      Response.json(
        { error: { code: 'ACTIVITY_DEMO_UNAVAILABLE', message: 'Tente mais tarde.' } },
        { status: 503 },
      ),
    )
    render(<DemoClient {...props} />)
    expect(await screen.findByText('Tente mais tarde.')).toBeTruthy()
    expect(calls).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy()
  })

  test('fecha a consulta pendente ao sair da tela ou trocar de sessão', async () => {
    for (const change of [false, true]) {
      const signals: (AbortSignal | null | undefined)[] = []
      globalThis.fetch = Object.assign(
        mock(async (_: RequestInfo | URL, init?: RequestInit) => {
          signals.push(init?.signal)
          return new Promise<Response>((_, reject) =>
            init?.signal?.addEventListener('abort', () => reject(new Error('cancelada')), {
              once: true,
            }),
          )
        }),
        { preconnect: originalFetch.preconnect },
      )
      const page = render(<DemoClient {...props} />)
      await waitFor(() => expect(signals).toHaveLength(1))
      if (change) act(() => window.dispatchEvent(new Event('sz:session-changed')))
      else page.unmount()
      expect(signals[0]?.aborted).toBe(true)
      if (change) page.unmount()
    }
  })

  test('a troca de sessão cancela a repetição da abertura', async () => {
    install(unavailable)
    render(<DemoClient {...props} />)
    await waitFor(() => expect(calls).toHaveLength(1))
    act(() => window.dispatchEvent(new Event('sz:session-changed')))
    await new Promise((resolve) => setTimeout(resolve, 550))
    expect(calls).toHaveLength(1)
  })

  test('recusa do servidor mostra a frase e tenta de novo', async () => {
    install(() =>
      Response.json(
        { error: { code: 'ACCESS_DENIED', message: 'Esta biblioteca não está liberada.' } },
        { status: 403 },
      ),
    )
    render(<DemoClient {...props} />)
    expect(await screen.findByText('Esta biblioteca não está liberada.')).toBeTruthy()
    install(() => Response.json(demo()))
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { name: 'Jogo de treino' })).toBeTruthy()
  })

  test('as instruções vêm com a conta da página e são baixadas, nunca abertas como página', async () => {
    install((call) =>
      call.path.includes('/materiais/')
        ? new Response('<p>Passo a passo</p>', { headers: { 'content-type': 'text/html' } })
        : Response.json(demo()),
    )
    const created: Blob[] = []
    const clicked: { href: string; download: string }[] = []
    const createObjectURL = URL.createObjectURL
    const revokeObjectURL = URL.revokeObjectURL
    const click = HTMLAnchorElement.prototype.click
    URL.createObjectURL = (blob: Blob) => {
      created.push(blob)
      return 'blob:instrucoes'
    }
    URL.revokeObjectURL = () => {}
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      clicked.push({ href: this.getAttribute('href') ?? '', download: this.download })
    }
    try {
      render(<DemoClient {...props} />)
      fireEvent.click(
        await screen.findByRole('button', { name: 'Baixar as instruções desta etapa' }),
      )
      await screen.findByRole('button', { name: 'Baixar as instruções desta etapa' })
      await new Promise((resolve) => setTimeout(resolve, 0))
      const material = calls.find((call) => call.path.includes('/materiais/'))
      expect(material).toEqual({
        path: `${base}/demonstracoes/${DEMO}/materiais/doc-1`,
        method: 'GET',
        body: null,
        viewer: VIEWER,
      })
      expect(created).toHaveLength(1)
      expect(clicked).toEqual([{ href: 'blob:instrucoes', download: 'construir.html' }])
    } finally {
      URL.createObjectURL = createObjectURL
      URL.revokeObjectURL = revokeObjectURL
      HTMLAnchorElement.prototype.click = click
    }
  })

  test('nome do arquivo baixado: título sem acento e extensão do tipo', () => {
    expect(materialFileName('Construir a régua', 'application/pdf')).toBe('construir-a-regua.pdf')
    expect(materialFileName('Ação!', 'text/html; charset=utf-8')).toBe('acao.html')
    expect(materialFileName('***', 'application/octet-stream')).toBe('instrucoes')
  })
})

describe('a demonstração de um desafio interativo', () => {
  test('a orientação da Oficina na prévia não pede o botão Conferir da criança', async () => {
    const prompt = 'Faça suas escolhas e toque em Conferir. Dá para mudar e tentar de novo.'
    install(() => Response.json(interactiveDemo(prompt)))
    render(<DemoClient {...props} />)
    expect(
      await screen.findByText('Faça suas escolhas. Você pode mudar de ideia e tentar de novo.'),
    ).toBeTruthy()
    expect(screen.queryByText(/toque em Conferir/)).toBeNull()
  })

  test('explora com instrução inline, mantém escolhas entre etapas e não registra respostas', async () => {
    install(() => Response.json(interactiveDemo()))
    render(<DemoClient {...props} />)
    expect(await screen.findByText('Como você organizaria o começo de uma criação?')).toBeTruthy()
    await screen.findByRole('button', { name: 'Subir: Planejar' })
    expect(screen.getByText('Uma ajuda para explorar')).toBeTruthy()
    expect(screen.getByText(/suas escolhas ficam apenas nesta tela/)).toBeTruthy()
    expect(screen.queryByTestId('editor') === null).toBe(true)
    expect(screen.queryByRole('button', { name: /Baixar/ }) === null).toBe(true)
    for (const name of [/Conferir/, /Concluir/, /Enviar/, /Salvar/])
      expect(screen.queryByRole('button', { name }) === null).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Subir: Planejar' }))
    expect(
      within(screen.getByRole('list', { name: 'Ordem dos passos' })).getAllByRole('listitem')[0]
        ?.textContent,
    ).toContain('Planejar')
    fireEvent.click(screen.getByRole('button', { name: '2. Contar' }))
    expect(screen.getByText(/conta como pensou para resolver o desafio/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '1. Organizar os passos' }))
    expect(
      within(screen.getByRole('list', { name: 'Ordem dos passos' })).getAllByRole('listitem')[0]
        ?.textContent,
    ).toContain('Planejar')
    expect(calls).toHaveLength(1)
    expect(calls[0]?.path).toBe(`${base}/demonstracoes`)
  })

  test('a consulta sem permissão de execução mantém os controles bloqueados', async () => {
    const current = interactiveDemo()
    install(() =>
      Response.json({
        ...current,
        capabilities: {
          ...current.capabilities,
          state: 'continuity',
          canEdit: false,
          canExecute: false,
          readUntil: new Date(Date.now() + 86400000).toISOString(),
        },
      }),
    )
    render(<DemoClient {...props} />)
    const move = await screen.findByRole('button', { name: 'Subir: Planejar' })
    expect(move.hasAttribute('disabled')).toBe(true)
    fireEvent.click(move)
    expect(
      within(screen.getByRole('list', { name: 'Ordem dos passos' })).getAllByRole('listitem')[0]
        ?.textContent,
    ).toContain('Testar')
    expect(screen.getByText(/O prazo para explorar terminou/)).toBeTruthy()
    expect(screen.queryByText(/baixar o que salvou/) === null).toBe(true)
    expect(calls).toHaveLength(1)
  })

  test('trocar de conta descarta as escolhas locais e mudar a sessão fecha a demonstração', async () => {
    install(() => Response.json(interactiveDemo()))
    const view = render(<DemoClient {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Subir: Planejar' }))
    const nextViewer = 'eeeeeeee-aaaa-4eee-8eee-eeeeeeeeeeee'
    view.rerender(<DemoClient {...props} viewerId={nextViewer} />)
    await screen.findByRole('button', { name: 'Subir: Planejar' })
    expect(
      within(screen.getByRole('list', { name: 'Ordem dos passos' })).getAllByRole('listitem')[0]
        ?.textContent,
    ).toContain('Testar')
    expect(calls.at(-1)?.viewer).toBe(nextViewer)
    act(() => window.dispatchEvent(new Event('sz:session-changed')))
    expect(
      await screen.findByText('A sessão mudou. Abra a atividade de novo para continuar.'),
    ).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Ordem dos passos' }) === null).toBe(true)
    expect(calls).toHaveLength(2)
  })
})

for (const familyStorage of [false, true]) {
  test(`late demo JSON stays closed after ${familyStorage ? 'family storage' : 'session'} change`, async () => {
    let resolveBody!: (value: ReturnType<typeof demo>) => void
    let reading = false
    const body = new Promise<ReturnType<typeof demo>>((resolve) => {
      resolveBody = resolve
    })
    install(() => {
      const response = Response.json(demo())
      response.json = async () => {
        reading = true
        return body
      }
      return response
    })
    render(<DemoClient {...props} />)
    await waitFor(() => expect(reading).toBe(true))
    act(() =>
      window.dispatchEvent(
        familyStorage
          ? new StorageEvent('storage', { key: 'sz:familia:session-change' })
          : new Event('sz:session-changed'),
      ),
    )
    await act(async () => {
      resolveBody(demo())
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(screen.queryByRole('heading', { name: 'Jogo de treino' }) === null).toBe(true)
    expect(
      screen.queryByText('A sessão mudou. Abra a atividade de novo para continuar.') !== null,
    ).toBe(true)
    expect(calls.length).toBe(1)
  })
}

test('a material Blob finishing after unmount never starts a download', async () => {
  let release!: () => void
  let reading = false
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  install((call) => {
    if (!call.path.includes('/materiais/')) return Response.json(demo())
    const response = new Response('instrucoes', { headers: { 'content-type': 'text/plain' } })
    response.blob = async () => {
      reading = true
      await gate
      return new Blob(['instrucoes'], { type: 'text/plain' })
    }
    return response
  })
  const originalCreate = URL.createObjectURL
  const originalClick = HTMLAnchorElement.prototype.click
  let urls = 0,
    downloads = 0
  URL.createObjectURL = () => {
    urls++
    return 'blob:late-material'
  }
  HTMLAnchorElement.prototype.click = () => {
    downloads++
  }
  try {
    const view = render(<DemoClient {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Baixar as instruções desta etapa' }))
    await waitFor(() => expect(reading).toBe(true))
    view.unmount()
    await act(async () => {
      release()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(urls).toBe(0)
    expect(downloads).toBe(0)
  } finally {
    URL.createObjectURL = originalCreate
    HTMLAnchorElement.prototype.click = originalClick
  }
})

test('entering play reads the latest saved project instead of replaying an editor cache', async () => {
  const latestProject = { id: 'latest-from-server' }
  install((call) =>
    call.method === 'POST'
      ? Response.json(demo())
      : Response.json({ revision: 2, project: latestProject, text: JSON.stringify(latestProject) }),
  )
  render(<DemoClient {...props} />)
  await screen.findByTestId('editor')
  const acknowledge = editorSaved
  if (!acknowledge) throw new Error('Editor did not expose its save callback')
  act(() =>
    acknowledge({
      revision: 1,
      sha256: 'a'.repeat(64),
      text: JSON.stringify({ id: 'old-editor-cache' }),
    }),
  )
  fireEvent.click(screen.getByRole('button', { name: '2. Jogar' }))
  await screen.findByTestId('palco')
  expect(
    calls.some((call) => call.path.endsWith(`/projetos/${BUILD}`) && call.method === 'GET'),
  ).toBe(true)
  expect(playedProject).toEqual(latestProject)
})

test('the adult can consult and export its saved work after editing closes, without opening a player', async () => {
  const current = demo()
  const readUntil = new Date(Date.now() + 86400000).toISOString()
  const response = {
    ...current,
    capabilities: {
      ...current.capabilities,
      state: 'continuity',
      canEdit: false,
      canExecute: false,
      editUntil: new Date(Date.now() - 86400000).toISOString(),
      readUntil,
    },
  }
  install(() => Response.json(response))
  render(<DemoClient {...props} />)
  await screen.findByTestId('editor')
  expect(editorReadOnly).toBe(true)
  expect(screen.getByText(/prazo para editar terminou/).textContent).toContain(
    'somente para consulta',
  )
  expect(screen.getByRole('button', { name: 'Baixar meu projeto' }).hasAttribute('disabled')).toBe(
    false,
  )
  fireEvent.click(screen.getByRole('button', { name: '2. Jogar' }))
  expect(screen.queryByTestId('palco') === null).toBe(true)
  expect(calls.filter((call) => call.method === 'GET')).toHaveLength(0)
})

test('an expired demo exposes neither its instructions nor editor or export action', async () => {
  const current = demo()
  install(() =>
    Response.json({
      ...current,
      capabilities: {
        ...current.capabilities,
        state: 'expired',
        canEdit: false,
        canExecute: false,
        canRead: false,
        canExport: false,
      },
    }),
  )
  render(<DemoClient {...props} />)
  await screen.findByText('Este trabalho não está disponível para consulta agora.')
  expect(screen.queryByTestId('editor') === null).toBe(true)
  expect(screen.queryByRole('button', { name: 'Baixar meu projeto' }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: 'Baixar as instruções desta etapa' }) === null).toBe(
    true,
  )
  expect(calls).toHaveLength(1)
})

test('export downloads the exact saved snapshot in the native Studio format', async () => {
  const snapshot = '{"name":"Meu jogo","custom":"preservado"}'
  install((call) =>
    call.method === 'GET'
      ? Response.json({ revision: 2, text: snapshot, project: JSON.parse(snapshot) })
      : Response.json(demo()),
  )
  const originalCreate = URL.createObjectURL,
    originalClick = HTMLAnchorElement.prototype.click
  let exported: Blob | null = null
  let filename = ''
  URL.createObjectURL = (blob) => {
    exported = blob as Blob
    return 'blob:own-project-export'
  }
  HTMLAnchorElement.prototype.click = function () {
    filename = this.download
  }
  try {
    render(<DemoClient {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Baixar meu projeto' }))
    await waitFor(() => expect(filename).toBe('jogo-de-treino.szproject.json'))
    expect(await exported!.text()).toBe(snapshot)
  } finally {
    URL.createObjectURL = originalCreate
    HTMLAnchorElement.prototype.click = originalClick
  }
})

test('retrying an unavailable requalification never revives the preceding player while open is pending', async () => {
  const gate = Promise.withResolvers<ReturnType<typeof demo>>()
  let opens = 0
  install((call) => {
    if (call.method === 'POST') {
      if (++opens === 1) return Response.json(demo())
      const response = Response.json(demo())
      response.json = () => gate.promise
      return response
    }
    if (call.path.endsWith(`/projetos/${BUILD}`))
      return Response.json({ revision: 1, text: '{"name":"saved"}', project: { name: 'saved' } })
    return Response.json(
      { error: { code: 'TEMPORARY', message: 'Conferência temporariamente indisponível.' } },
      { status: 503 },
    )
  })
  const view = render(<DemoClient {...props} />)
  try {
    fireEvent.click(await screen.findByRole('button', { name: '2. Jogar' }))
    await screen.findByTestId('palco')
    act(() => window.dispatchEvent(new Event('focus')))
    await screen.findByText('Conferência temporariamente indisponível.')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(opens).toBe(2))
    expect(screen.queryByTestId('palco') === null).toBe(true)
    expect(screen.queryByTestId('editor') === null).toBe(true)
  } finally {
    await act(async () => {
      gate.resolve(demo())
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    view.unmount()
  }
})

test('an editing deadline crossed during JSON parsing requalifies before exposing a writable editor', async () => {
  const clock = Date.now
  let now = clock()
  Date.now = () => now
  const gate = Promise.withResolvers<typeof initial>()
  let parsing = false
  const initial = {
    ...demo(),
    capabilities: {
      ...demo().capabilities,
      editUntil: new Date(now + 1000).toISOString(),
      readUntil: new Date(now + 86400000).toISOString(),
    },
  }
  const responseAfterEnd = {
    ...initial,
    capabilities: {
      ...initial.capabilities,
      state: 'continuity',
      canEdit: false,
      canExecute: false,
    },
  }
  install((call) => {
    if (call.method === 'POST') {
      const response = Response.json(initial)
      response.json = () => {
        parsing = true
        return gate.promise
      }
      return response
    }
    return Response.json(responseAfterEnd)
  })
  const view = render(<DemoClient {...props} />)
  try {
    await waitFor(() => expect(parsing).toBe(true))
    await act(async () => {
      now += 2000
      gate.resolve(initial)
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    await waitFor(() =>
      expect(
        calls.some((call) => call.method === 'GET' && call.path.endsWith(`/demonstracoes/${DEMO}`)),
      ).toBe(true),
    )
    await screen.findByTestId('editor')
    expect(editorReadOnly).toBe(true)
  } finally {
    Date.now = clock
    gate.resolve(initial)
    view.unmount()
  }
})

test('uma rajada de foco compartilha a leitura pendente da demonstração', async () => {
  const gate = Promise.withResolvers<Response>()
  install((call) => (call.method === 'GET' ? gate.promise : Response.json(demo())))
  const view = render(<DemoClient {...props} />)
  try {
    await screen.findByRole('button', { name: '2. Jogar' })
    act(() => {
      for (let i = 0; i < 5; i++) window.dispatchEvent(new Event('focus'))
    })
    expect(calls.filter((call) => call.method === 'GET' && call.path.endsWith(DEMO))).toHaveLength(
      1,
    )
  } finally {
    view.unmount()
    await act(async () => gate.resolve(Response.json(demo())))
  }
})
