import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { CourseHealthService } from '../../../application/editorial/course-health.service'
import type { LearningIndicatorsService } from '../../../application/editorial/learning-indicators.service'
import type { LessonQuestionService } from '../../../application/editorial/lesson-question.service'
import { assertInternalCaller } from '../auth'
import { editorialActor, type Headers } from './editorial.routes'

export interface LessonQuestionRoutesDeps {
  questions: LessonQuestionService
  /** A Saúde do curso (Lote 11): leitura da equipe, com o piso de privacidade. */
  health: CourseHealthService
  /** Indicadores de aprendizagem (Lote 13): só números agregados, com o piso de 10. */
  indicators: LearningIndicatorsService
  internalToken: string | undefined
  requireAdminEnabled: boolean
}

const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()

/**
 * Dúvidas das aulas (melhoria do admin, Lote 10): a triagem da equipe, com a mesma sessão própria
 * da Publicação. O mesmo nome de parâmetro (`:id`) em todas as rotas: o roteador recusa outro.
 */
export function lessonQuestionRoutes(deps: LessonQuestionRoutesDeps) {
  const actor = (headers: Headers) => editorialActor(headers, deps.requireAdminEnabled)
  return new Elysia({ name: 'lesson-questions' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get(
      '/members/admin/lesson-questions/lessons',
      ({ headers, query }) => {
        actor(headers)
        return deps.questions.lessons(query.audience ?? null)
      },
      {
        query: t.Object(
          { audience: t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')])) },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      '/members/admin/indicators/learning',
      ({ headers, query }) => {
        actor(headers)
        return deps.indicators.read(query)
      },
      {
        query: t.Object(
          {
            from: t.Optional(t.String({ format: 'date-time' })),
            to: t.Optional(t.String({ format: 'date-time' })),
            /** As contas de teste (ids separados por vírgula; o serviço confere cada um). */
            excludeAccountIds: t.Optional(t.String({ maxLength: 8000 })),
          },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      '/members/admin/course-health/:id',
      ({ headers, params }) => {
        actor(headers)
        return deps.health.read(params.id)
      },
      { params: t.Object({ id: Uuid }) },
    )
    .get(
      '/members/admin/lesson-questions/lessons/:id',
      ({ headers, params }) => {
        actor(headers)
        return deps.questions.detail(params.id)
      },
      { params: t.Object({ id: Uuid }) },
    )
    .post(
      '/members/admin/lesson-question-groups',
      ({ headers, body, set }) => {
        set.status = 201
        return deps.questions.create(actor(headers), body)
      },
      { body: Body },
    )
    .patch(
      '/members/admin/lesson-question-groups/:id',
      ({ headers, params, body }) => deps.questions.update(actor(headers), params.id, body),
      { params: t.Object({ id: Uuid }), body: Body },
    )
    .post(
      '/members/admin/lesson-question-groups/:id/decision',
      ({ headers, params, body }) => deps.questions.decide(actor(headers), params.id, body),
      { params: t.Object({ id: Uuid }), body: Body },
    )
    .post(
      '/members/admin/lesson-question-groups/:id/item',
      ({ headers, params }) => deps.questions.ensureItem(actor(headers), params.id),
      { params: t.Object({ id: Uuid }) },
    )
}
