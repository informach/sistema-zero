import { afterEach, expect, test } from 'bun:test'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { createLearningEntry } from '@sistemazero/member-shell/components/learning-entry'

const oldFetch = globalThis.fetch
const id = '11111111-1111-4111-8111-111111111111'
const revisionId = '22222222-2222-4222-8222-222222222222'
const libraryId = '33333333-3333-4333-8333-333333333333'
const lesson = { id, courseSlug: 'matematica', blocks: [] }
const sheet = { activityId: id, revisionId, libraryId, variantId: null }
const route = `/cursos/matematica/aulas/${id}`
const activity = `/bibliotecas/atividade/${id}?revisao=${revisionId}&biblioteca=${libraryId}`
const calls: { url: string; signal?: AbortSignal | null }[] = []
const entries: ReturnType<typeof createLearningEntry>[] = []
function setup(status = 200) {
  const entry = createLearningEntry('perfil')
  entries.push(entry)
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), signal: init?.signal })
      return Response.json(
        status === 200 ? lesson : { error: { code: 'DENIED', message: 'Sem acesso' } },
        { status },
      )
    },
    { preconnect: oldFetch.preconnect },
  )
  return entry
}
afterEach(() => {
  for (const entry of entries.splice(0)) entry.cancel()
  calls.length = 0
  globalThis.fetch = oldFetch
})

test('navegar já lê a aula uma vez, sem esperar o player e sem aproveitar o retrato numa reabertura', async () => {
  const entry = setup()
  entry.navigate('/cursos/matematica')
  entry.navigate('/bibliotecas/atividade/invalida')
  expect(calls).toHaveLength(0)
  entry.navigate(route)
  expect(calls).toHaveLength(1)
  const { signal } = new AbortController()
  const result = await entry.lesson(lesson, 'perfil', signal)
  expect(result?.id).toBe(id)
  expect(entry.lesson(lesson, 'perfil', signal)).toBeUndefined()
  expect(calls).toHaveLength(1)
})
test('troca de perfil, aula ou aba descarta a resposta em trânsito', () => {
  const entry = setup()
  const { signal } = new AbortController()
  entry.navigate(route)
  expect(entry.lesson(lesson, 'outro', signal)).toBeUndefined()
  expect(calls[0]?.signal?.aborted).toBe(true)
  entry.navigate(route)
  expect(entry.lesson({ ...lesson, courseSlug: 'outro' }, 'perfil', signal)).toBeUndefined()
  entry.navigate(route)
  entry.cancel()
  expect(entry.lesson(lesson, 'perfil', signal)).toBeUndefined()
})
test('a negativa da leitura antecipada chega ao destino sem repetição', async () => {
  const entry = setup(403)
  entry.navigate(route)
  const reading = entry.lesson(lesson, 'perfil', new AbortController().signal)
  expect(reading).toBeDefined()
  expect(await reading?.catch((error) => error.status)).toBe(403)
  expect(calls).toHaveLength(1)
})
test('a ficha e o histórico começam juntos e não servem para outra variante', async () => {
  const entry = setup()
  entry.navigate(route)
  entry.navigate(activity)
  expect(calls[0]?.signal?.aborted).toBe(true)
  expect(calls[1]?.url).toContain('/fichas/')
  expect(calls[2]?.url).toContain('/tentativas?')
  const control = new AbortController()
  expect(entry.sheet({ ...sheet, variantId: libraryId }, 'perfil', control.signal)).toBeUndefined()
  expect(calls[1]?.signal?.aborted).toBe(true)
  entry.navigate(activity)
  expect(await entry.sheet(sheet, 'perfil', control.signal)).toHaveLength(2)
  expect(entry.sheet(sheet, 'perfil', control.signal)).toBeUndefined()
  control.abort()
  expect(calls[4]?.signal?.aborted).toBe(true)
})
test('a tentativa recém-criada só é entregue uma vez ao mesmo perfil', async () => {
  const entry = setup()
  const { signal } = new AbortController()
  const view = { attempt: { id } } as ActivityPlayerView
  entry.startAttempt(id, async () => view)
  expect(entry.attempt(id, 'outro', signal)).toBeUndefined()
  entry.startAttempt(id, async () => view)
  expect(await entry.attempt(id, 'perfil', signal)).toBe(view)
  expect(entry.attempt(id, 'perfil', signal)).toBeUndefined()
  expect(calls).toHaveLength(0)
})

test('o mapa só aproveita uma leitura da biblioteca escolhida, para o mesmo perfil', async () => {
  const entry = setup()
  const { signal } = new AbortController()
  const request = (signal: AbortSignal) => fetch('/acervo', { signal })
  entry.startLibrary('invalida', request)
  expect(calls).toHaveLength(0)
  entry.startLibrary(libraryId, request)
  expect(calls).toHaveLength(1)
  expect((await entry.library(libraryId, 'perfil', signal))?.ok).toBe(true)
  expect(entry.library(libraryId, 'perfil', signal)).toBeUndefined()
  entry.startLibrary(libraryId, request)
  expect(entry.library(libraryId, 'outro', signal)).toBeUndefined()
  expect(calls[1]?.signal?.aborted).toBe(true)
  entry.startLibrary(libraryId, request)
  expect(entry.library(id, 'perfil', signal)).toBeUndefined()
  expect(calls[2]?.signal?.aborted).toBe(true)
})

test('a troca de destino cancela o acervo e uma recusa não vira nova leitura', async () => {
  const entry = setup(403)
  const request = (signal: AbortSignal) => fetch('/acervo', { signal })
  entry.startLibrary(libraryId, request)
  entry.navigate('/trilhas')
  expect(calls[0]?.signal?.aborted).toBe(true)
  entry.startLibrary(libraryId, request)
  const controller = new AbortController()
  expect((await entry.library(libraryId, 'perfil', controller.signal))?.status).toBe(403)
  expect(calls).toHaveLength(2)
  controller.abort()
  expect(calls[1]?.signal?.aborted).toBe(true)
})
