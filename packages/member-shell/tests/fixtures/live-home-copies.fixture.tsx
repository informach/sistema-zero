import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  LIVE_HOME_COPY_TERMS_VERSION,
  type LiveCatalogView,
  type LiveCohort,
  type LiveEnrollment,
} from '@sistemazero/core/live'

GlobalRegistrator.register({ url: 'https://familia.test/minha-familia/oficinas' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { LiveHomeCopies } = await import('../../src/components/live/live-home-copies')
const nativeFetch = globalThis.fetch
/** O `fetch` de mentira com a forma do nativo (o tipo do Bun também leva o `preconnect`). */
function fakeFetch(send: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  return Object.assign(send, { preconnect: nativeFetch.preconnect })
}
let root: ReturnType<typeof createRoot> | undefined
let host: HTMLElement | undefined

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = undefined
  globalThis.fetch = nativeFetch
})

const cohortId = '10000000-0000-4000-8000-000000000001'
const enrollmentId = '20000000-0000-4000-8000-000000000002'

const cohort: LiveCohort = {
  id: cohortId,
  programId: '',
  title: 'Turma de quinta',
  timeZone: 'America/Sao_Paulo',
  capacity: 8,
  accessDays: 60,
  teacherIds: [],
  status: 'open',
  createdAt: '2026-12-01T12:00:00.000Z',
  course: { id: 'c', slug: 'c', title: 'Jogos', audience: 'kids' },
}
const enrollment: LiveEnrollment = {
  id: enrollmentId,
  cohortId,
  accountId: '40000000-0000-4000-8000-000000000004',
  learnerId: '30000000-0000-4000-8000-000000000003',
  learnerName: 'Bia',
  status: 'active',
  source: 'purchase',
  createdAt: '2026-12-01T12:00:00.000Z',
}
const catalog: LiveCatalogView = {
  programs: [],
  cohorts: [cohort],
  sessions: [],
  enrollments: [enrollment],
}
function button(scope: HTMLElement, label: string): HTMLButtonElement | null {
  return (
    [...scope.querySelectorAll('button')].find((item) => item.textContent?.includes(label)) ?? null
  )
}

test('a família abre os projetos da criança, escolhe um e aceita: o pedido leva a versão do texto', async () => {
  const calls: { url: string; method: string; body: unknown }[] = []
  globalThis.fetch = fakeFetch(async (input, init) => {
    const method = init?.method ?? 'GET'
    calls.push({ url: String(input), method, body: JSON.parse(String(init?.body ?? 'null')) })
    if (method === 'GET')
      return Response.json({
        termsVersion: LIVE_HOME_COPY_TERMS_VERSION,
        creations: [
          {
            itemId: 'jogo_1',
            name: 'Corrida do gato',
            kind: 'classic',
            revision: 4,
            updatedAt: '2026-12-05T12:00:00.000Z',
          },
        ],
        current: null,
        started: false,
      })
    return Response.json({ name: 'Corrida do gato', acceptedAt: '2026-12-06T12:00:00.000Z' })
  })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<LiveHomeCopies catalog={catalog} />))
  expect(host.textContent?.includes('Turma de quinta · Bia')).toBe(true)
  await act(async () => button(host!, 'Trazer um projeto de casa')!.click())
  expect(host.textContent?.includes('Corrida do gato')).toBe(true)
  const confirm = button(host, 'Confirmar e levar para a oficina')!
  expect(confirm.disabled).toBe(true)
  const radio = host.querySelector<HTMLInputElement>('input[value="jogo_1"]')!
  await act(async () => radio.click())
  await act(async () => button(host!, 'Confirmar e levar para a oficina')!.click())
  expect(calls).toEqual([
    {
      url: `/api/familia/live/enrollments/${enrollmentId}/home-copy`,
      method: 'GET',
      body: null,
    },
    {
      url: `/api/familia/live/enrollments/${enrollmentId}/home-copy`,
      method: 'POST',
      body: { itemId: 'jogo_1', termsVersion: LIVE_HOME_COPY_TERMS_VERSION, accepted: true },
    },
  ])
  expect(host.textContent?.includes('Projeto de casa escolhido: Corrida do gato')).toBe(true)
})

test('projeto já começado na oficina não oferece troca', async () => {
  globalThis.fetch = fakeFetch(async () =>
    Response.json({
      termsVersion: LIVE_HOME_COPY_TERMS_VERSION,
      creations: [],
      current: { name: 'Corrida do gato', acceptedAt: '2026-12-06T12:00:00.000Z' },
      started: true,
    }),
  )
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<LiveHomeCopies catalog={catalog} />))
  await act(async () => button(host!, 'Trazer um projeto de casa')!.click())
  expect(host.textContent?.includes('A criança já começou o projeto na oficina.')).toBe(true)
  expect(button(host, 'Confirmar e levar para a oficina') === null).toBe(true)
})
