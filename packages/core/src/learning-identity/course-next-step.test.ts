import { describe, expect, test } from 'bun:test'
import {
  COURSE_NEXT_STEP_MAX,
  CourseNextStepResponseSchema,
  PutCourseNextStepBodySchema,
} from './course-next-step'

describe('o próximo passo do adulto num curso', () => {
  test('a frase chega aparada, e vazia vira apagar', () => {
    const body = PutCourseNextStepBodySchema.parse({
      text: '  testar   o combinado  ',
      lessonId: null,
    })
    expect(body).toEqual({ text: 'testar o combinado', lessonId: null, spoken: false })
    expect(PutCourseNextStepBodySchema.parse({ text: '   ', lessonId: null }).text).toBeNull()
  })

  test('recusa frase longa demais e campo a mais', () => {
    const longa = 'a'.repeat(COURSE_NEXT_STEP_MAX + 1)
    expect(PutCourseNextStepBodySchema.safeParse({ text: longa, lessonId: null }).success).toBe(
      false,
    )
    expect(
      PutCourseNextStepBodySchema.safeParse({ text: 'ok', lessonId: null, extra: 1 }).success,
    ).toBe(false)
  })

  test('a leitura aceita "sem frase"', () => {
    expect(CourseNextStepResponseSchema.parse({ nextStep: null })).toEqual({ nextStep: null })
  })
})
