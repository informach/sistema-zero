import { UnauthorizedError } from '@sistemazero/core/http'
import { parseInstitutionLinksHeader } from '@sistemazero/core/institutions'
import {
  learningDeliveryAccountActor,
  learningDeliverySubject,
} from '@sistemazero/core/learning-identity'
import { ProtectedHubTargetRequestSchema } from '@sistemazero/helpdesk-contracts/protected-reports'
import { Elysia } from 'elysia'
import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import type { ModerationFeedbackService } from '../../../application/moderation/feedback.service'
import type { ReportService } from '../../../application/moderation/report.service'
import { ProtectedReportUnavailableError } from '../../../domain/protected-report-errors'
import { assertInternalCaller, resolveActor } from '../auth'
import { AppealBody, IdParams, ReportBody } from '../dtos'

export interface ReportRoutesDeps {
  actors: ResolveHubGeneralActorService
  report: ReportService
  /** Retorno da moderação e pedido de revisão (Famílias e Escolas, lote 7). */
  feedback?: ModerationFeedbackService
  internalToken?: string
}

/** Denúncia de conteúdo pelo aluno. */
export function reportRoutes(deps: ReportRoutesDeps) {
  return (
    new Elysia()
      .onBeforeHandle(async ({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .post(
        '/hub/threads/:id/report',
        () => {
          throw new ProtectedReportUnavailableError()
        },
        { params: IdParams, body: ReportBody },
      )
      .post(
        '/hub/comments/:id/report',
        () => {
          throw new ProtectedReportUnavailableError()
        },
        { params: IdParams, body: ReportBody },
      )
      .post(
        '/hub/internal/protected-report-target',
        async ({ headers, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (
            headers['x-consumer-id'] !== 'helpdesk' ||
            headers.authorization ||
            Object.keys(headers).some((name) => name.startsWith('x-auth-'))
          )
            throw new UnauthorizedError('Use a fonte privada do canal protegido.')
          const input = ProtectedHubTargetRequestSchema.parse(body),
            a = input.actor
          const subject = learningDeliverySubject(a),
            principal = learningDeliveryAccountActor(a)
          const actor = await deps.actors.resolve({
            learningActor: a,
            kidsContext: a.kind === 'learner_profile',
            userId: subject.kind === 'adult_account' ? subject.accountId : subject.profileId,
            accountId: principal.userId,
            displayName: '',
            profilePublic: false,
            role: undefined,
            status: undefined,
            privileged: false,
            institutions: parseInstitutionLinksHeader(input.institutionClaims),
          })
          return deps.report.source(actor, input)
        },
        { body: ProtectedHubTargetRequestSchema.unwrap() },
      )
      // ── Retorno da moderação para quem aprende (lote 7): só o que é do próprio ator ──
      .get('/hub/my-moderation', async ({ headers }) =>
        requireFeedback().myModeration(await deps.actors.resolve(resolveActor(headers))),
      )
      .post('/hub/my-moderation/seen', async ({ headers }) =>
        requireFeedback().markSeen(await deps.actors.resolve(resolveActor(headers))),
      )
      .post(
        '/hub/threads/:id/appeal',
        async ({ headers, params, body }) =>
          requireFeedback().appeal(
            await deps.actors.resolve(resolveActor(headers)),
            'thread',
            params.id,
            body.message,
          ),
        { params: IdParams, body: AppealBody },
      )
      .post(
        '/hub/comments/:id/appeal',
        async ({ headers, params, body }) =>
          requireFeedback().appeal(
            await deps.actors.resolve(resolveActor(headers)),
            'comment',
            params.id,
            body.message,
          ),
        { params: IdParams, body: AppealBody },
      )
  )

  function requireFeedback(): ModerationFeedbackService {
    if (!deps.feedback) throw new Error('Retorno da moderação não configurado')
    return deps.feedback
  }
}
