import { expect, test } from 'bun:test'
import {
  CertificateStateSchema,
  PublicOwnCertificateListSchema,
} from '../src/lib/certificate-state'
import {
  courseAccessPeriodText,
  courseRatingErrorText,
  requireStudyCourses,
  studyCourseOf,
  studyCoursesOf,
} from '../src/lib/course-view'
import type { CourseContentPreviewView, StudyCourseDetailView } from '../src/lib/types'

test('prévia de conteúdo não é um curso de estudo e pendência tem mensagem própria', () => {
  const preview: CourseContentPreviewView = {
    viewMode: 'content_preview',
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'curso',
    title: 'Curso',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    audience: 'kids',
    access: { accessType: 'course', expiresAt: null },
    progress: null,
    myRating: null,
    continueLessonId: null,
    salesPageUrl: null,
    modules: [],
  }
  expect(studyCourseOf(preview)).toBeNull()
  const study: StudyCourseDetailView = {
    ...preview,
    viewMode: 'study',
    ratingState: 'known',
    accessPeriod: null,
    progress: { completedLessons: 1, totalLessons: 3, percent: 33, lastCompletedAt: null },
    modules: [],
  }
  expect(studyCourseOf(study)).toBe(study)
  expect(studyCourseOf(null)).toBeNull()
  expect(courseRatingErrorText({ code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })).toContain(
    'histórico',
  )
  expect(courseRatingErrorText(new TypeError('erro privado'))).not.toContain('privado')
  expect(
    courseAccessPeriodText({ startsAt: '2026-12-02T03:00:00Z', endsAt: '2027-01-02T03:00:00Z' }),
  ).toBe('Acesso de 02/12/2026, 00:00 até 02/01/2027, 00:00 (horário de Brasília).')
  expect(courseAccessPeriodText(null)).toBeNull()
})
test('estado de certificado exige modo e referência reais; prévia não inventa elegibilidade', () => {
  expect(
    CertificateStateSchema.parse({ viewMode: 'content_preview', config: { kind: 'certificate' } }),
  ).toEqual({ viewMode: 'content_preview', config: { kind: 'certificate' } })
  const state = {
    viewMode: 'study',
    certificateId: null,
    eligible: true,
    issued: false,
    revoked: false,
    serial: null,
    issuedAt: null,
    revokedAt: null,
  }
  expect(CertificateStateSchema.safeParse(state).success).toBe(true)
  expect(CertificateStateSchema.safeParse({ ...state, issued: true }).success).toBe(false)
  expect(CertificateStateSchema.safeParse({ ...state, viewMode: undefined }).success).toBe(false)
  expect(
    CertificateStateSchema.safeParse({
      viewMode: 'content_preview',
      config: { kind: 'certificate' },
      eligible: true,
    }).success,
  ).toBe(false)
})
test('lista pública não recebe recibo privado e conserva cursor com microssegundos', () => {
  const page: import('../src/lib/certificate-state').PublicOwnCertificateList = {
    certificates: [],
    legacyState: 'classification_pending',
    nextCursor: {
      issuedAt: '2026-12-02T12:00:00.123456Z',
      id: '11111111-1111-4111-8111-111111111111',
    },
  }
  expect(PublicOwnCertificateListSchema.parse(page)).toEqual(page)
  expect(PublicOwnCertificateListSchema.safeParse({ ...page, readReceipt: {} }).success).toBe(false)
  expect(
    PublicOwnCertificateListSchema.safeParse({
      ...page,
      nextCursor: { ...page.nextCursor, issuedAt: '2026-12-02T12:00:00.123Z' },
    }).success,
  ).toBe(false)
})

test('coleção de prévia não é convertida em lista vazia de estudo', () => {
  const preview = { viewMode: 'content_preview' as const, courses: [] }
  const study = { viewMode: 'study' as const, courses: [] }
  expect(studyCoursesOf(preview)).toBeNull()
  expect(() => requireStudyCourses(preview)).toThrow()
  expect(requireStudyCourses(study)).toBe(study.courses)
})
