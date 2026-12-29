import { GetMemberToolUsageService } from './application/tool-usage/get-member-tool-usage.service'
import { createHubSubjectReportHttpGateway } from './infrastructure/gateways/hub-subject-report-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'
import { DrizzleAdminSubjectToolUsageReader } from './infrastructure/persistence/drizzle/admin-subject-tool-usage.reader'
import type { Database } from './infrastructure/persistence/drizzle/db'
export function createSubjectToolUsage(input: {
  db: Database
  clock: () => Date
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    HUB_BASE_URL?: string
    GATEWAY_HMAC_SECRET: string
  }>
}) {
  const { db, clock, env } = input,
    auth = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock }
  return new GetMemberToolUsageService({
    regular: createOwnRegularSessionHttpGateway(auth),
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway(auth),
    reader: new DrizzleAdminSubjectToolUsageReader(db, clock),
    reports: createHubSubjectReportHttpGateway({
      baseUrl: env.HUB_BASE_URL,
      hmacSecret: env.GATEWAY_HMAC_SECRET,
      clock,
    }),
    clock,
  })
}
