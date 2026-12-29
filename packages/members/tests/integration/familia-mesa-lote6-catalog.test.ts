import { describe, expect, test } from 'bun:test'
import { buildApp, seedSampleCourse } from '../helpers'

/**
 * Mesa da família, lote 6 (16/12/2026): o cartão do curso do adulto diz "Curso · N aulas". O
 * catálogo adulto leva `lessonsCount` (aulas publicadas); o da criança continua sem o campo.
 */
const USER = '77777777-7777-4777-8777-777777777777'
const ACCOUNT = '88888888-8888-4888-8888-888888888888'

async function catalog(env: ReturnType<typeof buildApp>, query: string, headers: object) {
  const response = await env.app.handle(
    new Request(`http://localhost/members/catalog?${query}`, {
      headers: headers as Record<string, string>,
    }),
  )
  expect(response.status).toBe(200)
  return ((await response.json()) as { courses: Record<string, unknown>[] }).courses
}

describe('catálogo: quantas aulas o curso tem', () => {
  test('o adulto lê as aulas publicadas do curso', async () => {
    const env = buildApp()
    const seeded = seedSampleCourse(env.courses, 'curso-adulto', 'published', 'adult')
    const hidden = env.courses.lessons.find((lesson) => lesson.id === seeded.lessonIds[1])
    if (!hidden) throw new Error('aula não semeada')
    hidden.isPublished = false
    const courses = await catalog(env, 'audience=adult', { 'x-auth-user-id': ACCOUNT })
    expect(courses.find((course) => course.courseSlug === 'curso-adulto')?.lessonsCount).toBe(1)
  })

  test('a vitrine da criança não recebe o campo', async () => {
    const env = buildApp()
    env.kidsJourneySnapshots.owners.set(USER, ACCOUNT)
    seedSampleCourse(env.courses, 'curso-kids', 'published', 'kids')
    const courses = await catalog(env, 'audience=kids', {
      'x-auth-user-id': USER,
      'x-auth-account-id': ACCOUNT,
    })
    const course = courses.find((item) => item.courseSlug === 'curso-kids')
    expect(course).toBeDefined()
    expect(course !== undefined && 'lessonsCount' in course).toBe(false)
  })
})
