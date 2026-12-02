import { LearningHistoryService } from './application/learning-history/learning-history.service'
import { createHistoryIdentitySourceHttpGateway } from './infrastructure/gateways/history-identity-source-http.gateway'
import { createStaffConversationAuthorityHttpGateway } from './infrastructure/gateways/staff-conversation-authority-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLessonHistoryClassificationRepository } from './infrastructure/persistence/drizzle/learning-history-classification.repository'
import { DrizzleLessonHistoryPlanRepository } from './infrastructure/persistence/drizzle/learning-history-plan.repository'
import { DrizzleLessonHistoryPreviewReader } from './infrastructure/persistence/drizzle/learning-history-preview.reader'
import type { learningHistoryAdminRoutes } from './interfaces/http/routes/learning-history-admin.routes'

/**
 * Classification of legacy lesson facts (P1-02, A1+A2 step 1). Uses only existing variables:
 * without Auth configured the admin routes are not mounted (the Gateway answers unavailable).
 * The Auth producers (staff-conversation-authority, learning-history-identities) are in the
 * deployed staging SHA f1e2417e6.
 */
export function createLearningHistory(input: {
  db: Database
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
    REQUIRE_ADMIN: boolean
  }>
  clock: () => Date
  logger?: { error(event: string, fields: Record<string, unknown>): void }
}): { httpDeps: { learningHistory?: Parameters<typeof learningHistoryAdminRoutes>[0] } } {
  const { env, clock, db } = input
  if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN) return { httpDeps: {} }
  const auth = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock }
  const service = new LearningHistoryService(
    createStaffConversationAuthorityHttpGateway(auth),
    createHistoryIdentitySourceHttpGateway(auth),
    new DrizzleLessonHistoryPlanRepository(db, clock),
    new DrizzleLessonHistoryPreviewReader(db, clock),
    new DrizzleLessonHistoryClassificationRepository(db, clock),
    clock,
    input.logger,
  )
  return {
    httpDeps: {
      learningHistory: {
        service,
        internalToken: env.INTERNAL_API_TOKEN,
        requireAdminEnabled: env.REQUIRE_ADMIN,
      },
    },
  }
}
