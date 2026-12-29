import { describe, expect, test } from 'bun:test'
import { LearnerTrackViewSchema } from '../band-tracks'
import {
  CoursePresenterViewFieldsSchema,
  coursePresenterNameIssue,
  isCoursePresenterPhotoUrl,
  MAX_COURSE_PRESENTER_NAME_LENGTH,
  normalizeCoursePresenterName,
  normalizeCoursePresenterPhotoUrl,
} from './presenter'

describe('quem apresenta o curso', () => {
  test('o nome é aparado, os espaços juntam e o vazio limpa', () => {
    expect(normalizeCoursePresenterName('  Helena   Souza ')).toBe('Helena Souza')
    expect(normalizeCoursePresenterName('   ')).toBeNull()
    expect(normalizeCoursePresenterName(null)).toBeNull()
    expect(normalizeCoursePresenterName(undefined)).toBeNull()
  })

  test('o nome cabe em 80 caracteres', () => {
    expect(coursePresenterNameIssue('a'.repeat(MAX_COURSE_PRESENTER_NAME_LENGTH))).toBeNull()
    expect(coursePresenterNameIssue('a'.repeat(MAX_COURSE_PRESENTER_NAME_LENGTH + 1))).toContain(
      '80 caracteres',
    )
    expect(coursePresenterNameIssue('')).toBeNull()
  })

  test('a foto segue a régua da capa: http(s) até 2.000 caracteres', () => {
    expect(isCoursePresenterPhotoUrl('https://media.example/admin/courses/a.webp')).toBe(true)
    expect(isCoursePresenterPhotoUrl('http://media.example/a.webp')).toBe(true)
    expect(isCoursePresenterPhotoUrl('r2priv:admin/a.webp')).toBe(false)
    expect(isCoursePresenterPhotoUrl('javascript:alert(1)')).toBe(false)
    expect(isCoursePresenterPhotoUrl(`https://a.example/${'x'.repeat(2000)}`)).toBe(false)
    expect(normalizeCoursePresenterPhotoUrl('  ')).toBeNull()
    expect(normalizeCoursePresenterPhotoUrl(' https://a.example/f.webp ')).toBe(
      'https://a.example/f.webp',
    )
  })

  test('nas leituras os campos são opcionais e anuláveis (members antigo não manda)', () => {
    expect(CoursePresenterViewFieldsSchema.parse({})).toEqual({})
    expect(
      CoursePresenterViewFieldsSchema.parse({ presenterName: null, presenterPhotoUrl: null }),
    ).toEqual({ presenterName: null, presenterPhotoUrl: null })
    expect(
      CoursePresenterViewFieldsSchema.safeParse({ presenterPhotoUrl: 'ftp://a.example/f.png' })
        .success,
    ).toBe(false)
    expect(
      CoursePresenterViewFieldsSchema.safeParse({ presenterName: 'a'.repeat(81) }).success,
    ).toBe(false)
  })

  test('o item da trilha aceita quem apresenta, opcional (Kids e members antigo não mandam)', () => {
    const id = '11111111-1111-4111-8111-111111111111'
    const item = {
      kind: 'course',
      id,
      slug: 'vilao-em-aliado',
      title: 'Transformando o vilão em aliado',
      subtitle: null,
      coverImageUrl: null,
      ageBand: null,
      done: false,
      lessons: { done: 0, total: 7 },
      activity: null,
    }
    const track = (items: unknown[]) => ({
      id,
      name: 'Para a família',
      objective: 'Conversar melhor.',
      areaSlug: null,
      ageBand: null,
      goals: [],
      items,
      done: 0,
      total: items.length,
    })
    expect(LearnerTrackViewSchema.safeParse(track([item])).success).toBe(true)
    expect(
      LearnerTrackViewSchema.safeParse(track([{ ...item, presenterName: 'Helena' }])).success,
    ).toBe(true)
    expect(
      LearnerTrackViewSchema.safeParse(track([{ ...item, presenterName: 'a'.repeat(81) }])).success,
    ).toBe(false)
  })
})
