import { expect, test } from 'bun:test'
import type { LessonDetailView, SessionUser } from '../src/lib/types'
import { createLessonProRuntimeBuild } from '../src/routes/lesson-pro-runtime'

const session: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'QA',
  lastName: '',
  role: 'customer',
  status: 'active',
}
const lesson: LessonDetailView = {
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'qa',
  title: 'QA',
  moduleId: 'module',
  courseSlug: 'qa-course',
  estimatedMinutes: null,
  completed: false,
  positionSeconds: null,
  blocks: [
    { id: '33333333-3333-4333-8333-333333333333', kind: 'studio', sortOrder: 0, content: {} },
  ],
  attachments: [],
}
const blockId = lesson.blocks[0]?.id
if (!blockId) throw new Error('Bloco da fixture ausente.')
const request = () =>
  new Request('https://familia.example.test/api/studio/pro-runtime/lesson', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      courseSlug: lesson.courseSlug,
      lessonId: lesson.id,
      blockId,
      project: { kind: 'pro', tree: {} },
    }),
  })

for (const classification of ['adult', 'parents', 'child'] as const) {
  test(`Pro no Família qualifica curso ${classification} sem inferir licença do app e preserva guarda do baseline`, async () => {
    let contextReads = 0
    const route = createLessonProRuntimeBuild({
      audience: 'adult',
      getSession: async () => session,
      // Explicit commercial/identity port: an adult never reads kids/child.
      getLesson: async (_slug, _id, options) =>
        classification === 'child' || (classification === 'parents' && !options?.parents)
          ? { status: 404, body: null as never }
          : { status: 200, body: lesson },
      openLessonStudio: async () => {
        contextReads++
        return { status: 403, body: null }
      },
    })
    const response = await route(request())
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({
      error: {
        message:
          classification === 'child'
            ? 'Esta aula não está liberada.'
            : 'Não foi possível conferir o ambiente desta aula.',
      },
    })
    expect(contextReads).toBe(classification === 'child' ? 0 : 1)
  })
}

test('perfil infantil com UUID igual à conta não usa o runtime adulto nem lê a aula', async () => {
  let reads = 0
  const route = createLessonProRuntimeBuild({
    audience: 'adult',
    getSession: async () => ({ ...session, activeProfile: { accountId: session.id } }),
    getLesson: async () => {
      reads++
      return { status: 200, body: lesson }
    },
    openLessonStudio: async () => {
      throw new Error('Não deve abrir contexto.')
    },
  })
  expect((await route(request())).status).toBe(403)
  expect(reads).toBe(0)
})
