import { ApplyHubModerationDeliveryService } from './application/learning/apply-hub-moderation-delivery.service'
import type { Env } from './infrastructure/config/env'
import { createHubModerationPurposeHttpGateway } from './infrastructure/gateways/hub-moderation-purpose-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleHubModerationDeliveryRepository } from './infrastructure/persistence/drizzle/hub-moderation-delivery.repository'

/** Produtor privado aditivo; não fabrica Study nem liga fonte/consumidor de aprendizagem. */
export function createHubModerationDeliveryService(
  env: Env,
  db: Database,
): ApplyHubModerationDeliveryService {
  const clock = () => new Date()
  return new ApplyHubModerationDeliveryService({
    source: createHubModerationPurposeHttpGateway({
      baseUrl: env.HUB_BASE_URL,
      internalToken: env.HUB_INTERNAL_TOKEN,
      clock,
    }),
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    repository: new DrizzleHubModerationDeliveryRepository(db, clock),
    clock,
  })
}
