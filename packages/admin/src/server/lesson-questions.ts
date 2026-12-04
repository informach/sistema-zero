import 'server-only'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  lessonQuestionDetailSchema,
  lessonQuestionGroupViewSchema,
  lessonQuestionLessonListSchema,
  lessonQuestionPageQuerySchema,
} from '@sistemazero/core/lesson-questions'
import type { z } from 'zod'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } },
} as const
const OFF_CONTRACT = {
  status: 502,
  body: {
    error: {
      code: 'UPSTREAM_CONTRACT',
      message: 'A resposta das dúvidas das aulas veio fora do contrato.',
    },
  },
} as const

/** Cada resposta passa pelo contrato estrito do core antes de chegar à tela. */
async function project(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType,
): Promise<GatewayResponse<unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success ? { status: result.status, body: parsed.data } : OFF_CONTRACT
}

/** Dúvidas das aulas (melhoria do admin, Lote 10): as aulas com perguntas no período. */
export function listLessonQuestionLessons(audience: 'kids' | 'adult' | null) {
  return project(
    gatewayFetch('/members/admin/lesson-questions/lessons', {
      query: audience ? { audience } : {},
    }),
    lessonQuestionLessonListSchema,
  )
}

export function getLessonQuestions(lessonId: string, query: unknown = {}) {
  const parsed = lessonQuestionPageQuerySchema.safeParse(query)
  if (!parsed.success)
    return Promise.resolve({
      status: 400,
      body: {
        error: { code: 'LESSON_QUESTION_INPUT_INVALID', message: 'Página de perguntas inválida.' },
      },
    })
  if (!UUID.test(lessonId)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/members/admin/lesson-questions/lessons/${lessonId}`, {
      query: {
        limit: String(parsed.data.limit),
        ...(parsed.data.after ? { after: JSON.stringify(parsed.data.after) } : {}),
      },
    }),
    lessonQuestionDetailSchema,
  )
}

export function createLessonQuestionGroup(body: unknown) {
  return project(
    gatewayFetch('/members/admin/lesson-question-groups', { method: 'POST', body }),
    lessonQuestionGroupViewSchema,
  )
}

export function updateLessonQuestionGroup(id: string, body: unknown) {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/members/admin/lesson-question-groups/${id}`, { method: 'PATCH', body }),
    lessonQuestionGroupViewSchema,
  )
}

export function decideLessonQuestionGroup(id: string, body: unknown) {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/members/admin/lesson-question-groups/${id}/decision`, { method: 'POST', body }),
    lessonQuestionGroupViewSchema,
  )
}

export function ensureLessonQuestionItem(id: string) {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/members/admin/lesson-question-groups/${id}/item`, { method: 'POST', body: {} }),
    lessonQuestionGroupViewSchema,
  )
}
