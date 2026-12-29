import { expect, mock, test } from 'bun:test'
import type {
  CourseContentPreviewView,
  LessonDetailView,
  NativeCourseDetailView,
  StudyCourseDetailView,
} from '@sistemazero/member-shell/lib/types'
import { renderToStaticMarkup } from 'react-dom/server'
import { naFaixa } from '../support/plataforma'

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
const privateReads: string[] = [],
  noPrivate = async () => {
    privateReads.push('private')
    throw new Error('Prévia não consulta fatos do aluno.')
  }
const course: CourseContentPreviewView = {
  viewMode: 'content_preview',
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'curso',
  title: 'Conteúdo da equipe',
  subtitle: null,
  description: 'Descrição pública',
  coverImageUrl: null,
  audience: 'kids',
  access: { accessType: 'preview', expiresAt: null },
  progress: null,
  myRating: null,
  continueLessonId: null,
  salesPageUrl: null,
  modules: [
    {
      id: 'modulo',
      title: 'Unidade',
      summary: null,
      sortOrder: 0,
      lessons: [
        {
          id: 'aula',
          slug: 'aula',
          title: 'Leitura da equipe',
          sortOrder: 0,
          estimatedMinutes: 10,
        },
      ],
    },
  ],
}
let currentCourse: NativeCourseDetailView = course
const lesson: LessonDetailView = {
  id: 'aula',
  slug: 'aula',
  title: 'Leitura da equipe',
  moduleId: 'modulo',
  courseSlug: 'curso',
  estimatedMinutes: 10,
  completed: false,
  positionSeconds: null,
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: { kind: 'rich_text', markdown: 'Texto público da aula' },
    },
  ],
  attachments: [],
}
mock.module('@/server/members', () => ({
  getMyCourse: async () => ({ status: 200, body: currentCourse }),
  // A posição do curso na trilha (Arquiteto); aqui sem trilha de origem.
  bandTrackReadonly: async () => null,
  getLesson: async () => ({ status: 200, body: lesson }),
  getAvatarReadonly: noPrivate,
  getGamificationReadonly: noPrivate,
  bandTracksReadonly: async () => null,
}))
mock.module('@/server/session', () => ({
  getSession: async () => ({
    id: 'operador-visual',
    firstName: 'Equipe',
    role: 'admin',
  }),
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    auth: { getMyProfileReadonly: noPrivate },
    hub: { myShowcaseDeliveryReadonly: noPrivate },
  },
}))
mock.module('@/server/hub', () => ({ getMyWallsReadonly: noPrivate }))
mock.module('@/lib/env', () => ({
  getEnv: () => ({ FUNNEL_URL: null, LESSON_DRAFTS_ENABLED: true }),
}))
mock.module('@sistemazero/member-shell/server/voice-transcribe', () => ({
  isVoiceInputConfigured: () => false,
}))
const coursePage = (await import('../../src/app/(app)/cursos/[slug]/page')).default,
  lessonPage = (await import('../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/page')).default

test('página do curso renderiza só a prévia, sem progresso, opinião ou conquista falsa', async () => {
  const html = renderToStaticMarkup(
    await coursePage({
      params: Promise.resolve({ slug: 'curso' }),
      searchParams: Promise.resolve({}),
    }),
  )
  expect(html).toContain('Prévia de conteúdo da equipe')
  expect(html).toContain('Leitura da equipe')
  expect(html).not.toContain('role="progressbar"')
  expect(html).not.toContain('Começar agora')
  expect(privateReads).toEqual([])
})
test('página da aula mantém conteúdo sem instalar uma sessão de estudo para a equipe', async () => {
  const html = renderToStaticMarkup(
    await lessonPage({ params: Promise.resolve({ slug: 'curso', lessonId: 'aula' }) }),
  )
  expect(html).toContain('Prévia de conteúdo da equipe')
  expect(html).toContain('Texto público da aula')
  expect(html).not.toContain('Concluir aula')
  expect(html).not.toContain('Progresso do curso')
  expect(privateReads).toEqual([])
})

test('curso de estudo mostra as aulas e o prazo de acesso de verdade', async () => {
  const study: StudyCourseDetailView = {
    ...course,
    viewMode: 'study',
    ratingState: 'classification_pending',
    accessPeriod: { startsAt: '2026-12-02T03:00:00Z', endsAt: '2027-01-02T03:00:00Z' },
    progress: { completedLessons: 0, totalLessons: 1, percent: 0, lastCompletedAt: null },
    level: 'primeiros-passos',
    track: '2d',
    modules: course.modules.map((module) => ({
      ...module,
      chest: null,
      lessons: module.lessons.map((lesson) => ({ ...lesson, completed: false, locked: false })),
    })),
  }
  currentCourse = study
  try {
    const NaFaixa = naFaixa('construtor')
    const html = renderToStaticMarkup(
      <NaFaixa>
        {
          await coursePage({
            params: Promise.resolve({ slug: 'curso' }),
            searchParams: Promise.resolve({}),
          })
        }
      </NaFaixa>,
    )
    expect(html).not.toContain('Prévia de conteúdo da equipe')
    expect(html).toContain('Leitura da equipe')
    expect(html).toContain('Este curso fica aberto até 1 de janeiro de 2027.')
  } finally {
    currentCourse = course
    privateReads.length = 0
  }
})
