import { describe, expect, test } from 'bun:test'
import {
  COURSE_NEXT_STEP_MAX,
  COURSE_NEXT_STEPS_LIMIT,
  CourseNextStepEntrySchema,
  CourseNextStepResponseSchema,
  CourseNextStepsResponseSchema,
  MarkCourseIdeaDoneBodySchema,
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

describe('onde parei e ideia para casa (Mesa da família, lote 4)', () => {
  const courseId = '11111111-1111-4111-8111-111111111111'
  const lessonId = '22222222-2222-4222-8222-222222222222'
  const entry = {
    kind: 'ideia' as const,
    courseId,
    courseSlug: 'vilao-aliado',
    courseTitle: 'Transformando o vilão em aliado',
    lessonId,
    lessonNumber: 3,
    lessonTitle: 'Combinados',
    text: 'Combinar um horário fixo para o Kids.',
    spoken: false,
    updatedAt: '2026-12-16T12:00:00.000Z',
    doneAt: null,
  }

  test('o PUT sem tipo segue o de antes; com tipo aceita só onde_parei e ideia', () => {
    expect(PutCourseNextStepBodySchema.parse({ text: 'a', lessonId: null })).not.toHaveProperty(
      'kind',
    )
    expect(PutCourseNextStepBodySchema.parse({ text: 'a', lessonId, kind: 'ideia' }).kind).toBe(
      'ideia',
    )
    expect(
      PutCourseNextStepBodySchema.safeParse({ text: 'a', lessonId: null, kind: 'tarefa' }).success,
    ).toBe(false)
  })

  test('a leitura antiga (sem kind e doneAt) e a nova passam na mesma vista', () => {
    const old = { text: 'a', lessonId: null, spoken: false, updatedAt: entry.updatedAt }
    expect(CourseNextStepResponseSchema.parse({ nextStep: old }).nextStep).toEqual(old)
    const idea = { ...old, kind: 'ideia', doneAt: '2026-12-17T10:00:00.000Z' }
    expect(CourseNextStepResponseSchema.parse({ nextStep: idea }).nextStep?.doneAt).toBe(
      idea.doneAt,
    )
  })

  test('marcar como feita é só um booleano', () => {
    expect(MarkCourseIdeaDoneBodySchema.parse({ done: true })).toEqual({ done: true })
    expect(MarkCourseIdeaDoneBodySchema.safeParse({}).success).toBe(false)
    expect(MarkCourseIdeaDoneBodySchema.safeParse({ done: true, at: 1 }).success).toBe(false)
  })

  test('a lista aceita aula ausente; só a ideia tem doneAt', () => {
    const where = {
      ...entry,
      kind: 'onde_parei',
      lessonId: null,
      lessonNumber: null,
      lessonTitle: null,
    }
    expect(
      CourseNextStepsResponseSchema.parse({
        nextSteps: [entry, { ...entry, doneAt: '2026-12-17T10:00:00.000Z' }, where],
      }).nextSteps,
    ).toHaveLength(3)
    expect(
      CourseNextStepEntrySchema.safeParse({ ...where, doneAt: '2026-12-17T10:00:00.000Z' }).success,
    ).toBe(false)
    expect(CourseNextStepEntrySchema.safeParse({ ...entry, lessonNumber: 0 }).success).toBe(false)
    expect(
      CourseNextStepsResponseSchema.safeParse({
        nextSteps: Array.from({ length: COURSE_NEXT_STEPS_LIMIT * 2 + 1 }, () => entry),
      }).success,
    ).toBe(false)
  })
})
