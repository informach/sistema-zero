import { expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'

/**
 * A página da aula repassa ao Estúdio da aula a chave "Falas gravadas" dos pais (proteção do menor,
 * 07/12/2026). Roda à parte (`tests/recorded-speech.test.ts`): os mocks do Bun valem para a suíte.
 */
let recordedVoices: boolean | undefined = true
let support = false
/** A faixa efetiva das ferramentas (`tools` do `/gamification/me`); `undefined` = sem o campo. */
let band: string | null | undefined
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found')
  },
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/cursos/curso/aulas/aula',
  useSearchParams: () => new URLSearchParams(),
}))
const course = {
  viewMode: 'study',
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'curso',
  salesPageUrl: null,
  modules: [{ id: 'modulo', lessons: [{ id: 'aula', slug: 'aula', title: 'Aula' }] }],
}
const lesson = { id: 'aula', slug: 'aula', title: 'Aula', blocks: [], attachments: [] }
mock.module('@/server/members', () => ({
  getMyCourse: async () => ({ status: 200, body: course }),
  getLesson: async () => ({ status: 200, body: lesson }),
  getAvatarReadonly: async () => ({ status: 200, body: { photoUrl: null } }),
  getGamificationReadonly: async () => ({
    status: 200,
    body: {
      parentControls:
        recordedVoices === undefined
          ? {}
          : { ...DEFAULT_PARENT_CONTROLS, recordedVoices: recordedVoices },
      ...(band === undefined
        ? {}
        : { tools: { band, capabilities: ['studio'], upcoming: [], catalog: 'earned' } }),
    },
  }),
}))
mock.module('@/server/session', () => ({
  getSession: async () => ({
    id: 'crianca',
    role: 'student',
    kids: { kind: 'student', sessionId: 's', deviceId: 'd', grantId: 'g' },
    ...(support ? { act: { sub: 'equipe', mode: 'write' } } : {}),
  }),
}))
mock.module('@/server/shell-context', () => ({
  shell: { auth: { getMyProfileReadonly: async () => ({ status: 200, body: { profile: null } }) } },
}))
mock.module('@/lib/env', () => ({
  getEnv: () => ({ FUNNEL_URL: null, LESSON_DRAFTS_ENABLED: true }),
}))
mock.module('@sistemazero/member-shell/server/voice-transcribe', () => ({
  isVoiceInputConfigured: () => false,
}))
const lessonPage = (await import('../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/page')).default

async function playerProps(): Promise<{ recordedSpeech?: unknown; cenaViva?: unknown }> {
  const element = (await lessonPage({
    params: Promise.resolve({ slug: 'curso', lessonId: 'aula' }),
  })) as { props: { recordedSpeech?: unknown; cenaViva?: unknown } }
  return element.props
}

async function recordedSpeech(): Promise<unknown> {
  return (await playerProps()).recordedSpeech
}

test('a página da aula liga o gravador só com a chave dos pais, nunca na sessão de suporte', async () => {
  recordedVoices = true
  expect(await recordedSpeech()).toBe(true)
  recordedVoices = false
  expect(await recordedSpeech()).toBe(false)
  recordedVoices = undefined
  expect(await recordedSpeech()).toBe(false)
  recordedVoices = true
  support = true
  expect(await recordedSpeech()).toBe(false)
  support = false
})

test('a página da aula repassa a Cena Viva da faixa efetiva: Faísca e Explorador (C7b-a)', async () => {
  for (const [value, expected] of [
    ['faisca', 'faisca'],
    ['explorador', 'explorador'],
    ['construtor', undefined],
    [null, undefined],
    [undefined, undefined],
  ] as const) {
    band = value
    expect((await playerProps()).cenaViva).toBe(expected)
  }
  band = undefined
})
