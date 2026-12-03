import { Elysia, t } from 'elysia'
import type { ConversationHistoryAdminService } from '../../../application/teacher-threads/conversation-history-admin.service'
import { CaptureConversationHistorySchema } from '../../../domain/conversations/conversation-history'
import { BackupConversationHistorySchema } from '../../../domain/conversations/conversation-history-backup'
import { ConversationHistoryCaseQuerySchema } from '../../../domain/conversations/conversation-history-case'
import { ClassifyConversationHistorySchema } from '../../../domain/conversations/conversation-history-classification'
import { ImportConversationHistorySchema } from '../../../domain/conversations/conversation-history-import'
import { ReconcileConversationHistorySchema } from '../../../domain/conversations/conversation-history-reconciliation'
import {
  ActivateConversationSourceSchema,
  FreezeConversationSourceSchema,
} from '../../../domain/conversations/conversation-source-control'
import { StaffConversationAuthorityUnavailableError } from '../../../domain/conversations/staff-conversation-authorization'
import { ConversationHistoryAdminIndexQuerySchema } from '../../../domain/ports/conversation-history-admin-index.port'
import { assertInternalCaller, requireAdmin } from '../auth'
import { learningHistoryActor } from './learning-history-admin.routes'

/** Bodies carry reviewed commands, never Auth authority, namespace guesses or a prior GET report. */
export function conversationHistoryAdminRoutes(deps: {
  service: Pick<ConversationHistoryAdminService, keyof ConversationHistoryAdminService>
  internalToken: string | undefined
  requireAdminEnabled: boolean
}) {
  const actor = (headers: Record<string, string | undefined>) =>
    learningHistoryActor(headers, 'conversas')
  return new Elysia({ prefix: '/members/admin/conversation-history' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim()) throw new StaffConversationAuthorityUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireAdmin(headers, deps.requireAdminEnabled)
    })
    .get('/', ({ headers, query }) => deps.service.index(actor(headers), query), {
      query: ConversationHistoryAdminIndexQuerySchema,
    })
    .post('/plans', ({ headers, body }) => deps.service.capture(actor(headers), body), {
      body: CaptureConversationHistorySchema,
    })
    .get(
      '/plans/:planId',
      ({ headers, params }) => deps.service.plan(actor(headers), params.planId),
      { params: t.Object({ planId: t.String({ format: 'uuid' }) }) },
    )
    .post('/cases/inspect', ({ headers, body }) => deps.service.inspect(actor(headers), body), {
      body: ConversationHistoryCaseQuerySchema,
    })
    .post('/decisions', ({ headers, body }) => deps.service.classify(actor(headers), body), {
      body: ClassifyConversationHistorySchema,
    })
    .post('/backups', ({ headers, body }) => deps.service.backup(actor(headers), body), {
      body: BackupConversationHistorySchema,
    })
    .post('/imports', ({ headers, body }) => deps.service.import(actor(headers), body), {
      body: ImportConversationHistorySchema,
    })
    .post('/reconciliations', ({ headers, body }) => deps.service.reconcile(actor(headers), body), {
      body: ReconcileConversationHistorySchema,
    })
    .post('/source/freeze', ({ headers, body }) => deps.service.freeze(actor(headers), body), {
      body: FreezeConversationSourceSchema,
    })
    .post('/source/activate', ({ headers, body }) => deps.service.activate(actor(headers), body), {
      body: ActivateConversationSourceSchema,
    })
}
