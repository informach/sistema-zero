import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { LESSON_QUESTION_PAGE_MAX } from '@sistemazero/core/lesson-questions'
import { Elysia, t } from 'elysia'
import type { CourseHealthService } from '../../../application/editorial/course-health.service'
import type { LearningIndicatorsService } from '../../../application/editorial/learning-indicators.service'
import type { LessonQuestionService } from '../../../application/editorial/lesson-question.service'
import type { PedagogicalIndicatorsService } from '../../../application/editorial/pedagogical-indicators.service'
import type { TeachingScope } from '../../../application/editorial/teaching-scope'
import { assertInternalCaller } from '../auth'
import { editorialActor, type Headers } from './editorial.routes'

export interface LessonQuestionRoutesDeps {
  questions: LessonQuestionService
  /** A Saúde do curso (Lote 11): leitura da equipe, com o piso de privacidade. */
  health: CourseHealthService
  /** Indicadores de aprendizagem (Lote 13): só números agregados, com o piso de 10. */
  pedagogy: PedagogicalIndicatorsService
  indicators: LearningIndicatorsService
  /** O alcance do professor (Lote 16): só os cursos em que ele é autor ou revisor. */
  scope: TeachingScope
  internalToken: string | undefined
  requireAdminEnabled: boolean
}

const Uuid = t.String({ format: 'uuid' })
const UUID = new RegExp(IDENTITY_UUID_PATTERN)
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()

/**
 * Dúvidas das aulas (melhoria do admin, Lote 10): a triagem da equipe, com a mesma sessão própria
 * da Publicação. O mesmo nome de parâmetro (`:id`) em todas as rotas: o roteador recusa outro.
 */
function indicatorQuery(request: Request) {
  const params = new URL(request.url).searchParams
  if (new Set(params.keys()).size !== params.size) throw new ValidationError('Filtros repetidos.')
  return Object.fromEntries(params)
}

export function lessonQuestionRoutes(deps: LessonQuestionRoutesDeps) {
  // Todas as rotas daqui aceitam o professor (Lote 16), sempre nos cursos dele.
  const actor = (headers: Headers) =>
    editorialActor(headers, deps.requireAdminEnabled, { teaching: true })
  const lessonInScope = async (headers: Headers, lessonId: string) => {
    const who = actor(headers)
    await deps.scope.assertCourse(who, await deps.questions.courseOfLesson(lessonId))
    return who
  }
  const groupInScope = async (headers: Headers, groupId: string) => {
    const who = actor(headers)
    await deps.scope.assertCourse(who, await deps.questions.courseOfGroup(groupId))
    return who
  }
  return (
    new Elysia({ name: 'lesson-questions' })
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
        async ({ headers, query }) => {
          const scope = await deps.scope.of(actor(headers))
          // O filtro dos cursos do professor vai para a consulta, antes do teto da lista.
          return deps.questions.lessons(query.audience ?? null, scope === 'all' ? null : [...scope])
        },
        {
          query: t.Object(
            { audience: t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')])) },
            { additionalProperties: false },
          ),
        },
      )
      .get(
        '/members/admin/indicators/pedagogical/contents',
        async ({ headers, request }) => {
          const scope = await deps.scope.of(actor(headers))
          return deps.pedagogy.contents(
            indicatorQuery(request),
            scope === 'all' ? null : [...scope],
          )
        },
        {
          query: t.Object(
            { q: t.Optional(t.String({ maxLength: 120 })), selected: t.Optional(Uuid) },
            { additionalProperties: false },
          ),
        },
      )
      .get(
        '/members/admin/indicators/pedagogical',
        async ({ headers, request }) => {
          const scope = await deps.scope.of(actor(headers)),
            { excludeAccountIds, ...filters } = indicatorQuery(request)
          return deps.pedagogy.read(
            filters,
            scope === 'all' ? null : [...scope],
            scope === 'all' ? (excludeAccountIds ?? '').split(',').filter(Boolean) : [],
          )
        },
        {
          query: t.Object(
            {
              from: t.String({ maxLength: 10 }),
              to: t.String({ maxLength: 10 }),
              band: t.Optional(t.String({ maxLength: 24 })),
              bandBasis: t.Optional(t.String({ maxLength: 24 })),
              area: t.Optional(t.String({ maxLength: 40 })),
              objectiveRef: t.Optional(t.String({ maxLength: 120 })),
              difficulty: t.Optional(t.String({ maxLength: 24 })),
              tool: t.Optional(t.String({ maxLength: 24 })),
              contentId: t.Optional(Uuid),
              excludeAccountIds: t.Optional(t.String({ maxLength: 8000 })),
            },
            { additionalProperties: false },
          ),
        },
      )
      .get(
        '/members/admin/indicators/learning',
        async ({ headers, query }) => {
          const scope = await deps.scope.of(actor(headers))
          // O professor lê só o que é dos cursos dele (notas, quedas, dúvidas), e a lista de
          // contas a tirar não é dele: comparar leituras com e sem uma conta diria o que ela fez.
          if (scope !== 'all')
            return deps.indicators.read({ from: query.from, to: query.to }, [...scope])
          return deps.indicators.read(query, null)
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
        async ({ headers, params }) => {
          await deps.scope.assertCourse(actor(headers), params.id)
          return deps.health.read(params.id)
        },
        { params: t.Object({ id: Uuid }) },
      )
      .get(
        '/members/admin/lesson-questions/lessons/:id',
        async ({ headers, params, query }) => {
          await lessonInScope(headers, params.id)
          return deps.questions.detail(params.id, query)
        },
        {
          params: t.Object({ id: Uuid }),
          query: t.Object(
            {
              after: t.Optional(t.String({ minLength: 1, maxLength: 400 })),
              limit: t.Optional(t.Numeric({ minimum: 1, maximum: LESSON_QUESTION_PAGE_MAX })),
            },
            { additionalProperties: false },
          ),
        },
      )
      .post(
        '/members/admin/lesson-question-groups',
        async ({ headers, body, set }) => {
          const lessonId = (body as { lessonId?: unknown } | null)?.lessonId
          const who =
            typeof lessonId === 'string' && UUID.test(lessonId)
              ? await lessonInScope(headers, lessonId)
              : actor(headers)
          // Sem uma aula válida, o serviço recusa pelo contrato (400) antes de gravar; o professor
          // não passa sem a aula ser dele.
          if (who.role === 'professor' && typeof lessonId !== 'string')
            throw new ForbiddenError('Escolha uma aula dos seus cursos.')
          set.status = 201
          return deps.questions.create(who, body)
        },
        { body: Body },
      )
      .patch(
        '/members/admin/lesson-question-groups/:id',
        async ({ headers, params, body }) =>
          deps.questions.update(await groupInScope(headers, params.id), params.id, body),
        { params: t.Object({ id: Uuid }), body: Body },
      )
      .post(
        '/members/admin/lesson-question-groups/:id/decision',
        async ({ headers, params, body }) =>
          deps.questions.decide(await groupInScope(headers, params.id), params.id, body),
        { params: t.Object({ id: Uuid }), body: Body },
      )
      .post(
        '/members/admin/lesson-question-groups/:id/item',
        async ({ headers, params }) =>
          deps.questions.ensureItem(await groupInScope(headers, params.id), params.id),
        { params: t.Object({ id: Uuid }) },
      )
      // "Meus cursos" (Lote 16): os cursos em que a pessoa é autora ou revisora.
      .get('/members/admin/teaching/courses', ({ headers }) => deps.scope.mine(actor(headers)))
  )
}
