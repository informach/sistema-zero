import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  CaptureLessonHistorySchema,
  ClassifyLessonHistoryBatchSchema,
} from '@sistemazero/core/learning-identity'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { LearningHistoryService } from '../../../application/learning-history/learning-history.service'
import { StaffConversationAuthorityUnavailableError } from '../../../domain/conversations/staff-conversation-authorization'
import { assertInternalCaller, requireAdmin } from '../auth'

type Headers = Record<string, string | undefined>

export const LEARNING_HISTORY_DECISIONS_PATH = '/members/admin/learning-history/decisions'
/** Same value as the Gateway route; the Admin splits batches above it. */
export const LEARNING_HISTORY_DECISIONS_BODY_BYTES = 1_048_576

/** Own regular team session only: support, Kids, device and delegated account never classify history. */
export function learningHistoryActor(headers: Headers, subject = 'aulas') {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-impersonation-mode',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  const role = headers['x-auth-user-role']
  if (!role || !(TEAM_ADMIN_ROLES as readonly string[]).includes(role))
    throw new ForbiddenError(`Só a administração classifica o histórico de ${subject}.`)
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER])
  if (!user.success || !sid.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  return { userId: user.data, sessionId: sid.data }
}

/**
 * Classification of legacy lesson facts (P1-02, A1+A2 step 1). Administrative only; the Auth
 * authority and identity facts are fetched again by the service for every request.
 */
export function learningHistoryAdminRoutes(deps: {
  service: Pick<LearningHistoryService, keyof LearningHistoryService>
  internalToken: string | undefined
  requireAdminEnabled: boolean
}) {
  return new Elysia({ prefix: '/members/admin/learning-history' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim()) throw new StaffConversationAuthorityUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireAdmin(headers, deps.requireAdminEnabled)
    })
    .get('/coverage', ({ headers }) => deps.service.coverage(learningHistoryActor(headers)))
    .post(
      '/plans',
      ({ headers, body }) => deps.service.capture(learningHistoryActor(headers), body),
      { body: CaptureLessonHistorySchema },
    )
    .get(
      '/plans/:planId',
      ({ headers, params }) => deps.service.read(learningHistoryActor(headers), params.planId),
      { params: t.Object({ planId: t.String({ format: 'uuid' }) }) },
    )
    .get(
      '/plans/:planId/preview',
      ({ headers, params }) => deps.service.preview(learningHistoryActor(headers), params.planId),
      { params: t.Object({ planId: t.String({ format: 'uuid' }) }) },
    )
    .post(
      '/decisions',
      ({ headers, body }) => deps.service.classify(learningHistoryActor(headers), body),
      { body: ClassifyLessonHistoryBatchSchema },
    )
}
