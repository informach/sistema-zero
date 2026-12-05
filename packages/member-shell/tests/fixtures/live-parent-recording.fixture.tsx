import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  LIVE_RECORDING_TERMS_VERSION,
  type LiveCatalogView,
  type LiveCohort,
  type LiveEnrollment,
} from '@sistemazero/core/live'

GlobalRegistrator.register({ url: 'https://familia.test/minha-familia/oficinas' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { LiveRecordingConsents } = await import('../../src/components/live/live-recording-consent')
const { LiveParentReservations } = await import(
  '../../src/components/live/live-parent-reservations'
)
const nativeFetch = globalThis.fetch
let root: ReturnType<typeof createRoot> | undefined
let host: HTMLElement | undefined

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = undefined
  globalThis.fetch = nativeFetch
})

const policy = { purpose: 'cohort_replay', retentionDays: 30 } as const
const cohortId = '10000000-0000-4000-8000-000000000001'
const enrollmentId = '20000000-0000-4000-8000-000000000002'
const learnerId = '30000000-0000-4000-8000-000000000003'

function cohort(overrides: Partial<LiveCohort> = {}): LiveCohort {
  return {
    id: cohortId,
    programId: '',
    title: 'Turma de quinta',
    timeZone: 'America/Sao_Paulo',
    capacity: 8,
    accessDays: 60,
    teacherIds: [],
    status: 'open',
    createdAt: '2026-12-01T12:00:00.000Z',
    recordingPolicy: policy,
    ...overrides,
  }
}
function enrollment(overrides: Partial<LiveEnrollment> = {}): LiveEnrollment {
  return {
    id: enrollmentId,
    cohortId,
    accountId: '40000000-0000-4000-8000-000000000004',
    learnerId,
    learnerName: 'Bia',
    status: 'active',
    source: 'purchase',
    createdAt: '2026-12-01T12:00:00.000Z',
    ...overrides,
  }
}
function catalog(cohorts: LiveCohort[], enrollments: LiveEnrollment[]): LiveCatalogView {
  return { programs: [], cohorts, sessions: [], enrollments }
}
async function render(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(node))
  return host
}
function button(scope: HTMLElement, label: string): HTMLButtonElement | null {
  return (
    [...scope.querySelectorAll('button')].find((item) => item.textContent?.includes(label)) ?? null
  )
}

test('a família autoriza o assento: POST no Família com a versão atual do texto', async () => {
  const calls: { url: string; body: unknown }[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body ?? 'null')) })
    return Response.json({ ok: true })
  }) as typeof fetch
  let decided = 0
  const view = await render(
    <LiveRecordingConsents
      catalog={catalog([cohort()], [enrollment()])}
      onDecided={() => decided++}
    />,
  )
  expect(view.textContent?.includes('Turma de quinta · Bia')).toBe(true)
  expect(view.textContent?.includes('por 30 dias depois de cada encontro')).toBe(true)
  expect(view.querySelector('[data-live-recording-consent="pending"]') !== null).toBe(true)
  const authorize = button(view, 'Autorizar a gravação')
  expect(authorize !== null).toBe(true)
  await act(async () => authorize!.click())
  expect(calls).toEqual([
    {
      url: `/api/familia/live/enrollments/${enrollmentId}/recording-consent`,
      body: { granted: true, termsVersion: LIVE_RECORDING_TERMS_VERSION },
    },
  ])
  expect(decided).toBe(1)
})

test('autorização válida oferece retirar; a de outro prazo volta a pedir', async () => {
  const consent = {
    granted: true,
    termsVersion: LIVE_RECORDING_TERMS_VERSION,
    policy,
    decidedAt: '2026-12-02T12:00:00.000Z',
    decidedBy: '40000000-0000-4000-8000-000000000004',
  }
  const calls: unknown[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    calls.push(JSON.parse(String(init?.body ?? 'null')))
    return Response.json({ ok: true })
  }) as typeof fetch
  const granted = await render(
    <LiveRecordingConsents
      catalog={catalog([cohort()], [enrollment({ recordingConsent: consent })])}
      onDecided={() => {}}
    />,
  )
  expect(granted.querySelector('[data-live-recording-consent="granted"]') !== null).toBe(true)
  await act(async () => button(granted, 'Retirar a autorização')!.click())
  expect(calls).toEqual([{ granted: false, termsVersion: LIVE_RECORDING_TERMS_VERSION }])
  await act(async () => root?.unmount())
  host?.remove()

  const changed = await render(
    <LiveRecordingConsents
      catalog={catalog(
        [cohort({ recordingPolicy: { ...policy, retentionDays: 60 } })],
        [enrollment({ recordingConsent: consent })],
      )}
      onDecided={() => {}}
    />,
  )
  expect(changed.querySelector('[data-live-recording-consent="pending"]') !== null).toBe(true)
})

test('sem política, presencial ou assento retirado: o cartão não aparece', async () => {
  for (const view of [
    catalog([cohort({ recordingPolicy: null })], [enrollment()]),
    catalog([cohort({ deliveryMode: 'onsite' })], [enrollment()]),
    catalog([cohort()], [enrollment({ status: 'revoked' })]),
  ]) {
    const node = await render(<LiveRecordingConsents catalog={view} onDecided={() => {}} />)
    expect(node.querySelector('[data-live-recording-consents]') === null).toBe(true)
    await act(async () => root?.unmount())
    host?.remove()
  }
})

test('a escolha da criança lê o diretório do Família e grava no BFF do Família', async () => {
  document.head.innerHTML = '<meta name="sz-session" content="sessao-do-documento">'
  const calls: { url: string; session: string | null; body: unknown }[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    calls.push({
      url,
      session: new Headers(init?.headers).get('x-sz-session'),
      body: init?.body ? JSON.parse(String(init.body)) : null,
    })
    if (url.startsWith('/api/familia/learners'))
      return Response.json({
        profiles: [
          {
            kind: 'legacy_profile',
            profile: {
              id: learnerId,
              admissionState: 'ready',
              name: 'Bia',
              publicNickname: null,
              identityConfirmed: true,
              avatarUrl: null,
              whatsapp: null,
              birthDate: null,
              publicProfileEnabled: false,
              voiceInputEnabled: false,
              sortOrder: 0,
            },
          },
        ],
        nextCursor: null,
      })
    return Response.json({ ok: true })
  }) as typeof fetch
  let assigned = 0
  const view = await render(
    <LiveParentReservations
      catalog={catalog([cohort()], [enrollment({ learnerId: null })])}
      onAssigned={() => assigned++}
    />,
  )
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  expect(calls[0]?.url).toBe('/api/familia/learners?limit=100')
  expect(calls[0]?.session).toBe('sessao-do-documento')
  const select = view.querySelector('select')!
  await act(async () => {
    select.value = learnerId
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await act(async () => {
    view.querySelector('form')!.requestSubmit()
  })
  const confirm = button(document.body, 'Confirmar')
  expect(confirm !== null).toBe(true)
  await act(async () => confirm!.click())
  expect(calls.at(-1)).toEqual({
    url: `/api/familia/live/enrollments/${enrollmentId}/assign`,
    session: 'sessao-do-documento',
    body: { learnerId },
  })
  expect(assigned).toBe(1)
  expect(view.querySelector('a')?.getAttribute('href')).toBe('/minha-familia/nova-crianca')
})
