import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { MISSAO_SABER_PILOT_ACTIVITIES } from '@sistemazero/core/activity-interactions/pilot'
import {
  type ActivityDraftView,
  CreateActivityDraftCommandSchema,
  emptyActivityDraftContent,
  SaveActivityDraftCommandSchema,
} from '@sistemazero/core/activity-library'

// Isolado pelo teste pai: React precisa conhecer o DOM antes de inicializar os formulários.
if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { MissaoSaberImport } = await import('../../src/app/admin/bibliotecas/missao-saber-import')

const LIBRARY = '11111111-1111-4111-8111-111111111111'
const DRAFT = '22222222-2222-4222-8222-222222222222'
const ACTIVITY = '33333333-3333-4333-8333-333333333333'
const originalFetch = globalThis.fetch
const roots: { root: ReturnType<typeof createRoot>; container: HTMLDivElement }[] = []
type Sent = { path: string; method: string; body: unknown }

afterEach(async () => {
  for (const { root, container } of roots.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  globalThis.fetch = originalFetch
})

function setupServer({
  failCreates = 0,
  failSaves = 0,
}: {
  failCreates?: number
  failSaves?: number
} = {}) {
  const sent: Sent[] = []
  let draft: ActivityDraftView | null = null
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const method = init?.method ?? 'GET'
      const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      sent.push({ path, method, body })
      if (path === '/api/activity-library/drafts' && method === 'POST') {
        const command = CreateActivityDraftCommandSchema.parse(body)
        if (failCreates-- > 0)
          return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
        draft = {
          id: DRAFT,
          activityId: ACTIVITY,
          libraryId: command.libraryId,
          version: 1,
          content: emptyActivityDraftContent(command.title),
          state: 'active',
          updatedAt: '2026-12-08T12:00:00.000Z',
        }
        return Response.json(draft, { status: 201 })
      }
      if (path === `/api/activity-library/drafts/${DRAFT}` && method === 'PUT') {
        const command = SaveActivityDraftCommandSchema.parse(body)
        if (failSaves-- > 0)
          return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
        if (!draft || command.expectedVersion !== draft.version)
          return Response.json({ error: { code: 'VERSION_CONFLICT' } }, { status: 409 })
        draft = { ...draft, content: command.content, version: draft.version + 1 }
        return Response.json(draft)
      }
      throw new Error(`Requisição inesperada: ${method} ${path}`)
    },
    { preconnect: originalFetch.preconnect },
  )
  return { sent, currentDraft: () => draft }
}

function button(label: string): HTMLButtonElement {
  const found = [...document.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === label,
  )
  if (!found) throw new Error(`Botão ausente: ${label}`)
  return found
}

function select(id: string): HTMLSelectElement {
  const found = document.getElementById(id)
  if (!(found instanceof HTMLSelectElement)) throw new Error(`Campo ausente: ${id}`)
  return found
}

async function change(id: string, value: string) {
  await act(async () => {
    const control = select(id)
    control.value = value
    control.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

async function click(label: string) {
  await act(async () => {
    button(label).click()
  })
}

async function render(framework: string | null = null) {
  const opened: { draftId: string; activityId: string }[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () =>
    root.render(
      <MissaoSaberImport
        libraryId={LIBRARY}
        curriculumFramework={framework}
        onOpenDraft={(draftId, activityId) => opened.push({ draftId, activityId })}
      />,
    ),
  )
  return { opened, container }
}

test('cada faixa mostra três modelos e mudar a atividade atualiza a proposta sem rede', async () => {
  const { sent } = setupServer()
  await render('BNCC')
  for (const band of ['explorador', 'construtor', 'inventor']) {
    await change('missao-band', band)
    const expected = MISSAO_SABER_PILOT_ACTIVITIES.filter(
      (item) => item.recommendedAgeBand === band,
    )
    expect([...select('missao-template').options].map((item) => item.value)).toEqual(
      expected.map((item) => item.id),
    )
    expect(select('missao-template').value).toBe(expected[0]!.id)
    const last = expected[2]!
    await change('missao-template', last.id)
    expect(document.body.textContent?.includes(last.summary)).toBe(true)
    expect(document.body.textContent?.includes(last.objective)).toBe(true)
  }
  expect(
    document.body.textContent?.includes('Confira os vínculos já preenchidos antes de publicar.'),
  ).toBe(true)
  expect(document.body.textContent?.includes('A dificuldade dentro da faixa')).toBe(true)
  expect(sent).toEqual([])
})

test('preparar envia POST e PUT válidos do modelo escolhido e abre somente o rascunho', async () => {
  const server = setupServer()
  const { opened } = await render()
  const selected = MISSAO_SABER_PILOT_ACTIVITIES.find(
    (item) => item.id === 'missao-saber-inventor-maquina-instrucoes',
  )!
  await change('missao-band', 'inventor')
  await change('missao-template', selected.id)
  await click('Preparar rascunho')
  expect(server.sent.map((item) => [item.method, item.path])).toEqual([
    ['POST', '/api/activity-library/drafts'],
    ['PUT', `/api/activity-library/drafts/${DRAFT}`],
  ])
  const create = CreateActivityDraftCommandSchema.parse(server.sent[0]?.body)
  const save = SaveActivityDraftCommandSchema.parse(server.sent[1]?.body)
  expect(create.libraryId).toBe(LIBRARY)
  expect(create.title).toBe(selected.title)
  expect(save.expectedVersion).toBe(1)
  expect(save.draftId).toBe(DRAFT)
  expect(save.requestId).not.toBe(create.requestId)
  expect(save.content.record?.ageBand).toBe('inventor')
  expect(save.content.curricularReferences.length).toBeGreaterThan(0)
  expect(
    save.content.record?.pedagogicalClassifications?.every((entry) => entry.status === 'reviewed'),
  ).toBe(true)
  const workspace = save.content.variants[0]?.steps[0]?.workspace
  expect(workspace?.kind).toBe('interactive')
  if (workspace?.kind !== 'interactive') throw new Error('Modelo não contém o desafio')
  expect(workspace.interaction).toEqual(selected.interaction)
  expect(server.currentDraft()?.version).toBe(2)
  expect(opened).toEqual([{ draftId: DRAFT, activityId: ACTIVITY }])
  expect(
    [...document.querySelectorAll('button')].some((item) =>
      /publicar|aprovar/i.test(item.textContent ?? ''),
    ),
  ).toBe(false)
})

test('falha ao salvar conserva rascunho, IDs e conteúdo e repete somente o PUT', async () => {
  const server = setupServer({ failSaves: 1 })
  const { opened } = await render()
  await click('Preparar rascunho')
  expect(document.querySelector('[role="alert"]') !== null).toBe(true)
  expect(opened).toEqual([])
  expect(select('missao-band').disabled).toBe(true)
  expect(select('missao-template').disabled).toBe(true)
  expect(button('Abrir rascunho iniciado').disabled).toBe(false)
  await click('Continuar preparação')
  expect(server.sent.map((item) => item.method)).toEqual(['POST', 'PUT', 'PUT'])
  expect(server.sent[2]?.body).toEqual(server.sent[1]?.body)
  expect(opened).toEqual([{ draftId: DRAFT, activityId: ACTIVITY }])
  expect(document.querySelector('[role="alert"]') === null).toBe(true)
})

test('falha ao criar repete o mesmo requestId antes de salvar', async () => {
  const server = setupServer({ failCreates: 1 })
  const { opened } = await render()
  await click('Preparar rascunho')
  expect(server.sent).toHaveLength(1)
  expect(opened).toEqual([])
  await click('Continuar preparação')
  expect(server.sent.map((item) => item.method)).toEqual(['POST', 'POST', 'PUT'])
  expect(server.sent[1]?.body).toEqual(server.sent[0]?.body)
  expect(opened).toEqual([{ draftId: DRAFT, activityId: ACTIVITY }])
})

test('após falha é possível abrir o rascunho iniciado sem criar outro ou publicar', async () => {
  const server = setupServer({ failSaves: 1 })
  const { opened } = await render()
  await click('Preparar rascunho')
  await click('Abrir rascunho iniciado')
  expect(opened).toEqual([{ draftId: DRAFT, activityId: ACTIVITY }])
  expect(server.sent.map((item) => item.method)).toEqual(['POST', 'PUT'])
})
