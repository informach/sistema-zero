import { Elysia } from 'elysia'
import type { ModerationFeedbackService } from '../../../application/moderation/feedback.service'
import type { ReportService } from '../../../application/moderation/report.service'
import { assertInternalCaller, resolveActor } from '../auth'
import { AppealBody, IdParams, ReportBody } from '../dtos'

export interface ReportRoutesDeps {
  report: ReportService
  /** Retorno da moderação e pedido de revisão (Famílias e Escolas, lote 7). */
  feedback?: ModerationFeedbackService
  internalToken?: string
}

/** Denúncia de conteúdo pelo aluno. */
export function reportRoutes(deps: ReportRoutesDeps) {
  return (
    new Elysia()
      .onBeforeHandle(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .post(
        '/hub/threads/:id/report',
        ({ headers, params, body }) =>
          deps.report.report(resolveActor(headers), 'thread', params.id, body.reason),
        { params: IdParams, body: ReportBody },
      )
      .post(
        '/hub/comments/:id/report',
        ({ headers, params, body }) =>
          deps.report.report(resolveActor(headers), 'comment', params.id, body.reason),
        { params: IdParams, body: ReportBody },
      )
      // ── Retorno da moderação para quem aprende (lote 7): só o que é do próprio ator ──
      .get('/hub/my-moderation', ({ headers }) =>
        requireFeedback().myModeration(resolveActor(headers)),
      )
      .post('/hub/my-moderation/seen', ({ headers }) =>
        requireFeedback().markSeen(resolveActor(headers)),
      )
      .post(
        '/hub/threads/:id/appeal',
        ({ headers, params, body }) =>
          requireFeedback().appeal(resolveActor(headers), 'thread', params.id, body.message),
        { params: IdParams, body: AppealBody },
      )
      .post(
        '/hub/comments/:id/appeal',
        ({ headers, params, body }) =>
          requireFeedback().appeal(resolveActor(headers), 'comment', params.id, body.message),
        { params: IdParams, body: AppealBody },
      )
  )

  function requireFeedback(): ModerationFeedbackService {
    if (!deps.feedback) throw new Error('Retorno da moderação não configurado')
    return deps.feedback
  }
}
