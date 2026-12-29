import { BackupConversationHistoryService } from './application/teacher-threads/backup-conversation-history.service'
import { ClassifyConversationHistoryService } from './application/teacher-threads/classify-conversation-history.service'
import { ConversationHistoryAdminService } from './application/teacher-threads/conversation-history-admin.service'
import { FreezeConversationSourceService } from './application/teacher-threads/freeze-conversation-source.service'
import { GetConversationHistoryCaseService } from './application/teacher-threads/get-conversation-history-case.service'
import { ImportConversationHistoryService } from './application/teacher-threads/import-conversation-history.service'
import { ReconcileConversationHistoryService } from './application/teacher-threads/reconcile-conversation-history.service'
import { createHistoryIdentitySourceHttpGateway } from './infrastructure/gateways/history-identity-source-http.gateway'
import { createStaffConversationAuthorityHttpGateway } from './infrastructure/gateways/staff-conversation-authority-http.gateway'
import { DrizzleConversationHistoryAdminIndexReader } from './infrastructure/persistence/drizzle/conversation-history-admin-index.reader'
import { DrizzleConversationHistoryBackupRepository } from './infrastructure/persistence/drizzle/conversation-history-backup.repository'
import { DrizzleConversationHistoryCaseReader } from './infrastructure/persistence/drizzle/conversation-history-case.reader'
import { DrizzleConversationHistoryClassificationRepository } from './infrastructure/persistence/drizzle/conversation-history-classification.repository'
import { DrizzleConversationHistoryImportRepository } from './infrastructure/persistence/drizzle/conversation-history-import.repository'
import { DrizzleConversationHistoryPlanRepository } from './infrastructure/persistence/drizzle/conversation-history-plan.repository'
import { DrizzleConversationHistoryReconciliationReader } from './infrastructure/persistence/drizzle/conversation-history-reconciliation.reader'
import { DrizzleConversationSourceActivationRepository } from './infrastructure/persistence/drizzle/conversation-source-activation.repository'
import { DrizzleConversationSourceControlRepository } from './infrastructure/persistence/drizzle/conversation-source-control.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import type { conversationHistoryAdminRoutes } from './interfaces/http/routes/conversation-history-admin.routes'

export function createConversationHistory(input: {
  db: Database
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
    REQUIRE_ADMIN: boolean
  }>
  clock: () => Date
}): { httpDeps: { conversationHistory?: Parameters<typeof conversationHistoryAdminRoutes>[0] } } {
  const { db, env, clock } = input
  if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN) return { httpDeps: {} }
  const config = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock }
  const authority = createStaffConversationAuthorityHttpGateway(config)
  const identities = createHistoryIdentitySourceHttpGateway(config)
  const service = new ConversationHistoryAdminService({
    authority,
    clock,
    index: new DrizzleConversationHistoryAdminIndexReader(db, clock),
    plans: new DrizzleConversationHistoryPlanRepository(db, clock),
    activation: new DrizzleConversationSourceActivationRepository(db, clock),
    cases: new GetConversationHistoryCaseService(
      identities,
      new DrizzleConversationHistoryCaseReader(db, clock),
      clock,
    ),
    classifier: new ClassifyConversationHistoryService(
      identities,
      new DrizzleConversationHistoryClassificationRepository(db, clock),
      clock,
    ),
    backups: new BackupConversationHistoryService(
      identities,
      new DrizzleConversationHistoryBackupRepository(db, clock),
      clock,
    ),
    imports: new ImportConversationHistoryService(
      identities,
      new DrizzleConversationHistoryImportRepository(db, clock),
      clock,
    ),
    freeze: new FreezeConversationSourceService(
      authority,
      new DrizzleConversationSourceControlRepository(db, clock),
      clock,
    ),
    reconciliation: new ReconcileConversationHistoryService(
      authority,
      new DrizzleConversationHistoryReconciliationReader(db, clock),
      clock,
    ),
  })
  return {
    httpDeps: {
      conversationHistory: {
        service,
        internalToken: env.INTERNAL_API_TOKEN,
        requireAdminEnabled: env.REQUIRE_ADMIN,
      },
    },
  }
}
