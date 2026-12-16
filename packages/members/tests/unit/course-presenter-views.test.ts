import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearnerCertificateService } from '../../src/application/learning/learner-certificate.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { toCourseView } from '../../src/application/mappers/admin-content-views'
import {
  toCatalogCourseView,
  toCourseDetailViewWithAccess,
  toMyCourseView,
} from '../../src/application/mappers/views'
import type { Course } from '../../src/domain/course/course'
import type { LearningCertificate } from '../../src/domain/ports/learning-certificate-repository.port'

/**
 * Quem apresenta o curso nas leituras (16/12/2026, Mesa da família, lote 4): o adulto (curso
 * adulto e curso para pais) lê o nome e a foto; o curso da criança nunca leva o campo.
 */
const PHOTO = 'https://media.sistemazero.com.br/admin/courses/helena.webp'
const base = {
  id: '44444444-4444-4444-8444-444444444444',
  version: 3,
  slug: 'curso',
  title: 'Curso',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  status: 'published',
  audience: 'adult',
  learner: 'child',
  level: 'iniciante',
  track: '2d',
  metadata: null,
  createdAt: new Date('2026-12-01T12:00:00Z'),
  updatedAt: new Date('2026-12-01T12:00:00Z'),
  presenterName: 'Helena',
  presenterPhotoUrl: PHOTO,
} as unknown as Course

const detail = (course: Course) =>
  toCourseDetailViewWithAccess(
    course,
    [],
    new Set(),
    { accessType: 'all_courses', expiresAt: null },
    { completedLessons: 0, totalLessons: 0, percent: 0, lastCompletedAt: null },
    null,
    null,
  )

describe('quem apresenta nas vistas do curso', () => {
  test('o curso adulto e o curso para pais levam o nome; o detalhe leva também a foto', () => {
    const kidsParents = { ...base, audience: 'kids', learner: 'parents' } as Course
    for (const course of [base, kidsParents]) {
      expect(toCatalogCourseView(course, true).presenterName).toBe('Helena')
      expect(detail(course)).toMatchObject({ presenterName: 'Helena', presenterPhotoUrl: PHOTO })
    }
    const mine = toMyCourseView(
      base,
      { accessType: 'all_courses', expiresAt: null } as never,
      { completedLessons: 0, totalLessons: 0, percent: 0 },
      null,
    )
    expect(mine.presenterName).toBe('Helena')
  })

  test('sem quem apresenta, `null`; o curso da criança nunca leva o campo', () => {
    const none = { ...base, presenterName: null, presenterPhotoUrl: null } as Course
    expect(detail(none)).toMatchObject({ presenterName: null, presenterPhotoUrl: null })
    const kids = { ...base, audience: 'kids', learner: 'child' } as Course
    expect('presenterName' in toCatalogCourseView(kids, true)).toBe(false)
    const view = detail(kids)
    expect(['presenterName' in view, 'presenterPhotoUrl' in view]).toEqual([false, false])
  })

  test('o curso lido sem o campo (montado à mão) não ganha a chave', () => {
    const { presenterName: _n, presenterPhotoUrl: _p, ...old } = base
    expect('presenterName' in toCatalogCourseView(old as Course, true)).toBe(false)
  })

  test('a vista do Admin sempre leva os dois, também no curso da criança', () => {
    const kids = { ...base, audience: 'kids' } as Course
    expect(toCourseView(kids)).toMatchObject({
      presenterName: 'Helena',
      presenterPhotoUrl: PHOTO,
    })
  })
})

function certificates(failing = false) {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    accountId = randomUUID(),
    sessionId = randomUUID(),
    courseId = randomUUID(),
    goneCourseId = randomUUID(),
    context: LearningStorageContext = { kind: 'adult_account', accountId }
  const clock = () => new Date(base)
  const cert = (id: string): LearningCertificate => ({
    id: randomUUID(),
    courseId: id,
    courseRef: 'curso',
    courseTitle: 'Título congelado',
    studentName: 'Nome',
    serial: 'SERIAL',
    workloadHours: 4,
    completedAt: new Date(base - 86400000),
    issuedAt: new Date(base - 86400000),
    revokedAt: null,
  })
  const request: LearningCourseRequest = {
    actor: {
      userId: accountId,
      accountId,
      regularSessionId: sessionId,
      privileged: false,
      sessionExpiresAt: new Date(base + 3600000).toISOString(),
    },
    storage: { resolve: async () => context },
  }
  const own = new LearningOwnIdentityService({
    clock,
    regular: {
      read: async (input) => ({
        state: 'resolved',
        request: input,
        accountId,
        role: 'customer',
        userVersion: 1,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 1500).toISOString(),
      }),
    },
  })
  const service = new LearnerCertificateService({
    own,
    clock,
    courses: {
      findLessonWithContent: async () => null,
      findPublishedCertificateBlock: async () => null,
      findCoursesByIds: async (ids) => {
        if (failing) throw new Error('banco fora')
        return ids.includes(courseId) ? [{ ...base_course, id: courseId }] : []
      },
      countPublishedLessonsByCourseIds: async () => new Map([[courseId, 12]]),
    },
    certificates: {
      find: async () => null,
      byId: async () => null,
      list: async () => ({
        certificates: [cert(courseId), cert(goneCourseId)],
        nextCursor: null,
        legacyState: 'known',
      }),
      issue: async () => {
        throw new Error('não esperado')
      },
    },
    authorization: {
      course: async () => {
        throw new Error('não esperado')
      },
    },
    issuance: {
      inspect: async () => {
        throw new Error('não esperado')
      },
      issue: async () => {
        throw new Error('não esperado')
      },
    },
    names: {
      resolve: async () => {
        throw new Error('não esperado')
      },
    },
  })
  return { service, request }
}
const base_course = base

describe('a lista de certificados do adulto', () => {
  test('leva quem apresenta e as aulas no ar; curso que saiu do catálogo = null', async () => {
    const { service, request } = certificates()
    const [withCourse, gone] = (await service.list(request)).certificates
    expect([withCourse?.presenterName, withCourse?.lessonCount]).toEqual(['Helena', 12])
    expect([gone?.presenterName, gone?.lessonCount]).toEqual([null, null])
  })

  test('a leitura do curso falhando não derruba a lista: sai como antes, sem os campos', async () => {
    const { service, request } = certificates(true)
    const [first] = (await service.list(request)).certificates
    expect(first !== undefined && 'presenterName' in first).toBe(false)
    expect(first !== undefined && 'lessonCount' in first).toBe(false)
  })
})
