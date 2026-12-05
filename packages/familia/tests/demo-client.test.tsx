import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'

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
    }: {
      source: { key: string }
      idleText?: string
    }) => (
      <p data-testid="editor">
        {source.key} · {idleText}
      </p>
    ),
    ActivityStudioPlayStage: () => <p data-testid="palco">jogo</p>,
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

const originalFetch = globalThis.fetch
type Call = { path: string; method: string; body: unknown; viewer: string | null }
let calls: Call[] = []
function install(respond: (call: Call) => Response) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        viewer: new Headers(init?.headers).get('x-sz-viewer'),
      }
      calls.push(call)
      return respond(call)
    }),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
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

describe('a tela de experimentar como adulto', () => {
  test('abre a demonstração, diz que nada conta para a criança e não tem concluir', async () => {
    install(() => Response.json(demo()))
    render(<DemoClient {...props} />)
    expect(await screen.findByRole('heading', { name: 'Jogo de treino' })).toBeTruthy()
    expect(screen.getByText(/Nada daqui conta como trabalho de Theo/)).toBeTruthy()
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
