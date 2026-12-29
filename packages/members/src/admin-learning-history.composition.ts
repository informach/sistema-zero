import { AdminLearningHistoryService } from './application/learning/admin-learning-history.service'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'
import { DrizzleAdminLearningHistoryReader } from './infrastructure/persistence/drizzle/admin-learning-history.reader'
import type { Database } from './infrastructure/persistence/drizzle/db'

export function createAdminLearningHistory(input: {
  db: Database
  clock: () => Date
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
  }>
}) {
  const { db, clock, env } = input,
    auth = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock }
  return {
    httpDeps: {
      adminLearningHistory: {
        internalToken: env.INTERNAL_API_TOKEN,
        service: new AdminLearningHistoryService({
          regular: createOwnRegularSessionHttpGateway(auth),
          lifecycle: createLearningEventDeliveryLifecycleHttpGateway(auth),
          reader: new DrizzleAdminLearningHistoryReader(db, clock),
          clock,
        }),
      },
    },
  }
}
