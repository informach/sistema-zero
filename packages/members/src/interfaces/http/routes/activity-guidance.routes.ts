import { UnauthorizedError } from '@sistemazero/core/http'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { ActivityGuidanceService } from '../../../application/activity-guidance/activity-guidance.service'
import { assertInternalCaller } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { resolveParentActor } from '../parent-actor'
import { learnerInput } from './activity-player.routes'

export interface ActivityGuidanceRoutesDeps {
  guidance: ActivityGuidanceService
  learnerSubject: LearnerSubjectFactory
  internalToken: string | undefined
}

type Headers = Record<string, string | undefined>
const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()
const child = '/members/parents/children/:profileId'

/**
 * Bibliotecas de atividades no Família (Etapa 3): catálogo da criança, guia de mediação e
 * sugestões do responsável; o "Para fazer" da criança. Identidade só dos cabeçalhos confiáveis
 * da borda; o perfil vem da rota e é conferido no Auth.
 */
export function activityGuidanceRoutes(deps: ActivityGuidanceRoutesDeps) {
  const expires = (headers: Headers) => headers[SESSION_EXPIRATION_HEADER]
  return new Elysia({ name: 'activity-guidance' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get(
      `${child}/activity-libraries`,
      ({ headers, params, query }) =>
        deps.guidance.catalogue(
          resolveParentActor(headers),
          params.profileId,
          {
            ...(query.after === undefined ? {} : { after: query.after }),
            ...(query.limit === undefined ? {} : { limit: query.limit }),
            ...(query.libraryId === undefined ? {} : { libraryId: query.libraryId }),
          },
          expires(headers),
        ),
      {
        params: t.Object({ profileId: Uuid }),
        query: t.Object(
          {
            after: t.Optional(t.String({ maxLength: 600 })),
            limit: t.Optional(t.String()),
            libraryId: t.Optional(Uuid),
          },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      `${child}/activity-libraries/:libraryId/activities/:activityId/guide`,
      ({ headers, params }) =>
        deps.guidance.guide(
          resolveParentActor(headers),
          params.profileId,
          params.libraryId,
          params.activityId,
          expires(headers),
        ),
      { params: t.Object({ profileId: Uuid, libraryId: Uuid, activityId: Uuid }) },
    )
    .get(
      `${child}/activity-suggestions`,
      ({ headers, params }) =>
        deps.guidance.listForGuardian(resolveParentActor(headers), params.profileId),
      { params: t.Object({ profileId: Uuid }) },
    )
    .post(
      `${child}/activity-suggestions`,
      ({ headers, params, body }) =>
        deps.guidance.suggest(
          resolveParentActor(headers),
          params.profileId,
          body,
          expires(headers),
        ),
      { params: t.Object({ profileId: Uuid }), body: Body },
    )
    .post(
      `${child}/activity-suggestions/:suggestionId/withdraw`,
      ({ headers, params, body }) =>
        deps.guidance.withdraw(
          resolveParentActor(headers),
          params.profileId,
          params.suggestionId,
          body,
          expires(headers),
        ),
      { params: t.Object({ profileId: Uuid, suggestionId: Uuid }), body: Body },
    )
    .get('/members/activity-suggestions/mine', ({ headers }) =>
      deps.guidance.mine(learnerInput(headers, deps.learnerSubject)),
    )
}
