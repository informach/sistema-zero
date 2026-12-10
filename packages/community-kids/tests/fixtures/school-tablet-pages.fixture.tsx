import { expect, mock, test } from 'bun:test'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import type { LessonDetailView } from '@sistemazero/member-shell/lib/types'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * Revisão do C2 (roda num processo próprio, pelo `school-tablet-pages.test.ts`: os módulos do
 * servidor são trocados aqui). A leitura do player do tablet (`readSchoolPlayer`, a de verdade)
 * sobre uma borda falsa, e as duas páginas que a usam:
 * - a aula trancada pela sequência (423) diz que abre depois das anteriores, nunca "tente de novo";
 * - a atividade diz se a aula conclui no tablet só pelo campo do Members (`tabletCompletion`),
 *   nunca pela vista.
 */
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found')
  },
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/escola/atividades/x',
  useSearchParams: () => new URLSearchParams(),
}))

const SESSAO = '33333333-3333-4333-8333-333333333333'
const ATIVIDADE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'
const AULA = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
const CURSO = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1'
const activity: SchoolStudentActivityView = {
  id: ATIVIDADE,
  className: '5º ano B',
  content: {
    kind: 'jornada_aula',
    id: AULA,
    revisionId: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
    title: 'A luz do farol',
    parentId: CURSO,
    parentTitle: 'A Chave do Farol',
    number: 5,
  },
  instruction: null,
  dueAt: null,
  dueOn: null,
  mayContinueAtHome: false,
  teacherName: 'Paula',
  unreadMessages: 0,
}
const lesson = (extra: Partial<LessonDetailView>): LessonDetailView => ({
  id: AULA,
  slug: AULA,
  title: 'A luz do farol',
  courseSlug: 'a-chave-do-farol',
  moduleId: 'unidade',
  estimatedMinutes: null,
  completed: false,
  positionSeconds: null,
  // A vista do aluno: nada nela diz que a aula pede o que o tablet não alcança.
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: { kind: 'rich_text', markdown: 'Olá' },
    },
  ],
  sections: [
    {
      id: 's1',
      title: 'Assistir',
      blockIds: ['texto'],
      workspaceBlockId: null,
      externalTool: null,
    },
  ],
  attachments: [],
  ...extra,
})

let lessonReply: { status: number; body: unknown } = { status: 200, body: lesson({}) }
const asked: string[] = []
mock.module('@/server/shell-context', () => ({
  shell: {
    schoolTablet: {
      readSession: async () => ({ sessionId: SESSAO, expiresAt: '2027-03-09T15:10:00Z' }),
      recognize: async () => null,
      readNickname: async () => 'Raio Azul',
      gatewayFetch: async (path: string) => {
        asked.push(path)
        if (path === '/institutions/school-student/activities')
          return { status: 200, body: { activities: [activity] } }
        if (path === `/members/courses/${CURSO}`)
          return { status: 200, body: { viewMode: 'study', slug: 'a-chave-do-farol' } }
        return lessonReply
      },
    },
  },
}))

const { readSchoolPlayer } = await import('../../src/server/school-tablet')
const lessonPage = (await import('../../src/app/escola/(tablet)/aula/[lessonId]/page')).default
const activityPage = (await import('../../src/app/escola/(tablet)/atividades/[id]/page')).default
const { SchoolSessionProvider } = await import('../../src/components/escola/school-session')

const wrap = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <SchoolSessionProvider
      session={{ sessionId: SESSAO, nickname: 'Raio Azul', idleExpiresAt: '2027-03-09T15:10:00Z' }}
    >
      {node}
    </SchoolSessionProvider>,
  )
const openLesson = async () =>
  wrap(
    await lessonPage({
      params: Promise.resolve({ lessonId: AULA }),
      searchParams: Promise.resolve({ atividade: ATIVIDADE }),
    }),
  )
const openActivity = async () =>
  wrap(await activityPage({ params: Promise.resolve({ id: ATIVIDADE }) }))
const LOCKED = 'Esta aula abre depois das anteriores. Fale com a professora.'
const TEACHER_ONLY = 'Essa aula você termina com a professora: algumas partes só abrem com ela.'

test('a aula trancada pela sequência (423): o estado próprio e o texto dele, nunca "tente de novo"', async () => {
  lessonReply = {
    status: 423,
    body: { error: { code: 'LESSON_LOCKED', message: 'Conclua a aula anterior' } },
  }
  expect(await readSchoolPlayer(CURSO, AULA)).toEqual({ state: 'locked' })
  const page = await openLesson()
  expect(page.includes(LOCKED)).toBe(true)
  expect(page.includes('Tente de novo')).toBe(false)
  const card = await openActivity()
  expect(card.includes(LOCKED)).toBe(true)
  expect(card.includes('A aula não carregou agora.')).toBe(false)
  // Outra falha da borda continua sendo "tente de novo".
  lessonReply = { status: 503, body: null }
  expect(await readSchoolPlayer(CURSO, AULA)).toEqual({ state: 'unavailable' })
  expect((await openLesson()).includes('Tente de novo daqui a pouco')).toBe(true)
})

test('concluir no tablet vem só do campo do Members, nunca da vista', async () => {
  lessonReply = { status: 200, body: lesson({ tabletCompletion: false }) }
  expect((await openActivity()).includes(TEACHER_ONLY)).toBe(true)
  lessonReply = { status: 200, body: lesson({ tabletCompletion: true }) }
  expect((await openActivity()).includes(TEACHER_ONLY)).toBe(false)
  // Sem o campo (um Members anterior), o tablet não promete concluir.
  lessonReply = { status: 200, body: lesson({}) }
  expect((await openActivity()).includes(TEACHER_ONLY)).toBe(true)
  expect(asked.includes(`/members/courses/a-chave-do-farol/lessons/${AULA}`)).toBe(true)
})
