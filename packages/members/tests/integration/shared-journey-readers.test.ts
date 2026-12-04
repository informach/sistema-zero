import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { Course } from '../../src/domain/course/course'
import { courseMatchesAudience } from '../../src/domain/course/course-distribution'
import { courseInLearningSpace } from '../../src/domain/learning/learning-space'
import { isSavedCourseVisible } from '../../src/domain/learning/saved-course'
import { buildApp, grantLifetime } from '../helpers'

/**
 * Jornada única (J7): Kids e Família nos mesmos leitores. O adulto estuda o curso canônico da
 * Jornada (Kids, gravado, para a criança) no próprio espaço; depois da conversão do histórico a
 * vitrine adulta troca a cópia `-adulto` pelo canônico, a compra da cópia vale nele e o endereço
 * antigo leva ao novo.
 */
const shared = { audience: 'kids', learner: 'child', origin: 'shared_journey' } as const
const kidsOnly = { audience: 'kids', learner: 'child', origin: 'app_specific' } as const
const headers = {
  'x-auth-user-id': '00000003-1111-4111-8111-111111111111',
  'x-auth-user-status': 'active',
  'x-auth-user-role': 'customer',
}

describe('regras do espaço e do público (J7)', () => {
  test('o adulto fica no curso da Jornada; a criança continua só nos cursos dela', () => {
    expect(courseInLearningSpace(shared, 'adult_account')).toBe(true)
    expect(courseInLearningSpace(shared, 'learner_profile')).toBe(true)
    expect(courseInLearningSpace(kidsOnly, 'adult_account')).toBe(false)
    expect(courseInLearningSpace({ audience: 'adult' }, 'learner_profile')).toBe(false)
    expect(courseMatchesAudience(shared, 'adult')).toBe(true)
    expect(courseMatchesAudience(kidsOnly, 'adult')).toBe(false)
    expect(courseMatchesAudience({ audience: 'adult' }, 'kids')).toBe(false)
  })

  test('o adulto guarda o curso da Jornada; a área dos pais, só curso para pais', () => {
    const course = { ...shared, status: 'published', modality: 'recorded' } as const
    const adult = { kind: 'adult_account', parentSession: false } as never
    const parent = { kind: 'adult_account', parentSession: true } as never
    expect(isSavedCourseVisible(course, adult)).toBe(true)
    expect(isSavedCourseVisible(course, parent)).toBe(false)
  })
})

describe('vitrine e endereço do adulto depois da conversão (J7)', () => {
  function seed(ctx: ReturnType<typeof buildApp>, partial: Partial<Course>) {
    const now = new Date('2026-12-04T12:00:00.000Z')
    const course = {
      id: randomUUID(),
      version: 0,
      title: 'Curso',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      status: 'published',
      sequentialLock: true,
      videoBeforeActivity: false,
      workloadHours: 1,
      level: 'iniciante',
      track: '2d',
      careerSlot: null,
      journeyRole: 'reward',
      modality: 'recorded',
      learner: 'child',
      metadata: null,
      createdAt: now,
      updatedAt: now,
      ...partial,
    } as Course
    ctx.courses.courses.push(course)
    return course
  }
  const catalogCourses = async (ctx: ReturnType<typeof buildApp>) => {
    const response = await ctx.app.handle(
      new Request('http://localhost/members/catalog?audience=adult', { headers }),
    )
    return ((await response.json()) as { courses: { courseSlug: string; hasAccess: boolean }[] })
      .courses
  }
  const catalog = async (ctx: ReturnType<typeof buildApp>) => {
    const response = await ctx.app.handle(
      new Request('http://localhost/members/catalog?audience=adult', { headers }),
    )
    expect(response.status).toBe(200)
    const body = (await response.json()) as { courses: { courseSlug: string }[] }
    return body.courses.map((course) => course.courseSlug)
  }

  test('antes da conversão a cópia aparece; depois, o canônico no lugar dela', async () => {
    const ctx = buildApp()
    const canonical = seed(ctx, {
      slug: 'jornada-poderes',
      audience: 'kids',
      origin: 'shared_journey',
    })
    seed(ctx, { slug: 'jornada-poderes-adulto', audience: 'adult', origin: 'journey_copy' })
    ctx.courses.adultJourneyCopyAliases.set('jornada-poderes-adulto', canonical.slug)
    const before = await catalog(ctx)
    expect(before).toContain('jornada-poderes-adulto')
    expect(before).not.toContain('jornada-poderes')
    ctx.courses.adultJourneyConverted = true
    const after = await catalog(ctx)
    expect(after).toContain('jornada-poderes')
    expect(after).not.toContain('jornada-poderes-adulto')
  })

  test('o endereço da cópia leva ao canônico, a aula pelo mapa da prova', async () => {
    const lessonCopy = randomUUID()
    const lessonCanonical = randomUUID()
    const ctx = buildApp({
      journeyCopies: {
        movedJourneyCopy: async (slug) =>
          slug === 'jornada-poderes-adulto'
            ? { courseSlug: 'jornada-poderes', lessons: { [lessonCopy]: lessonCanonical } }
            : null,
      },
    })
    const course = await ctx.app.handle(
      new Request('http://localhost/members/courses/jornada-poderes-adulto?audience=adult', {
        headers,
      }),
    )
    expect(course.status).toBe(409)
    expect((await course.json()).moved).toEqual({ courseSlug: 'jornada-poderes' })
    const lesson = await ctx.app.handle(
      new Request(
        `http://localhost/members/courses/jornada-poderes-adulto/lessons/${lessonCopy}?audience=adult`,
        { headers },
      ),
    )
    expect(lesson.status).toBe(409)
    expect((await lesson.json()).moved).toEqual({
      courseSlug: 'jornada-poderes',
      lessonId: lessonCanonical,
    })
  })

  test('a compra Kids do canônico não vale para o adulto; a compra da cópia vale', async () => {
    const ctx = buildApp()
    const canonical = seed(ctx, {
      slug: 'jornada-cenarios',
      audience: 'kids',
      origin: 'shared_journey',
    })
    seed(ctx, { slug: 'jornada-cenarios-adulto', audience: 'adult', origin: 'journey_copy' })
    ctx.courses.adultJourneyCopyAliases.set('jornada-cenarios-adulto', canonical.slug)
    ctx.courses.adultJourneyConverted = true
    // A família comprou o curso Kids (pelo slug do canônico): o adulto não ganha o curso.
    grantLifetime(ctx.entitlements, {
      userId: headers['x-auth-user-id'],
      courseRef: canonical.slug,
    })
    const kidsOnly = (await catalogCourses(ctx)).find(
      (course) => course.courseSlug === canonical.slug,
    )
    expect(kidsOnly?.hasAccess).toBe(false)
    // A compra antiga da cópia vale no canônico.
    grantLifetime(ctx.entitlements, {
      userId: headers['x-auth-user-id'],
      courseRef: 'jornada-cenarios-adulto',
      key: 'copia',
    })
    const viaCopy = (await catalogCourses(ctx)).find(
      (course) => course.courseSlug === canonical.slug,
    )
    expect(viaCopy?.hasAccess).toBe(true)
  })
})
