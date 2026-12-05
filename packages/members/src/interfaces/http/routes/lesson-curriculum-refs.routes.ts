import { Elysia, t } from 'elysia'
import type { LessonCurriculumRefsService } from '../../../application/lesson-curriculum/lesson-curriculum-refs.service'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'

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
