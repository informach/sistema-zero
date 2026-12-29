import { Elysia, t } from 'elysia'
import type { LessonCurriculumRefsService } from '../../../application/lesson-curriculum/lesson-curriculum-refs.service'
import type {
  LessonCourseMarks,
  SchoolTeachingService,
} from '../../../application/school-teaching/school-teaching.service'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'
import { assertSchoolStaffSession } from './school-teaching.routes'

export interface LessonCurriculumRefsRoutesDeps {
  service: Pick<LessonCurriculumRefsService, 'list' | 'replace'>
  requireAdminEnabled: boolean
  internalToken?: string
}

const Params = t.Object({ id: t.String({ format: 'uuid' }) })

/**
 * E6 (Sistema Zero Escola): as referências da BNCC da aula no editor de curso do Admin. Mesmo gating
 * da autoria (`requireAdmin` + token interno; o papel real é conferido na borda).
 *
 * - `GET /members/admin/lessons/:id/curriculum-refs`: a lista na ordem da aula.
 * - `PUT /members/admin/lessons/:id/curriculum-refs` `{refs: [{code, text}]}`: troca a lista inteira
 *   (até 20; 400 `LESSON_CURRICULUM_REFS_INVALID` com a frase do problema).
 */
export function lessonCurriculumRefsRoutes(deps: LessonCurriculumRefsRoutesDeps) {
  const guard = (headers: Record<string, string | undefined>) =>
    requireAdmin(headers, deps.requireAdminEnabled)
  return new Elysia({ prefix: '/members/admin/lessons' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:id/curriculum-refs',
      ({ headers, params }) => {
        guard(headers)
        return deps.service.list(params.id.toLowerCase())
      },
      { params: Params },
    )
    .put(
      '/:id/curriculum-refs',
      ({ headers, params, body }) => {
        guard(headers)
        return deps.service.replace(params.id.toLowerCase(), body.refs, resolveUserId(headers))
      },
      {
        params: Params,
        // A forma de cada item é conferida pela régua do core (a frase vai para o Admin).
        body: t.Object(
          { refs: t.Array(t.Unknown(), { maxItems: 50 }) },
          { additionalProperties: false },
        ),
      },
    )
}

/** Até quantas aulas cabem num pedido do relatório da escola (uma turma no período). */
export const SCHOOL_CURRICULUM_REFS_MAX_LESSONS = 60

export interface SchoolCurriculumRefsRoutesDeps {
  service: Pick<LessonCurriculumRefsService, 'listForSchool'>
  /**
   * Trilhas por faixa (U3): as marcações do curso de cada aula (a BNCC do curso e as competências
   * socioemocionais). Sem ela, só as referências da aula e nenhuma competência.
   */
  courseMarks?: Pick<SchoolTeachingService, 'lessonCourseMarks'>
  internalToken?: string
}

/**
 * A2 (Sistema Zero Escola, G12 Relatórios): a equipe da escola lê as referências da BNCC das aulas
 * que atribuiu, no app Escola.
 *
 * - `POST /members/school/curriculum-refs` `{lessonIds}` (até 60 aulas): `{lessons: [{lessonId,
 *   refs, socioSkills}]}` (trilhas por faixa, U3: a BNCC da aula e a do curso, sem repetir, e as
 *   competências socioemocionais do curso). Só a sessão do app Escola com vínculo de equipe com uma escola (os cabeçalhos que só a
 *   borda injeta, `x-auth-app` e `x-auth-institutions`); a sessão de perfil, a do Kids e a de outro
 *   app recebem 403. É conteúdo de autoria da equipe do Sistema Zero, igual para todas as escolas.
 *   Revisão da A2: a sessão de suporte (`x-auth-impersonator-id` ou o modo de impersonação) também
 *   recebe 403, como na prévia da equipe (`resolveKidsStaffPreviewActor`).
 */
export function schoolCurriculumRefsRoutes(deps: SchoolCurriculumRefsRoutesDeps) {
  return new Elysia({ prefix: '/members/school' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/curriculum-refs',
      async ({ headers, body }) => {
        // A3: a mesma régua das leituras de quem dá aula (`school-teaching.routes.ts`).
        assertSchoolStaffSession(headers)
        const [own, course] = await Promise.all([
          deps.service.listForSchool(body.lessonIds),
          deps.courseMarks?.lessonCourseMarks(body.lessonIds) ??
            new Map<string, LessonCourseMarks>(),
        ])
        // A BNCC da aula primeiro, depois a do curso que ela ainda não tem (sem repetir o código).
        return {
          lessons: own.lessons.map((lesson) => {
            const marks = course.get(lesson.lessonId)
            const codes = new Set(lesson.refs.map((ref) => ref.code))
            const extra = (marks?.refs ?? []).filter((ref) => !codes.has(ref.code))
            return {
              lessonId: lesson.lessonId,
              refs: [
                ...lesson.refs,
                ...extra.map((ref, index) => ({ ...ref, position: lesson.refs.length + index })),
              ],
              socioSkills: marks?.socioSkills ?? [],
            }
          }),
        }
      },
      {
        body: t.Object(
          {
            lessonIds: t.Array(t.String({ format: 'uuid' }), {
              minItems: 1,
              maxItems: SCHOOL_CURRICULUM_REFS_MAX_LESSONS,
            }),
          },
          { additionalProperties: false },
        ),
      },
    )
}
