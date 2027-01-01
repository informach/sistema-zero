import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { ActivityAssessmentPlanService } from '../../../application/activity-attempts/activity-assessment-plan.service'
import type { ActivityAssessmentResultsService } from '../../../application/activity-attempts/activity-assessment-results.service'
import type {
  ActivityAttemptService,
  ActivityLearnerInput,
} from '../../../application/activity-attempts/activity-attempt.service'
import type { ActivityMeasurementService } from '../../../application/activity-attempts/activity-measurement.service'
import type { RealizadorSummaryService } from '../../../application/activity-attempts/realizador-summary.service'
import type { ActivityLearnerService } from '../../../application/activity-library/activity-learner.service'
import type { JourneyExecutionService } from '../../../application/journey-executions/journey-execution.service'
import type { SharedLearningService } from '../../../application/shared-learning/shared-learning.service'
import { ActivityAttemptError } from '../../../domain/activity-attempts/attempt'
import { ActivityAccessDeniedError } from '../../../domain/activity-library/errors'
import { assertInternalCaller, resolveUserId } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { resolveParentActor } from '../parent-actor'
import { activityLibraryActor } from './activity-library.routes'

export interface ActivityPlayerRoutesDeps {
  attempts: ActivityAttemptService
  /** Medição agregada do Jogo de Treino (sem perfil): a criança grava, a equipe lê. */
  measurements: ActivityMeasurementService
  /** O plano da prova do Arquiteto (estratégia, meta e mostrar o processo): a criança grava. */
  assessmentPlans?: Pick<ActivityAssessmentPlanService, 'read' | 'write'>
  /** O Simulado do Realizador: o resumo da pessoa, os links e a sondagem (19/12/2026). */
  realizador?: Pick<
    RealizadorSummaryService,
    'own' | 'links' | 'createLink' | 'revokeLink' | 'shared' | 'placement' | 'savePlacement'
  >
  /** Resultado agregado do simulado (sem perfil nem tentativa): só a equipe lê. */
  assessmentResults: Pick<ActivityAssessmentResultsService, 'report'>
  /** Ficha da atividade (P1-10), com a decisão de acesso por pedido. */
  reader: Pick<ActivityLearnerService, 'read'>
  journeys: JourneyExecutionService
  shared: SharedLearningService
  learnerSubject: LearnerSubjectFactory
  internalToken: string | undefined
}

type Headers = Record<string, string | undefined>
const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()
const Sha = t.String({ pattern: '^[0-9a-f]{64}$' })

export function learnerInput(
  headers: Headers,
  subject: LearnerSubjectFactory,
): ActivityLearnerInput {
  return {
    subject: subject(headers),
    actor: {
      userId: resolveUserId(headers),
      ownStudy:
        headers['x-auth-kids-context'] === 'student' &&
        headers['x-auth-impersonator-id'] === undefined &&
        headers['x-auth-impersonation-mode'] === undefined,
      sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
    },
  }
}

/** Dois perfis para as opções da dupla: `?profileIds=a,b`. */
function pairOf(value: string | undefined) {
  const ids = (value ?? '').split(',').filter(Boolean)
  if (ids.length !== 2 || ids.some((id) => !/^[0-9a-f-]{36}$/i.test(id)))
    throw new ValidationError('Escolha duas crianças.')
  return ids
}

function sharedPageQuery(request: Request) {
  const params = new URL(request.url).searchParams
  for (const key of params.keys())
    if (params.getAll(key).length !== 1) throw new ValidationError('Página inválida.')
  return Object.fromEntries(params)
}

/**
 * P1-11: player de atividades (criança), dupla (responsável e criança) e execução da Jornada.
 * Identidade só dos cabeçalhos confiáveis da borda; o corpo nunca informa perfil, família,
 * licença aceita sem conferência, resultado ou autoria.
 */
export function activityPlayerRoutes(deps: ActivityPlayerRoutesDeps) {
  const learner = (headers: Headers) => learnerInput(headers, deps.learnerSubject)
  return (
    new Elysia({ name: 'activity-player' })
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      })
      // ── Bibliotecas e fichas ──────────────────────────────────────────────────────────
      .get('/members/activity-libraries', ({ headers, query }) =>
        deps.attempts.libraries(learner(headers), query),
      )
      .get(
        '/members/activity-libraries/:libraryId/activities',
        ({ headers, params, query }) =>
          deps.attempts.activities(learner(headers), params.libraryId, query),
        { params: t.Object({ libraryId: Uuid }) },
      )
      .get(
        '/members/activity-libraries/:libraryId/progress',
        ({ headers, params }) => deps.attempts.libraryProgress(learner(headers), params.libraryId),
        { params: t.Object({ libraryId: Uuid }) },
      )
      .get(
        '/members/activity-libraries/:libraryId/access',
        ({ headers, params }) => deps.attempts.libraryAccess(learner(headers), params.libraryId),
        { params: t.Object({ libraryId: Uuid }) },
      )
      .get(
        '/members/activities/:activityId/revisions/:revisionId',
        async ({ headers, params, query }) => {
          const input = learner(headers)
          const who = await deps.attempts.learner(input)
          const revision = await deps.reader.read(
            who.actor,
            params.revisionId,
            query.variantId ?? null,
            (id) => deps.attempts.supplementalLibraryKey(who, id),
            query.withAccess
              ? {
                  activityId: params.activityId,
                  start: async (libraryId) => {
                    try {
                      return await deps.attempts.libraryAccess(input, libraryId)
                    } catch (error) {
                      if (
                        error instanceof ActivityAccessDeniedError ||
                        (error instanceof ActivityAttemptError &&
                          error.code === 'ATTEMPT_NOT_FOUND')
                      )
                        return null
                      throw error
                    }
                  },
                }
              : undefined,
          )
          if (revision.activityId !== params.activityId)
            throw new ValidationError('Atividade e versão não combinam.')
          who.assertCurrent()
          return revision
        },
        {
          params: t.Object({ activityId: Uuid, revisionId: Uuid }),
          query: t.Object(
            { variantId: t.Optional(Uuid), withAccess: t.Optional(t.Literal('true')) },
            { additionalProperties: false },
          ),
        },
      )
      // ── Tentativas ────────────────────────────────────────────────────────────────────
      .get(
        '/members/activity-attempts',
        ({ headers, query }) => {
          if (!query.history) return deps.attempts.list(learner(headers), query.activityId)
          if (!query.activityId) throw new ValidationError('Escolha uma atividade.')
          return deps.attempts.history(learner(headers), query.activityId)
        },
        {
          query: t.Object(
            { activityId: t.Optional(Uuid), history: t.Optional(t.Literal('true')) },
            { additionalProperties: false },
          ),
        },
      )
      .post(
        '/members/activity-attempts',
        ({ headers, body }) => deps.attempts.start(learner(headers), body),
        { body: Body },
      )
      .get(
        '/members/activity-attempts/:attemptId',
        ({ headers, params }) => deps.attempts.get(learner(headers), params.attemptId),
        { params: t.Object({ attemptId: Uuid }) },
      )
      .post(
        '/members/activity-attempts/:attemptId/:action',
        ({ headers, params, body, request, set }) => {
          const input = learner(headers)
          switch (params.action) {
            case 'pause':
              return deps.attempts.pause(input, params.attemptId, body)
            case 'resume':
              return deps.attempts.resume(input, params.attemptId, body)
            case 'restarts':
              return deps.attempts.restart(input, params.attemptId, body)
            case 'variant-successors':
              return deps.attempts.variantSuccessor(input, params.attemptId, body)
            case 'verifications':
              return deps.attempts.verify(input, params.attemptId, body, request.signal)
            case 'participation-records':
              return deps.attempts.recordParticipation(input, params.attemptId, body)
            case 'interactions':
              return deps.attempts.recordInteraction(input, params.attemptId, body)
            case 'complete':
              return deps.attempts.complete(input, params.attemptId, body)
            case 'measurements':
              return deps.measurements.record(input, params.attemptId, body, request.signal)
            case 'assessment-plan':
              if (!deps.assessmentPlans) throw new ValidationError('Ação desconhecida.')
              return deps.assessmentPlans.write(input, params.attemptId, body)
            case 'share-links':
              if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
              set.status = 201
              return deps.realizador.createLink(
                input,
                params.attemptId,
                body,
                headers['x-auth-profile-name'],
              )
            default:
              throw new ValidationError('Ação desconhecida.')
          }
        },
        {
          params: t.Object({
            attemptId: Uuid,
            action: t.Union([
              t.Literal('pause'),
              t.Literal('resume'),
              t.Literal('restarts'),
              t.Literal('variant-successors'),
              t.Literal('verifications'),
              t.Literal('participation-records'),
              t.Literal('interactions'),
              t.Literal('complete'),
              t.Literal('measurements'),
              t.Literal('assessment-plan'),
              t.Literal('share-links'),
            ]),
          }),
          body: Body,
        },
      )
      // ── O Simulado do Realizador: o resumo é só da pessoa ─────────────────────────────────
      .get(
        '/members/activity-attempts/:attemptId/summary',
        ({ headers, params }) => {
          if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
          return deps.realizador.own(learner(headers), params.attemptId)
        },
        { params: t.Object({ attemptId: Uuid }) },
      )
      .get(
        '/members/activity-attempts/:attemptId/share-links',
        ({ headers, params }) => {
          if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
          return deps.realizador.links(learner(headers), params.attemptId)
        },
        { params: t.Object({ attemptId: Uuid }) },
      )
      .delete(
        '/members/activity-attempts/:attemptId/share-links/:linkId',
        async ({ headers, params, set }) => {
          if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
          await deps.realizador.revokeLink(learner(headers), params.attemptId, params.linkId)
          set.status = 204
        },
        { params: t.Object({ attemptId: Uuid, linkId: Uuid }) },
      )
      // A página pública do link: sem sessão; o token vai no corpo (nunca no caminho, que vai
      // para o log), e a resposta é a mesma (404) para token ruim, vencido ou desfeito.
      .post(
        '/members/public/assessment-shares/lookup',
        ({ body }) => {
          if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
          const token = (body as { token?: unknown } | null)?.token
          return deps.realizador.shared(typeof token === 'string' ? token : '')
        },
        { body: Body },
      )
      .get('/members/realizador/placement', ({ headers }) => {
        if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
        return deps.realizador.placement(learner(headers))
      })
      .put(
        '/members/realizador/placement',
        ({ headers, body }) => {
          if (!deps.realizador) throw new ValidationError('Ação desconhecida.')
          return deps.realizador.savePlacement(learner(headers), body)
        },
        { body: Body },
      )
      .get(
        '/members/activity-attempts/:attemptId/assessment-plan',
        ({ headers, params }) => {
          if (!deps.assessmentPlans) throw new ValidationError('Ação desconhecida.')
          return deps.assessmentPlans.read(learner(headers), params.attemptId)
        },
        { params: t.Object({ attemptId: Uuid }) },
      )
      .get(
        '/members/activity-attempts/:attemptId/projects/:stepId',
        ({ headers, params }) =>
          deps.attempts.projectSource(learner(headers), params.attemptId, params.stepId),
        { params: t.Object({ attemptId: Uuid, stepId: Uuid }) },
      )
      .get(
        '/members/activity-attempts/:attemptId/projects/:stepId/key/:sha256',
        ({ headers, params }) =>
          deps.attempts.projectKey(
            learner(headers),
            params.attemptId,
            params.stepId,
            params.sha256,
          ),
        { params: t.Object({ attemptId: Uuid, stepId: Uuid, sha256: Sha }) },
      )
      .post(
        '/members/activity-attempts/:attemptId/projects/:stepId',
        ({ headers, params, body }) =>
          deps.attempts.commitProject(learner(headers), params.attemptId, params.stepId, body),
        { params: t.Object({ attemptId: Uuid, stepId: Uuid }), body: Body },
      )
      .get(
        '/members/activity-attempts/:attemptId/materials/:materialId',
        ({ headers, params }) =>
          deps.attempts.material(learner(headers), params.attemptId, params.materialId),
        {
          params: t.Object({
            attemptId: Uuid,
            materialId: t.String({ minLength: 1, maxLength: 200, pattern: '^\\S+$' }),
          }),
        },
      )
      // ── Medição agregada (equipe) ─────────────────────────────────────────────────────
      .get(
        '/members/admin/library-activities/:activityId/measurements',
        ({ headers, params }) => {
          activityLibraryActor(headers, 'read')
          return deps.measurements.report(params.activityId)
        },
        { params: t.Object({ activityId: Uuid }) },
      )
      .get(
        '/members/admin/library-activities/:activityId/assessment-results',
        ({ headers, params }) => {
          activityLibraryActor(headers, 'read')
          return deps.assessmentResults.report(params.activityId)
        },
        { params: t.Object({ activityId: Uuid }) },
      )
      // ── Jornada ───────────────────────────────────────────────────────────────────────
      .post(
        '/members/journey-executions',
        ({ headers, body }) => deps.journeys.resolve(learner(headers), body),
        { body: Body },
      )
      .get(
        '/members/journey-executions/:executionId',
        ({ headers, params }) => deps.journeys.get(learner(headers), params.executionId),
        { params: t.Object({ executionId: Uuid }) },
      )
      // ── Dupla: criança ────────────────────────────────────────────────────────────────
      .get('/members/shared-learning-sessions/mine', ({ headers, request }) =>
        deps.shared.mine(learner(headers), sharedPageQuery(request)),
      )
      .post(
        '/members/shared-learning-sessions/:sessionId/join',
        ({ headers, params, body }) => deps.shared.join(learner(headers), params.sessionId, body),
        { params: t.Object({ sessionId: Uuid }), body: Body },
      )
      // ── Dupla: responsável ────────────────────────────────────────────────────────────
      .get(
        '/members/parents/shared-learning-options',
        ({ headers, query }) =>
          deps.shared.options(
            resolveParentActor(headers),
            pairOf(query.profileIds),
            {
              ...(query.after === undefined ? {} : { after: query.after }),
              ...(query.limit === undefined ? {} : { limit: query.limit }),
              ...(query.libraryId === undefined ? {} : { libraryId: query.libraryId }),
            },
            headers['x-auth-session-expires-at'],
          ),
        {
          query: t.Object(
            {
              profileIds: t.String(),
              after: t.Optional(t.String({ maxLength: 600 })),
              limit: t.Optional(t.String()),
              libraryId: t.Optional(Uuid),
            },
            { additionalProperties: false },
          ),
        },
      )
      .post(
        '/members/parents/shared-learning-sessions',
        ({ headers, body }) =>
          deps.shared.create(
            resolveParentActor(headers),
            body,
            headers['x-auth-session-expires-at'],
          ),
        { body: Body },
      )
      .post(
        '/members/parents/shared-learning-sessions/:sessionId/participants/:profileId/withdraw',
        ({ headers, params, body }) =>
          deps.shared.withdraw(
            resolveParentActor(headers),
            params.sessionId,
            params.profileId,
            body,
            headers['x-auth-session-expires-at'],
          ),
        { params: t.Object({ sessionId: Uuid, profileId: Uuid }), body: Body },
      )
      .get(
        '/members/parents/children/:profileId/shared-learning-sessions',
        ({ headers, params, request }) =>
          deps.shared.listForGuardian(
            resolveParentActor(headers),
            params.profileId,
            headers['x-auth-session-expires-at'],
            sharedPageQuery(request),
          ),
        { params: t.Object({ profileId: Uuid }) },
      )
  )
}
