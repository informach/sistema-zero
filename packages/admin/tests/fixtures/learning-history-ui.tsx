import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ClassifyLessonHistory,
  ClassifyLessonHistoryBatchSchema,
  type LessonHistoryPreview,
  type LessonHistorySubjectPreview,
} from '@sistemazero/core/learning-identity'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react'),
  { createRoot } = await import('react-dom/client')
const { LearningHistoryClient } = await import(
  '../../src/app/admin/historico-aprendizagem/learning-history-client'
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

const planId = '11111111-1111-4111-8111-111111111111',
  creator = '22222222-2222-4222-8222-222222222222',
  child = '33333333-3333-4333-8333-333333333333',
  adult = '44444444-4444-4444-8444-444444444444',
  review = '55555555-5555-4555-8555-555555555555',
  lesson = '66666666-6666-4666-8666-666666666666'
const sha = (c: string) => c.repeat(64)

function subject(
  subjectId: string,
  kind: 'adult_account' | 'learner_profile' | null,
): LessonHistorySubjectPreview {
  return {
    subjectId,
    itemSourceHash: sha('b'),
    identityHash: sha('c'),
    identity: { id: subjectId, account: null, profile: null, creation: null },
    identityCase: kind === 'learner_profile' ? 'learner_only' : kind ? 'adult_only' : 'same_uuid',
    creatorAccountSnapshotId: kind === 'learner_profile' ? creator : kind ? subjectId : null,
    canonicalLearnerExists: false,
    currentDecisionId: null,
    proposal: kind
      ? { state: 'classified', assignments: [{ subjectKind: kind, lessonIds: [lesson] }] }
      : { state: 'needs_review' },
    lessons: [],
    fills: { lessonEvidence: kind === 'learner_profile' ? 2 : 0, studioSubmissions: 0 },
  }
}
const preview: LessonHistoryPreview = {
  planId,
  planHash: sha('a'),
  subjects: [
    subject(adult, 'adult_account'),
    subject(child, 'learner_profile'),
    subject(review, null),
  ],
  totals: {
    subjects: 3,
    lessons: 3,
    proposedAdult: 1,
    proposedLearner: 1,
    needsReview: 1,
    blockedLessons: 0,
    fills: { lessonEvidence: 2, studioSubmissions: 0 },
    familiesGated: 1,
  },
}
const plan = {
  id: planId,
  sourceVersion: 'learning-lessons-v1',
  after: null,
  upperBound: review,
  sourceHash: sha('a'),
  capturedBy: creator,
  createdAt: '2026-12-02T12:00:00.000Z',
  items: [],
}

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

async function settle() {
  for (let i = 0; i < 5; i++) await act(async () => new Promise((r) => setTimeout(r, 0)))
}
function button(text: string) {
  const value = [...document.querySelectorAll('button')].find((item) =>
    item.textContent?.trim().startsWith(text),
  )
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

test('captura, confere, pede o passo das crianças e manda o gate só para a criança', async () => {
  const sent: { url: string; method: string; body: unknown }[] = []
  let decided = false
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input),
      method = init?.method ?? 'GET',
      body = init?.body ? JSON.parse(String(init.body)) : undefined
    sent.push({ url, method, body })
    if (url.endsWith('/cobertura'))
      return reply({
        checkedAt: '2026-12-02T12:00:00.000Z',
        unboundSubjects: decided ? 1 : 3,
        unboundLessons: 3,
        bySource: {},
        heads: { classified: decided ? 2 : 0, needsReview: 0 },
      })
    if (url.endsWith('/plans') && method === 'POST') return reply({ plan, state: 'recorded' })
    if (url.endsWith('/preview')) return reply(preview)
    if (url.endsWith(`/plans/${planId}`)) return reply(plan)
    if (url.endsWith('/decisions')) {
      decided = true
      const items = (body as { items: ClassifyLessonHistory[] }).items
      return reply({
        results: items.map((row) => ({
          id: row.id,
          subjectId: row.subjectId,
          state: 'recorded',
          decision: {},
        })),
      })
    }
    return reply({ error: { code: 'NOT_FOUND', message: 'x' } }, 404)
  }) as typeof fetch

  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<LearningHistoryClient />))
  await settle()
  expect(document.querySelector('[data-testid="coverage-subjects"]')?.textContent).toBe('3')

  await type('lh-capture-reason', 'Primeira coorte de staging')
  await click(button('Capturar e conferir'))
  const capture = sent.find((row) => row.method === 'POST' && row.url.endsWith('/plans'))
  expect(capture?.body).toMatchObject({
    after: null,
    limit: 50,
    reason: 'Primeira coorte de staging',
  })
  expect(document.body.textContent?.includes('Proposta da captura 11111111')).toBe(true)
  expect((document.getElementById('lh-after') as HTMLInputElement).value).toBe(review)

  const boxes = [...document.querySelectorAll<HTMLInputElement>('input[aria-label^="Incluir"]')]
  expect(boxes.map((box) => box.checked)).toEqual([true, true, false])

  await type('lh-reason', 'Conferido com o curso e a família de cada pessoa.')
  await click(button('Continuar para o passo das crianças'))
  expect(sent.some((row) => row.url.endsWith('/decisions'))).toBe(false)
  const gate = document.querySelector('[data-testid="lh-gate"]')
  expect(gate?.textContent?.includes('1 criança passa a ter registro próprio')).toBe(true)
  expect(gate?.textContent?.includes('até 1 família fica bloqueada')).toBe(true)

  const confirm = gate?.querySelector('input[type="checkbox"]') as HTMLInputElement
  await click(confirm)
  await click(button('Registrar 2 decisões'))
  const decisions = sent.filter((row) => row.url.endsWith('/decisions'))
  expect(decisions.length).toBe(1)
  const items = (decisions[0]?.body as { items: ClassifyLessonHistory[] }).items
  expect(items.map((row) => [row.subjectId, row.confirmLearnerHistory])).toEqual([
    [adult, false],
    [child, true],
  ])
  expect(
    document.querySelector('[data-testid="lh-results"]')?.textContent?.includes('Registrada'),
  ).toBe(true)
  expect(document.querySelector('[data-testid="coverage-subjects"]')?.textContent).toBe('1')
})

test('erro do servidor aparece com a frase da tela e não registra nada', async () => {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/cobertura'))
      return reply({ error: { code: 'STAFF_AUTHORITY_UNAVAILABLE', message: 'x' } }, 503)
    if (url.includes('/plans/'))
      return reply({ error: { code: 'HISTORY_CLASSIFICATION_CONFLICT', message: 'x' } }, 409)
    return reply({}, 404)
  }) as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<LearningHistoryClient />))
  await settle()
  expect(document.body.textContent?.includes('Tentar de novo')).toBe(true)
  await type('lh-plan', planId)
  await click(button('Abrir'))
  expect(
    document.querySelector('[role="alert"]')?.textContent?.includes('mudaram desde a conferência'),
  ).toBe(true)
})

test('lote recusado pelo servidor mantém o aviso e o motivo digitado', async () => {
  // Review 3075ad251: reopening the plan after a failed batch cleared the error and the reason.
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input),
      method = init?.method ?? 'GET'
    if (url.endsWith('/cobertura'))
      return reply({
        checkedAt: '2026-12-02T12:00:00.000Z',
        unboundSubjects: 3,
        unboundLessons: 3,
        bySource: {},
        heads: { classified: 0, needsReview: 0 },
      })
    if (url.endsWith('/preview')) return reply(preview)
    if (url.endsWith(`/plans/${planId}`)) return reply(plan)
    if (url.endsWith('/decisions') && method === 'POST')
      return reply({ error: { code: 'STAFF_AUTHORITY_UNAVAILABLE', message: 'x' } }, 503)
    return reply({}, 404)
  }) as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<LearningHistoryClient />))
  await settle()
  await type('lh-plan', planId)
  await click(button('Abrir'))
  const adultOnly = [...document.querySelectorAll<HTMLInputElement>('input[aria-label^="Incluir"]')]
  await click(adultOnly[1] as HTMLInputElement)
  const motivo = 'Conferido com o curso e a família de cada pessoa.'
  await type('lh-reason', motivo)
  await click(button('Registrar 1 decisão'))
  const alert = document.querySelector('[role="alert"]')?.textContent ?? ''
  expect(alert.includes('Não consegui confirmar a sua autorização agora')).toBe(true)
  expect((document.getElementById('lh-reason') as HTMLTextAreaElement).value).toBe(motivo)
})

test('resposta perdida no segundo lote não afirma que decisões não confirmadas deixaram de ser enviadas', async () => {
  const subjects = Array.from({ length: 51 }, (_, index) =>
    subject(
      `${(index + 8).toString(16).padStart(8, '0')}-1111-4111-8111-111111111111`,
      'adult_account',
    ),
  )
  const committed = new Set<string>()
  let batches = 0
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/cobertura'))
        return reply({
          checkedAt: '2026-12-02T12:00:00.000Z',
          unboundSubjects: 51 - committed.size,
          unboundLessons: 51 - committed.size,
          bySource: {},
          heads: { classified: committed.size, needsReview: 0 },
        })
      if (url.endsWith('/preview'))
        return reply({
          ...preview,
          subjects: subjects.map((row) => ({
            ...row,
            currentDecisionId: committed.has(row.subjectId) ? planId : null,
          })),
          totals: { ...preview.totals, subjects: 51, proposedAdult: 51, proposedLearner: 0 },
        })
      if (url.endsWith(`/plans/${planId}`)) return reply(plan)
      if (url.endsWith('/decisions') && init?.method === 'POST') {
        const { items } = ClassifyLessonHistoryBatchSchema.parse(JSON.parse(String(init.body)))
        batches++
        for (const item of items) committed.add(item.subjectId)
        if (batches === 2) throw new TypeError('Resposta perdida depois de gravar')
        return reply({
          results: items.map((item) => ({
            id: item.id,
            subjectId: item.subjectId,
            state: 'recorded',
            decision: {},
          })),
        })
      }
      return reply({}, 404)
    },
    { preconnect: originalFetch.preconnect },
  )
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<LearningHistoryClient />))
  await settle()
  await type('lh-plan', planId)
  await click(button('Abrir'))
  await type('lh-reason', 'Conferência administrativa dos fatos originais de aula.')
  await click(button('Registrar 51 decisões'))
  expect(batches).toBe(2)
  expect(committed.size).toBe(51)
  const alert = document.querySelector('[role="alert"]')?.textContent ?? ''
  expect(alert.includes('não foram enviadas')).toBe(false)
  expect(alert.includes('Confira a captura')).toBe(true)
  expect(
    [...document.querySelectorAll<HTMLInputElement>('input[aria-label^="Incluir"]')].some(
      (item) => item.checked,
    ),
  ).toBe(false)
})
