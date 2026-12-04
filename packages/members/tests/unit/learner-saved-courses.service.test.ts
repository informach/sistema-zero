import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { SAVED_COURSES_LIMIT } from '@sistemazero/core/learning-identity'
import { LearnerSavedCoursesService } from '../../src/application/learning/learner-saved-courses.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { CourseNotFoundError } from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { isSavedCourseVisible } from '../../src/domain/learning/saved-course'
import { InMemoryCourseRepository } from '../fakes/in-memory'
import { InMemoryLearningSavedCourseRepository } from '../fakes/learning-saved-courses-in-memory'
import { seedSampleCourse } from '../helpers'

const ACCOUNT = randomUUID()
const request = (privileged = false) =>
  ({
    actor: { userId: ACCOUNT, accountId: ACCOUNT, privileged },
    storage: { resolve: async () => ({ kind: 'adult_account', accountId: ACCOUNT }) },
  }) as unknown as LearningCourseRequest

function setup(
  input: {
    sessionKind?: 'regular' | 'parent' | 'study'
    role?: string | null
    current?: () => number
  } = {},
) {
  let now = new Date('2026-12-04T12:00:00.000Z')
  const clock = () => now
  const courses = new InMemoryCourseRepository()
  const saved = new InMemoryLearningSavedCourseRepository(courses, clock)
  let resolved = 0
  const own = {
    resolve: async () => {
      resolved++
      return {
        sessionKind: input.sessionKind ?? 'regular',
        role: input.role === undefined ? 'customer' : input.role,
        assertCurrent: input.current ?? (() => now.getTime()),
        authority: null,
        context: { kind: 'adult_account', accountId: ACCOUNT },
      }
    },
  } as never
  const service = new LearnerSavedCoursesService({ own, courses, saved })
  return {
    service,
    courses,
    saved,
    resolved: () => resolved,
    tick: (ms: number) => {
      now = new Date(now.getTime() + ms)
    },
  }
}

describe('isSavedCourseVisible', () => {
  const course = (over: Partial<Parameters<typeof isSavedCourseVisible>[0]> = {}) => ({
    status: 'published' as const,
    audience: 'adult' as const,
    learner: 'child' as const,
    modality: 'recorded' as const,
    ...over,
  })
  const adult = { kind: 'adult_account' as const, parentSession: false }
  const child = { kind: 'learner_profile' as const, parentSession: false }
  const parent = { kind: 'adult_account' as const, parentSession: true }
  test('status, modalidade e espaço', () => {
    expect(isSavedCourseVisible(course(), adult)).toBe(true)
    expect(isSavedCourseVisible(course({ status: 'archived' }), adult)).toBe(true)
    expect(isSavedCourseVisible(course({ status: 'draft' }), adult)).toBe(false)
    expect(isSavedCourseVisible(course({ modality: 'live' }), adult)).toBe(false)
    expect(isSavedCourseVisible(course({ audience: 'kids' }), adult)).toBe(false)
    expect(isSavedCourseVisible(course({ audience: 'kids' }), child)).toBe(true)
    expect(isSavedCourseVisible(course(), child)).toBe(false)
    const parents = course({ audience: 'kids', learner: 'parents' })
    expect(isSavedCourseVisible(parents, adult)).toBe(true)
    expect(isSavedCourseVisible(parents, child)).toBe(false)
    expect(isSavedCourseVisible(parents, parent)).toBe(true)
    expect(isSavedCourseVisible(course(), parent)).toBe(false)
  })
})

describe('LearnerSavedCoursesService', () => {
  test('salva, repete com o primeiro savedAt, remove e lista do mais novo', async () => {
    const ctx = setup()
    const a = seedSampleCourse(ctx.courses, 'a')
    const b = seedSampleCourse(ctx.courses, 'b')
    const first = await ctx.service.save(request(), a.slug)
    expect(first).toEqual({ saved: true, savedAt: '2026-12-04T12:00:00.000Z' })
    ctx.tick(5000)
    expect(await ctx.service.save(request(), a.slug)).toEqual(first)
    await ctx.service.save(request(), b.slug)
    expect((await ctx.service.list(request())).courses.map((item) => item.courseSlug)).toEqual([
      'b',
      'a',
    ])
    expect(await ctx.service.remove(request(), a.slug)).toEqual({ saved: false })
    expect(await ctx.service.remove(request(), a.slug)).toEqual({ saved: false })
    expect((await ctx.service.list(request())).courses.map((item) => item.courseSlug)).toEqual([
      'b',
    ])
  })

  test('prévia da equipe e conta da equipe em sessão regular: 403 antes de qualquer gravação', async () => {
    const staff = setup()
    const course = seedSampleCourse(staff.courses, 'curso')
    await expect(staff.service.save(request(true), course.slug)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    expect(staff.resolved()).toBe(0)
    const team = setup({ role: 'admin' })
    seedSampleCourse(team.courses, 'curso')
    for (const run of [
      () => team.service.save(request(), 'curso'),
      () => team.service.remove(request(), 'curso'),
      () => team.service.list(request()),
    ])
      await expect(run()).rejects.toBeInstanceOf(ForbiddenError)
    expect(team.saved.rows).toHaveLength(0)
  })

  test('sessão de responsável só enxerga curso para pais', async () => {
    const ctx = setup({ sessionKind: 'parent' })
    const adultCourse = seedSampleCourse(ctx.courses, 'adulto')
    const parents = seedSampleCourse(ctx.courses, 'para-pais', 'published', 'kids')
    const row = ctx.courses.courses.find((course) => course.id === parents.courseId)
    if (!row) throw new Error('curso sumiu')
    row.learner = 'parents'
    await expect(ctx.service.save(request(), adultCourse.slug)).rejects.toBeInstanceOf(
      CourseNotFoundError,
    )
    expect(await ctx.service.save(request(), parents.slug)).toMatchObject({ saved: true })
  })

  test('lista corta em SAVED_COURSES_LIMIT e omite os invisíveis antes do corte', async () => {
    const ctx = setup()
    const hidden = seedSampleCourse(ctx.courses, 'escondido')
    await ctx.service.save(request(), hidden.slug)
    for (let i = 0; i < SAVED_COURSES_LIMIT + 5; i++) {
      ctx.tick(1)
      const course = seedSampleCourse(ctx.courses, `curso-${i}`)
      await ctx.service.save(request(), course.slug)
    }
    ctx.tick(1)
    const latestHidden = seedSampleCourse(ctx.courses, 'escondido-novo')
    await ctx.service.save(request(), latestHidden.slug)
    for (const course of ctx.courses.courses)
      if (course.slug.startsWith('escondido')) course.status = 'draft'
    const { courses } = await ctx.service.list(request())
    expect(courses).toHaveLength(SAVED_COURSES_LIMIT)
    expect(courses[0]?.courseSlug).toBe(`curso-${SAVED_COURSES_LIMIT + 4}`)
    expect(courses.some((item) => item.courseSlug.startsWith('escondido'))).toBe(false)
  })

  test('janela da identidade vencida no meio: não devolve nada', async () => {
    let calls = 0
    const ctx = setup({
      current: () => {
        calls++
        if (calls > 1) throw new LearningIdentityUnavailableError()
        return 0
      },
    })
    const course = seedSampleCourse(ctx.courses, 'curso')
    await expect(ctx.service.save(request(), course.slug)).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  })
})
