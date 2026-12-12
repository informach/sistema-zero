import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { HubShowcaseCursorSchema } from '@sistemazero/core/hub-subject-report'
import { Elysia, t } from 'elysia'
import type { GetGuardianCourseProgressService } from '../../../application/guardians/get-guardian-course-progress.service'
import type { GetGuardianDashboardService } from '../../../application/guardians/get-guardian-dashboard.service'
import type { GetGuardianGamesService } from '../../../application/guardians/get-guardian-games.service'
import type { GetGuardianLessonNotesService } from '../../../application/guardians/get-guardian-lesson-notes.service'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { assertInternalCaller } from '../auth'
import { resolveParentActor } from '../parent-actor'

/** Reporting is independent of purchase, creator login and the child's Study session. */
export function guardianProgressRoutes(deps: {
  service: Pick<GetGuardianCourseProgressService, 'execute'> | undefined
  dashboard?: Pick<GetGuardianDashboardService, 'execute'>
  games?: Pick<GetGuardianGamesService, 'execute'>
  /** "O que contou nas aulas": os registros recentes do que a criança escreveu ou falou na aula. */
  lessonNotes?: Pick<GetGuardianLessonNotesService, 'execute' | 'drawings' | 'investigations'>
  internalToken: string | undefined
}) {
  return (
    new Elysia()
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      })
      .get(
        '/members/parents/children/:profileId/games',
        ({ headers, params, query, request }) => {
          if (
            [...new URL(request.url).searchParams.keys()].some(
              (key) => !['afterAt', 'afterId'].includes(key),
            ) ||
            Boolean(query.afterAt) !== Boolean(query.afterId)
          )
            throw new ValidationError('Cursor dos jogos inválido.')
          if (!deps.games) throw new ParentAuthorityUnavailableError()
          const after =
            query.afterAt && query.afterId
              ? HubShowcaseCursorSchema.parse({ createdAt: query.afterAt, id: query.afterId })
              : null
          return deps.games.execute(resolveParentActor(headers), params.profileId, { after })
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object(
            { afterAt: t.Optional(t.String()), afterId: t.Optional(t.String({ format: 'uuid' })) },
            { additionalProperties: false },
          ),
        },
      )
      .get(
        '/members/parents/children/:profileId/lesson-notes',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta dos registros não aceita filtros.')
          if (!deps.lessonNotes) throw new ParentAuthorityUnavailableError()
          return deps.lessonNotes.execute(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/lesson-drawings',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta dos desenhos não aceita filtros.')
          if (!deps.lessonNotes) throw new ParentAuthorityUnavailableError()
          return deps.lessonNotes.drawings(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      // O diário de testes do Inventor (11/12/2026): os testes recentes, com a aula e a parte.
      .get(
        '/members/parents/children/:profileId/investigations',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta dos testes não aceita filtros.')
          if (!deps.lessonNotes) throw new ParentAuthorityUnavailableError()
          return deps.lessonNotes.investigations(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/dashboard',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta de progresso não aceita filtros adicionais.')
          if (!deps.dashboard) throw new ParentAuthorityUnavailableError()
          return deps.dashboard.execute(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/courses/:courseId/progress',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta de progresso não aceita filtros adicionais.')
          if (!deps.service) throw new ParentAuthorityUnavailableError()
          return deps.service.execute(actor, params.profileId, params.courseId)
        },
        {
          params: t.Object({
            profileId: t.String({ format: 'uuid' }),
            courseId: t.String({ format: 'uuid' }),
          }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
  )
}
