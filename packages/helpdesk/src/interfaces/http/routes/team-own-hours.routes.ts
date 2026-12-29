import { ForbiddenError } from '@sistemazero/core/http'
import { TEACHING_ROLES } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import { assertInternalCaller, resolveActor } from '../auth'
import type { TeamRoutesDeps } from './team.routes'

/** Autoria pode registrar horas próprias; não recebe a visão operacional da equipe. */
export function teamOwnHoursRoutes(deps: Pick<TeamRoutesDeps, 'hours' | 'internalToken'>) {
  return new Elysia()
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      const actor = resolveActor(headers)
      if (
        actor.status !== 'active' ||
        !TEACHING_ROLES.some((role) => role === actor.role) ||
        headers['x-auth-kids-context'] ||
        (headers['x-auth-account-id'] && headers['x-auth-account-id'] !== actor.userId)
      )
        throw new ForbiddenError('Sessão regular da equipe ou autoria necessária.')
    })
    .get(
      '/helpdesk/team/hours/mine',
      ({ headers, query }) => deps.hours.getMine(resolveActor(headers), query.week),
      {
        query: t.Object(
          { week: t.Optional(t.String({ maxLength: 10 })) },
          { additionalProperties: false },
        ),
      },
    )
    .put(
      '/helpdesk/team/hours/mine/:week',
      ({ headers, params, body }) => deps.hours.saveOwn(resolveActor(headers), params.week, body),
      { body: t.Unknown(), query: t.Object({}, { additionalProperties: false }) },
    )
}
