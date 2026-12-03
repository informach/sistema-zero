import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import { Elysia } from 'elysia'
import type { ModerationFeedbackService } from '../../../application/moderation/feedback.service'
import type { ReportService } from '../../../application/moderation/report.service'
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
        async ({ headers, params, body }) =>
          deps.report.report(await deps.actors.resolve(resolveActor(headers)), 'thread', params.id, body.reason),
        { params: IdParams, body: ReportBody },
      )
      .post(
        '/hub/comments/:id/report',
        async ({ headers, params, body }) =>
          deps.report.report(await deps.actors.resolve(resolveActor(headers)), 'comment', params.id, body.reason),
        { params: IdParams, body: ReportBody },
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
          requireFeedback().appeal(await deps.actors.resolve(resolveActor(headers)), 'thread', params.id, body.message),
        { params: IdParams, body: AppealBody },
      )
      .post(
        '/hub/comments/:id/appeal',
        async ({ headers, params, body }) =>
          requireFeedback().appeal(await deps.actors.resolve(resolveActor(headers)), 'comment', params.id, body.message),
        { params: IdParams, body: AppealBody },
      )
  )

  function requireFeedback(): ModerationFeedbackService {
    if (!deps.feedback) throw new Error('Retorno da moderação não configurado')
    return deps.feedback
  }
}
