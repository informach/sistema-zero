import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityDraftView,
  type ActivityLibraryView,
  type ActivityMaterialRecord,
  type ActivityPreviewView,
  type ActivityPublicationIssue,
  type ActivityRevisionView,
  type EditorialReviewView,
  emptyActivityDraftContent,
} from '@sistemazero/core/activity-library'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react'),
  { createRoot } = await import('react-dom/client')
const { ActivityLibrariesClient } = await import(
  '../../src/app/admin/bibliotecas/activity-libraries-client'
)
const originalFetch = globalThis.fetch
const roots: { root: ReturnType<typeof createRoot>; container: HTMLDivElement }[] = []
afterEach(async () => {
  for (const { root, container } of roots.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  globalThis.fetch = originalFetch
})

const me = '11111111-1111-4111-8111-111111111111',
  colleague = '22222222-2222-4222-8222-222222222222',
  libraryId = '33333333-3333-4333-8333-333333333333',
  draftId = '44444444-4444-4444-8444-444444444444',
  activityId = '55555555-5555-4555-8555-555555555555',
  previewId = '66666666-6666-4666-8666-666666666666',
  reviewId = '77777777-7777-4777-8777-777777777777',
  revisionId = '88888888-8888-4888-8888-888888888888',
  materialId = '99999999-9999-4999-8999-999999999999'
const sha = (c: string) => c.repeat(64)
const at = '2026-12-02T12:00:00.000Z'

function libraryView(overrides: Partial<ActivityLibraryView> = {}): ActivityLibraryView {
  return {
    id: libraryId,
    slug: 'matematica-no-3-ano',
    title: 'Matemática no 3º ano',
    description: '',
    curriculumFramework: 'BNCC',
    state: 'draft',
    version: 1,
    publishedAt: null,
    publishedActivityCount: 0,
    activityCount: 0,
    updatedAt: at,
    ...overrides,
  }
}

type Sent = { url: string; method: string; body: unknown }
type Server = {
  libraries: ActivityLibraryView[]
  draft: ActivityDraftView | null
  previews: ActivityPreviewView[]
  reviews: EditorialReviewView[]
  revisions: ActivityRevisionView[]
  materials: ActivityMaterialRecord[]
  /** Quantos PUTs ao R2 ainda falham (rede caída, URL vencida). */
  failPuts?: number
  previewIssues: ActivityPublicationIssue[]
  reviewRefusal: { status: number; code: string; message: string } | null
}

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/** O BFF de mentira: guarda o estado e responde como o servidor responderia. */
function serve(server: Server, sent: Sent[]) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input),
      method = init?.method ?? 'GET'
    const body =
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : undefined
    sent.push({ url, method, body: body ?? (init?.body ? 'binary' : undefined) })
    if (url.startsWith('https://r2.test/')) {
      if ((server.failPuts ?? 0) > 0) {
        server.failPuts = (server.failPuts ?? 0) - 1
        return new Response(null, { status: 403 })
      }
      return new Response(null, { status: 200 })
    }
    const path = new URL(url, 'http://admin.test').pathname.replace('/api/activity-library', '')
    if (path === '/libraries' && method === 'GET')
      return reply({ items: server.libraries, nextCursor: null, hasMore: false })
    if (path === '/libraries' && method === 'POST') {
      const created = libraryView({
        slug: String(body?.slug),
        title: String(body?.title),
        curriculumFramework: (body?.curriculumFramework as string | null) ?? null,
      })
      server.libraries = [created]
      return reply(created, 201)
    }
    const summary = server.draft
      ? {
          activityId,
          libraryId,
          draftId,
          draftVersion: server.draft.version,
          title: server.draft.content.title,
          currentRevisionId: server.revisions.find((r) => r.current)?.id ?? null,
          currentRevisionNumber: server.revisions.find((r) => r.current)?.number ?? null,
          updatedAt: at,
        }
      : null
    if (path === `/libraries/${libraryId}/activities/${activityId}`) return reply(summary)
    if (path === `/libraries/${libraryId}` && method === 'GET')
      return reply(server.libraries.find((item) => item.id === libraryId))
    if (path === `/libraries/${libraryId}/activities`)
      return reply({ items: summary ? [summary] : [], nextCursor: null, hasMore: false })
    if (path === '/materials')
      return reply({ items: server.materials, nextCursor: null, hasMore: false })
    if (path === '/materials/reserve') {
      const material: ActivityMaterialRecord = {
        id: materialId,
        sha256: String(body?.sha256),
        mime: String(body?.mime),
        bytes: Number(body?.bytes),
        audience: body?.audience as ActivityMaterialRecord['audience'],
        title: String(body?.title),
        licenseRef: String(body?.licenseRef),
        licenseNote: String(body?.licenseNote),
        state: 'reserved',
        createdAt: at,
        confirmedAt: null,
      }
      server.materials = [material]
      return reply({
        material,
        upload: {
          url: 'https://r2.test/put',
          method: 'PUT',
          headers: { 'content-type': material.mime },
        },
      })
    }
    if (path === '/materials/confirm') {
      server.materials = server.materials.map((m) => ({
        ...m,
        state: 'confirmed',
        confirmedAt: at,
      }))
      return reply(server.materials[0])
    }
    if (path === '/drafts' && method === 'POST') {
      server.draft = {
        id: draftId,
        activityId,
        libraryId,
        version: 1,
        content: emptyActivityDraftContent(String(body?.title)),
        state: 'active',
        updatedAt: at,
      }
      return reply(server.draft, 201)
    }
    if (path === `/drafts/${draftId}` && method === 'GET') return reply(server.draft)
    if (path === `/drafts/${draftId}` && method === 'PUT') {
      if (!server.draft || body?.expectedVersion !== server.draft.version)
        return reply({ error: { code: 'VERSION_CONFLICT', message: 'x' } }, 409)
      server.draft = {
        ...server.draft,
        version: server.draft.version + 1,
        content: body?.content as ActivityDraftView['content'],
      }
      return reply(server.draft)
    }
    if (path === `/drafts/${draftId}/previews` && method === 'GET') return reply(server.previews)
    if (path === `/drafts/${draftId}/previews` && method === 'POST') {
      const preview: ActivityPreviewView = {
        id: previewId,
        draftId,
        draftVersion: Number(body?.expectedVersion),
        libraryVersion: 1,
        contentSha256: sha('c'),
        ready: server.previewIssues.length === 0,
        issues: server.previewIssues,
        createdAt: at,
      }
      server.previews = [preview]
      return reply(preview, 201)
    }
    if (path === `/previews/${previewId}/reviews` && method === 'GET') return reply(server.reviews)
    if (path === `/previews/${previewId}/reviews` && method === 'POST') {
      const refusal = server.reviewRefusal
      if (refusal)
        return reply({ error: { code: refusal.code, message: refusal.message } }, refusal.status)
      return reply({}, 201)
    }
    if (path === `/activities/${activityId}/revisions`) return reply(server.revisions)
    if (path === `/drafts/${draftId}/publish`) {
      server.revisions = [
        {
          id: revisionId,
          activityId,
          libraryId,
          number: 1,
          title: server.draft?.content.title ?? '',
          contentSha256: sha('c'),
          previewId,
          reviewId,
          publishedBy: me,
          approvedBy: colleague,
          publishedAt: at,
          current: true,
          withdrawal: null,
        },
      ]
      return reply(server.revisions[0], 201)
    }
    if (path === `/revisions/${revisionId}/withdraw`) return reply(server.revisions[0])
    return reply({ error: { code: 'NOT_FOUND', message: path } }, 404)
  }) as typeof fetch
}

function server(overrides: Partial<Server> = {}): Server {
  return {
    libraries: [],
    draft: null,
    previews: [],
    reviews: [],
    revisions: [],
    materials: [],
    previewIssues: [],
    reviewRefusal: null,
    ...overrides,
  }
}

async function settle() {
  for (let i = 0; i < 8; i++) await act(async () => new Promise((r) => setTimeout(r, 0)))
}
function buttons(text: string, exact = false) {
  return [...document.querySelectorAll('button')].filter((item) => {
    const label = item.textContent?.trim() ?? ''
    return exact ? label === text : label.startsWith(text)
  })
}
function button(text: string, exact = false) {
  const value = buttons(text, exact)[0]
  if (!value) throw new Error(`Botão ausente: ${text}`)
  return value
}
async function type(id: string, value: string) {
  const control = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null
  if (!control) throw new Error(`Campo ausente: ${id}`)
  const prototype =
    control instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  await act(async () => {
    setter?.call(control, value)
    control.dispatchEvent(new Event('input', { bubbles: true }))
    control.dispatchEvent(new Event('change', { bubbles: true }))
  })
}
async function click(element: HTMLElement) {
  await act(async () => {
    element.click()
  })
  await settle()
}
async function render(canWrite: boolean) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<ActivityLibrariesClient canWrite={canWrite} userId={me} />))
  await settle()
}
const text = () => document.body.textContent ?? ''

test('a equipe só lê: faixa de só leitura e nenhum botão de criar', async () => {
  serve(server({ libraries: [libraryView()] }), [])
  await render(false)
  expect(text().includes('Só leitura.')).toBe(true)
  expect(buttons('Nova biblioteca').length).toBe(0)
  await click(button('Matemática no 3º ano'))
  expect(buttons('Publicar a biblioteca').length).toBe(0)
  expect(buttons('Criar o rascunho').length).toBe(0)
})

test('cria a biblioteca, escreve o rascunho, salva, gera a prévia e publica com a aprovação', async () => {
  const state = server({
    reviews: [
      {
        id: reviewId,
        previewId,
        contentSha256: sha('c'),
        reviewerId: colleague,
        decision: 'approved',
        summary: 'Projeto base sem a regra; a solução cumpre.',
        criteria: [],
        createdAt: at,
      },
    ],
  })
  const sent: Sent[] = []
  serve(state, sent)
  await render(true)

  await click(button('Nova biblioteca'))
  await type('library-title', 'Matemática no 3º ano')
  expect((document.getElementById('library-slug') as HTMLInputElement).value).toBe(
    'matematica-no-3-ano',
  )
  await type('library-framework', 'BNCC')
  await click(button('Criar a biblioteca'))
  const created = sent.find((row) => row.method === 'POST' && row.url.endsWith('/libraries'))
  expect(created?.body).toMatchObject({
    slug: 'matematica-no-3-ano',
    title: 'Matemática no 3º ano',
    description: '',
    curriculumFramework: 'BNCC',
  })
  expect(typeof (created?.body as { requestId?: unknown }).requestId).toBe('string')

  await type('activity-new-title', 'Regra que muda o jogo')
  await click(button('Criar o rascunho'))
  expect(text().includes('Versão 1')).toBe(true)
  expect(button('Gerar a prévia').disabled).toBe(false)
  expect(button('Salvar o rascunho').disabled).toBe(true)

  await click(button('Adicionar critério'))
  expect(text().includes('Mudanças não salvas')).toBe(true)
  expect(button('Gerar a prévia').disabled).toBe(true)
  await click(button('Salvar o rascunho'))
  const save = sent.find((row) => row.method === 'PUT')
  expect(save?.body).toMatchObject({ draftId, expectedVersion: 1 })
  expect((save?.body as { content: { criteria: unknown[] } }).content.criteria.length).toBe(1)
  expect(text().includes('Rascunho salvo.')).toBe(true)
  expect(text().includes('Mudanças não salvas')).toBe(false)

  expect(button('Publicar a atividade').disabled).toBe(true)
  await click(button('Gerar a prévia'))
  const preview = sent.find((row) => row.method === 'POST' && row.url.endsWith('/previews'))
  expect(preview?.body).toMatchObject({ draftId, expectedVersion: 2 })
  expect(text().includes('Pronta para revisar')).toBe(true)
  expect(text().includes('Outra pessoa da equipe')).toBe(true)
  expect(text().includes('Prévia aprovada. Pode publicar.')).toBe(true)

  await click(button('Publicar a atividade'))
  await click(button('Publicar', true))
  const publish = sent.find((row) => row.url.endsWith('/publish'))
  expect(publish?.body).toMatchObject({
    draftId,
    expectedVersion: 2,
    expectedCurrentRevisionId: null,
    previewId,
    contentSha256: sha('c'),
    reviewId,
  })
  expect(text().includes('Atividade publicada.')).toBe(true)
  expect(text().includes('Revisão 1')).toBe(true)
  expect(text().includes('Vigente')).toBe(true)
})

test('prévia com faltas mostra onde falta; revisão pela autora mostra a recusa do servidor', async () => {
  const draft: ActivityDraftView = {
    id: draftId,
    activityId,
    libraryId,
    version: 3,
    content: emptyActivityDraftContent('Regra'),
    state: 'active',
    updatedAt: at,
  }
  const state = server({
    libraries: [libraryView({ activityCount: 1 })],
    draft,
    previewIssues: [
      {
        code: 'LEARNER_DOCUMENT_REQUIRED',
        path: ['variants', 0, 'steps', 1, 'learnerDocument'],
        message: 'A etapa precisa do documento da criança.',
      },
    ],
  })
  serve(state, [])
  await render(true)
  await click(button('Matemática no 3º ano'))
  await click(button('Regra'))
  await click(button('Gerar a prévia'))
  expect(text().includes('Com faltas')).toBe(true)
  expect(text().includes('Falta o documento da criança')).toBe(true)
  expect(text().includes('variante 1 › etapa 2 › documento da criança')).toBe(true)
  expect(buttons('Registrar a revisão').length).toBe(0)

  state.previewIssues = []
  state.reviewRefusal = { status: 403, code: 'SELF_REVIEW', message: 'x' }
  state.draft = {
    ...draft,
    content: {
      ...draft.content,
      criteria: [
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          statement: 'Muda a regra',
          scope: 'artifact',
          verification: 'editorial_observation',
          ruleRef: null,
          requiresAuthorialChange: true,
        },
      ],
      variants: [
        {
          id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          title: 'Em casa',
          audience: 'home',
          devices: ['desktop'],
          format: null,
          authorialContribution: '',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: null,
          prerequisites: [],
          supports: [],
          alternatives: [],
          steps: [],
        },
      ],
    },
  }
  const sent: Sent[] = []
  serve(state, sent)
  await click(button('Voltar à biblioteca'))
  await click(button('Regra'))
  await click(button('Gerar a prévia'))
  expect(text().includes('Pronta para revisar')).toBe(true)
  expect(text().includes('Variante 1: Em casa › Critério 1: Muda a regra')).toBe(true)
  expect(button('Registrar a revisão').disabled).toBe(true)
  await type('review-summary', 'Conferi o projeto base e a solução.')
  await click(button('Registrar a revisão'))
  const review = sent.find((row) => row.method === 'POST' && row.url.endsWith('/reviews'))
  expect(review?.body).toMatchObject({
    previewId,
    contentSha256: sha('c'),
    decision: 'approved',
    summary: 'Conferi o projeto base e a solução.',
    criteria: [
      {
        variantId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        criterionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        baseline: 'not_met',
        solution: 'met',
        note: '',
      },
    ],
  })
  expect(text().includes('Quem escreveu o rascunho não revisa.')).toBe(true)
  expect(button('Publicar a atividade').disabled).toBe(true)
})

function readyDraftState(overrides: Partial<Server> = {}) {
  const draft: ActivityDraftView = {
    id: draftId,
    activityId,
    libraryId,
    version: 3,
    content: emptyActivityDraftContent('Regra'),
    state: 'active',
    updatedAt: at,
  }
  const preview: ActivityPreviewView = {
    id: previewId,
    draftId,
    draftVersion: 3,
    libraryVersion: 1,
    contentSha256: sha('c'),
    ready: true,
    issues: [],
    createdAt: at,
  }
  return server({
    libraries: [libraryView({ activityCount: 1 })],
    draft,
    previews: [preview],
    reviews: [approvedReview],
    ...overrides,
  })
}
const approvedReview: EditorialReviewView = {
  id: reviewId,
  previewId,
  contentSha256: sha('c'),
  reviewerId: colleague,
  decision: 'approved',
  summary: 'Projeto base sem a regra; a solução cumpre.',
  criteria: [],
  createdAt: at,
}

test('prévia de outra versão da biblioteca aparece desatualizada e não publica', async () => {
  serve(readyDraftState({ libraries: [libraryView({ activityCount: 1, version: 2 })] }), [])
  await render(true)
  await click(button('Matemática no 3º ano'))
  await click(button('Regra'))
  // O Members recusa PREVIEW_STALE quando a biblioteca mudou depois da prévia.
  expect(text().includes('Desatualizada: a biblioteca mudou depois dela')).toBe(true)
  expect(text().includes('Prévia aprovada. Pode publicar.')).toBe(false)
  expect(button('Publicar a atividade').disabled).toBe(true)
})

test('revisão mais nova pedindo mudanças segura a publicação, mesmo com aprovação antiga', async () => {
  const third = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  serve(
    readyDraftState({
      reviews: [
        approvedReview,
        {
          ...approvedReview,
          id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
          reviewerId: third,
          decision: 'changes_requested',
          summary: 'Falta o guia da família.',
          createdAt: '2026-12-02T13:00:00.000Z',
        },
      ],
    }),
    [],
  )
  await render(true)
  await click(button('Matemática no 3º ano'))
  await click(button('Regra'))
  expect(text().includes('A revisão mais recente pede mudanças.')).toBe(true)
  expect(button('Publicar a atividade').disabled).toBe(true)
})

test('a substituta de uma retirada só oferece revisões posteriores', async () => {
  const revision = (number: number, id: string): ActivityRevisionView => ({
    id,
    activityId,
    libraryId,
    number,
    title: 'Regra',
    contentSha256: sha(String(number)),
    previewId,
    reviewId,
    publishedBy: me,
    approvedBy: colleague,
    publishedAt: at,
    current: number === 3,
    withdrawal: null,
  })
  const ids = [
    'e1111111-1111-4111-8111-111111111111',
    'e2222222-2222-4222-8222-222222222222',
    'e3333333-3333-4333-8333-333333333333',
  ]
  serve(readyDraftState({ revisions: ids.map((id, index) => revision(index + 1, id)) }), [])
  await render(true)
  await click(button('Matemática no 3º ano'))
  await click(button('Regra'))
  const options = (id: string) =>
    [...(document.getElementById(`withdraw-${id}-replacement`) as HTMLSelectElement).options].map(
      (option) => option.textContent,
    )
  await click(buttons('Retirar esta revisão')[0] as HTMLButtonElement)
  expect(options(ids[2] as string)).toEqual(['Nenhuma'])
  await click(button('Cancelar'))
  const last = buttons('Retirar esta revisão').at(-1) as HTMLButtonElement
  await click(last)
  expect(options(ids[0] as string)).toEqual(['Nenhuma', 'Revisão 3', 'Revisão 2'])
})

test('currículo de referência com espaço é apontado no campo e não envia', async () => {
  const sent: Sent[] = []
  serve(server({ libraries: [libraryView()] }), sent)
  await render(true)
  await click(button('Matemática no 3º ano'))
  await type('library-edit-framework', 'BNCC 2018')
  expect(text().includes('Sem espaços no nome do currículo')).toBe(true)
  expect(button('Salvar os dados').disabled).toBe(true)
  await click(button('Todas as bibliotecas'))
  await click(button('Nova biblioteca'))
  await type('library-title', 'Ciências')
  await type('library-framework', 'BNCC 2018')
  expect(text().includes('Sem espaços no nome do currículo')).toBe(true)
  expect(button('Criar a biblioteca').disabled).toBe(true)
  expect(sent.filter((row) => row.method !== 'GET')).toEqual([])
})

test('envio de material exige licença, envia direto e confirma depois de subir', async () => {
  const sent: Sent[] = []
  serve(server(), sent)
  await render(true)
  await click(button('Materiais'))
  const input = document.getElementById('material-file') as HTMLInputElement
  const file = new File(['conteudo do guia'], 'guia.pdf', { type: 'application/pdf' })
  await act(async () => {
    Object.defineProperty(input, 'files', { value: [file], configurable: true })
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await settle()
  expect((document.getElementById('material-title') as HTMLInputElement).value).toBe('guia.pdf')
  expect(button('Enviar material').disabled).toBe(true)
  expect(text().includes('sem as duas o material não entra')).toBe(true)

  await type('material-license', 'CC BY')
  await type('material-license-note', 'Guia escrito pela equipe.')
  expect(text().includes('Sem espaços no código da licença.')).toBe(true)
  expect(button('Enviar material').disabled).toBe(true)
  await type('material-license', 'CC-BY-4.0')
  expect(button('Enviar material').disabled).toBe(false)
  await click(button('Enviar material'))
  await settle()
  const order = sent
    .filter((row) => row.method !== 'GET')
    .map((row) => `${row.method} ${row.url.replace('/api/activity-library', '')}`)
  expect(order).toEqual([
    'POST /materials/reserve',
    'PUT https://r2.test/put',
    'POST /materials/confirm',
  ])
  const reserve = sent.find((row) => row.url.endsWith('/materials/reserve'))?.body as Record<
    string,
    unknown
  >
  expect(reserve.mime).toBe('application/pdf')
  expect(reserve.audience).toBe('learner')
  expect(reserve.licenseRef).toBe('CC-BY-4.0')
  expect(reserve.licenseNote).toBe('Guia escrito pela equipe.')
  expect(/^[0-9a-f]{64}$/.test(String(reserve.sha256))).toBe(true)
  expect(sent.find((row) => row.url.endsWith('/materials/confirm'))?.body).toEqual({
    materialId,
    sha256: reserve.sha256,
  })
  expect(text().includes('Material enviado e confirmado.')).toBe(true)
  expect(text().includes('Confirmado')).toBe(true)
})

test('envio que falha depois da reserva tenta de novo com outro pedido de reserva', async () => {
  const sent: Sent[] = []
  serve(server({ failPuts: 1 }), sent)
  await render(true)
  await click(button('Materiais'))
  const input = document.getElementById('material-file') as HTMLInputElement
  const file = new File(['conteudo do guia'], 'guia.pdf', { type: 'application/pdf' })
  await act(async () => {
    Object.defineProperty(input, 'files', { value: [file], configurable: true })
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await settle()
  await type('material-license', 'CC-BY-4.0')
  await type('material-license-note', 'Guia escrito pela equipe.')
  await click(button('Enviar material'))
  await settle()
  expect(text().includes('O envio do arquivo falhou. Tente de novo.')).toBe(true)
  await click(button('Enviar material'))
  await settle()
  // A reserva já respondeu: repetir o mesmo requestId devolveria a reserva antiga (com o prazo
  // dela), e a confirmação recusaria "reserva venceu" para sempre.
  const reserves = sent
    .filter((row) => row.url.endsWith('/materials/reserve'))
    .map((row) => (row.body as { requestId: string }).requestId)
  expect(reserves.length).toBe(2)
  expect(reserves[0] === reserves[1]).toBe(false)
  expect(text().includes('Material enviado e confirmado.')).toBe(true)
})

test('retirar uma revisão pede impacto e confirmação, e manda a vigente esperada', async () => {
  const sent: Sent[] = []
  serve(
    server({
      libraries: [libraryView({ activityCount: 1, publishedActivityCount: 1 })],
      draft: {
        id: draftId,
        activityId,
        libraryId,
        version: 2,
        content: emptyActivityDraftContent('Regra'),
        state: 'active',
        updatedAt: at,
      },
      revisions: [
        {
          id: revisionId,
          activityId,
          libraryId,
          number: 1,
          title: 'Regra',
          contentSha256: sha('c'),
          previewId,
          reviewId,
          publishedBy: me,
          approvedBy: colleague,
          publishedAt: at,
          current: true,
          withdrawal: null,
        },
      ],
    }),
    sent,
  )
  await render(true)
  await click(button('Matemática no 3º ano'))
  await click(button('Regra'))
  await click(button('Retirar esta revisão'))
  const select = document.getElementById(`withdraw-${revisionId}-reason`) as HTMLSelectElement
  await act(async () => {
    select.value = 'safety'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await type(`withdraw-${revisionId}-impact`, 'curto')
  expect(button('Retirar', true).disabled).toBe(true)
  await type(
    `withdraw-${revisionId}-impact`,
    'A etapa 2 pede um material que não é seguro para a idade.',
  )
  await click(button('Retirar', true))
  expect(text().includes('quem está fazendo esta revisão deixa de conseguir abrir')).toBe(true)
  const confirm = [...document.querySelectorAll('[role="dialog"] button')].find(
    (item) => item.textContent?.trim() === 'Retirar',
  ) as HTMLButtonElement | undefined
  if (!confirm) throw new Error('Confirmação ausente')
  await click(confirm)
  expect(sent.find((row) => row.url.endsWith('/withdraw'))?.body).toMatchObject({
    revisionId,
    expectedCurrentRevisionId: revisionId,
    reason: 'safety',
    impact: 'A etapa 2 pede um material que não é seguro para a idade.',
    replacementRevisionId: null,
  })
})
