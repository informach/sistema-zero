import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  SAVED_COURSES_LIMIT,
  SaveCourseResponseSchema,
  SavedCoursesResponseSchema,
  SavedCourseViewSchema,
  UnsaveCourseResponseSchema,
} from '.'

const item = () => ({
  courseId: randomUUID(),
  courseSlug: 'curso-a',
  savedAt: '2026-12-04T12:00:00.000Z',
})

test('Minha lista: contrato estrito, sem campo a mais e com teto', () => {
  const view = item()
  expect(SavedCourseViewSchema.parse(view)).toEqual(view)
  expect(SavedCourseViewSchema.safeParse({ ...view, userId: randomUUID() }).success).toBe(false)
  expect(SavedCourseViewSchema.safeParse({ ...view, savedAt: 'ontem' }).success).toBe(false)
  expect(SavedCourseViewSchema.safeParse({ ...view, courseSlug: '' }).success).toBe(false)
  expect(SavedCoursesResponseSchema.parse({ courses: [] })).toEqual({ courses: [] })
  expect(
    SavedCoursesResponseSchema.safeParse({
      courses: Array.from({ length: SAVED_COURSES_LIMIT + 1 }, item),
    }).success,
  ).toBe(false)
  expect(
    SaveCourseResponseSchema.parse({ saved: true, savedAt: '2026-12-04T12:00:00.000Z' }),
  ).toEqual({ saved: true, savedAt: '2026-12-04T12:00:00.000Z' })
  expect(SaveCourseResponseSchema.safeParse({ saved: false }).success).toBe(false)
  expect(UnsaveCourseResponseSchema.parse({ saved: false })).toEqual({ saved: false })
  expect(UnsaveCourseResponseSchema.safeParse({ saved: true }).success).toBe(false)
})
