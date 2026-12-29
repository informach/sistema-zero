import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { GuardianHelpService } from '../../../application/support-routing/guardian-help.service'
import type {
  HelpLearnerInput,
  HelpRequestService,
} from '../../../application/support-routing/help-request.service'
import type { HelpRoutingStaffService } from '../../../application/support-routing/help-routing-staff.service'
import {
  assertInternalCaller,
  isPrivilegedActor,
  requireAdmin,
  resolveAccountId,
  resolveUserId,
} from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { resolveParentActor } from '../parent-actor'
import { staffConversationActor } from './canonical-conversation.routes'

export interface SupportRoutingRoutesDeps {
  helpRequests: HelpRequestService
  guardianHelp: GuardianHelpService
  helpRoutingStaff: HelpRoutingStaffService
  learnerSubject: LearnerSubjectFactory
  internalToken: string | undefined
  requireAdminEnabled: boolean
}

type Headers = Record<string, string | undefined>
const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()

/**
 * Entrada da criança: identidade dos cabeçalhos confiáveis da borda. Os vínculos são lidos no Auth.
 * O corpo nunca informa perfil, família, dono ou destino.
 */
function learnerInput(headers: Headers, subject: LearnerSubjectFactory): HelpLearnerInput {
  return {
    subject: subject(headers),
    actor: {
      userId: resolveUserId(headers),
      accountId: resolveAccountId(headers),
      privileged: isPrivilegedActor(headers),
    },
  }
}

function pageOf(value: string | undefined) {
  if (value === undefined) return 0
  if (!/^\d{1,4}$/.test(value)) throw new ValidationError('Página inválida.')
  return Number(value)
}

/** P1-14: "Preciso de ajuda" da criança, leitura do responsável e visão da equipe. */
export function supportRoutingRoutes(deps: SupportRoutingRoutesDeps) {
  return (
    new Elysia({ name: 'support-routing' })
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      })
      .post(
        '/members/help-requests',
        ({ headers, body }) =>
          deps.helpRequests.request({
            ...learnerInput(headers, deps.learnerSubject),
            command: body,
          }),
        { body: Body },
      )
      .get('/members/help-requests', ({ headers }) =>
        deps.helpRequests.listOwn(learnerInput(headers, deps.learnerSubject)),
      )
      .post(
        '/members/help-requests/:requestId/retry',
        ({ headers, params, body }) =>
          deps.helpRequests.retry({
            ...learnerInput(headers, deps.learnerSubject),
            requestId: params.requestId,
            command: body,
          }),
        { params: t.Object({ requestId: Uuid }), body: Body },
      )
      .post(
        '/members/help-requests/:requestId/cancel',
        ({ headers, params, body }) =>
          deps.helpRequests.cancel({
            ...learnerInput(headers, deps.learnerSubject),
            requestId: params.requestId,
            command: body,
          }),
        { params: t.Object({ requestId: Uuid }), body: Body },
      )
      .get(
        '/members/parents/children/:profileId/conversations',
        ({ headers, params, query }) =>
          deps.guardianHelp.conversations(
            resolveParentActor(headers),
            params.profileId,
            pageOf(query.page),
          ),
        {
          params: t.Object({ profileId: Uuid }),
          query: t.Object({ page: t.Optional(t.String()) }, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/conversations/:conversationId',
        ({ headers, params, query }) =>
          deps.guardianHelp.conversation(
            resolveParentActor(headers),
            params.profileId,
            params.conversationId,
            query.before,
          ),
        {
          params: t.Object({ profileId: Uuid, conversationId: Uuid }),
          query: t.Object(
            { before: t.Optional(t.String({ maxLength: 200 })) },
            { additionalProperties: false },
          ),
        },
      )
      // Mesa da família, lote 6: cancelar o pedido já entregue, antes da resposta da equipe.
      .post(
        '/members/parents/children/:profileId/conversations/:conversationId/withdraw',
        ({ headers, params, body }) =>
          deps.guardianHelp.withdraw(
            resolveParentActor(headers),
            params.profileId,
            params.conversationId,
            body,
          ),
        { params: t.Object({ profileId: Uuid, conversationId: Uuid }), body: Body },
      )
      .get(
        '/members/parents/children/:profileId/help-requests',
        ({ headers, params }) =>
          deps.guardianHelp.requests(resolveParentActor(headers), params.profileId),
        {
          params: t.Object({ profileId: Uuid }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/help-requests/:requestId/cancel',
        ({ headers, params, body }) =>
          deps.guardianHelp.cancel(
            resolveParentActor(headers),
            params.profileId,
            params.requestId,
            body,
          ),
        { params: t.Object({ profileId: Uuid, requestId: Uuid }), body: Body },
      )
      // Mesmo nome de parâmetro das rotas de recados da equipe (`:id`): o roteador recusa outro.
      .get(
        '/members/admin/teacher-threads/:id/route',
        ({ headers, params }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.helpRoutingStaff.route(staffConversationActor(headers), params.id)
        },
        { params: t.Object({ id: Uuid }) },
      )
      .get('/members/admin/help-routing/summary', ({ headers }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        return deps.helpRoutingStaff.summary(staffConversationActor(headers))
      })
  )
}
