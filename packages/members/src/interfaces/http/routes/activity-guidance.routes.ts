import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { ActivityDemoService } from '../../../application/activity-guidance/activity-demo.service'
import type { ActivityGuidanceService } from '../../../application/activity-guidance/activity-guidance.service'
import { assertInternalCaller } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { resolveParentActor } from '../parent-actor'
import { learnerInput } from './activity-player.routes'

export interface ActivityGuidanceRoutesDeps {
  guidance: ActivityGuidanceService
  demos: ActivityDemoService
  learnerSubject: LearnerSubjectFactory
  internalToken: string | undefined
}

type Headers = Record<string, string | undefined>
const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()
const Sha = t.String({ pattern: '^[0-9a-f]{64}$' })
const MaterialId = t.String({ minLength: 1, maxLength: 200, pattern: '^\\S+$' })
const PageQuery = t.Object(
  {
    after: t.Optional(t.String({ maxLength: 600 })),
    limit: t.Optional(t.String()),
  },
  { additionalProperties: false },
)
const child = '/members/parents/children/:profileId'
const demo = `${child}/activity-demos/:demoId`

/** Keep raw keys strict even when framework normalization strips additional properties. */
function suggestionPageQuery(request: Request) {
  const params = new URL(request.url).searchParams
  for (const key of params.keys())
    if (params.getAll(key).length !== 1)
      throw new ValidationError('Página inválida. Abra a lista novamente.')
  return Object.fromEntries(params)
}

/**
 * Bibliotecas de atividades no Família (Etapa 3): catálogo da criança, guia de mediação,
 * sugestões e "Experimentar como adulto" do responsável; o "Para fazer" da criança. Identidade só dos cabeçalhos confiáveis
 * da borda; o perfil vem da rota e é conferido no Auth.
 */
export function activityGuidanceRoutes(deps: ActivityGuidanceRoutesDeps) {
  const expires = (headers: Headers) => headers[SESSION_EXPIRATION_HEADER]
  const context = (headers: Headers, profileId: string) => ({
    actor: resolveParentActor(headers),
    profileId,
    sessionExpiresAt: expires(headers),
  })
  return (
    new Elysia({ name: 'activity-guidance' })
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
              // O filtro pela faixa (U2): o serviço confere a faixa, o modo e a biblioteca.
              ...(query.band === undefined ? {} : { band: query.band }),
              ...(query.bandMode === undefined ? {} : { bandMode: query.bandMode }),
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
              band: t.Optional(t.String({ maxLength: 20 })),
              bandMode: t.Optional(t.String({ maxLength: 20 })),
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
        ({ headers, params, request }) =>
          deps.guidance.listForGuardian(
            resolveParentActor(headers),
            params.profileId,
            expires(headers),
            suggestionPageQuery(request),
          ),
        { params: t.Object({ profileId: Uuid }), query: PageQuery },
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
      // ── Experimentar como adulto ─────────────────────────────────────────────────────────
      .post(
        `${child}/activity-demos`,
        ({ headers, params, body, request }) =>
          deps.demos.open(context(headers, params.profileId), body, request.signal),
        { params: t.Object({ profileId: Uuid }), body: Body },
      )
      .get(
        `${child}/activity-demos`,
        ({ headers, params, request }) => {
          const input = context(headers, params.profileId)
          const query = suggestionPageQuery(request)
          if ('resume' in query) return deps.demos.resume(input, query, request.signal)
          return deps.demos.list(input, query)
        },
        {
          params: t.Object({ profileId: Uuid }),
          query: t.Union([
            PageQuery,
            t.Object(
              { resume: Uuid, variantId: t.Optional(Uuid) },
              { additionalProperties: false },
            ),
          ]),
        },
      )
      .get(
        demo,
        ({ headers, params }) => deps.demos.get(context(headers, params.profileId), params.demoId),
        { params: t.Object({ profileId: Uuid, demoId: Uuid }) },
      )
      .get(
        `${demo}/projects/:stepId`,
        ({ headers, params }) =>
          deps.demos.projectSource(
            context(headers, params.profileId),
            params.demoId,
            params.stepId,
          ),
        { params: t.Object({ profileId: Uuid, demoId: Uuid, stepId: Uuid }) },
      )
      .get(
        `${demo}/projects/:stepId/key/:sha256`,
        ({ headers, params }) =>
          deps.demos.projectKey(
            context(headers, params.profileId),
            params.demoId,
            params.stepId,
            params.sha256,
          ),
        { params: t.Object({ profileId: Uuid, demoId: Uuid, stepId: Uuid, sha256: Sha }) },
      )
      .post(
        `${demo}/projects/:stepId`,
        ({ headers, params, body }) =>
          deps.demos.commitProject(
            context(headers, params.profileId),
            params.demoId,
            params.stepId,
            body,
          ),
        { params: t.Object({ profileId: Uuid, demoId: Uuid, stepId: Uuid }), body: Body },
      )
      .get(
        `${demo}/materials/:materialId`,
        ({ headers, params }) =>
          deps.demos.material(context(headers, params.profileId), params.demoId, params.materialId),
        { params: t.Object({ profileId: Uuid, demoId: Uuid, materialId: MaterialId }) },
      )
      .get(
        '/members/activity-suggestions/mine',
        ({ headers, request }) =>
          deps.guidance.mine(
            learnerInput(headers, deps.learnerSubject),
            suggestionPageQuery(request),
          ),
        { query: PageQuery },
      )
  )
}
