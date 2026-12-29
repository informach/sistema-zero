import { LearningEventDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { ReadLearningEventDeliveryLifecycleService } from '../../../application/internal/read-learning-event-delivery-lifecycle.service'
import { requireInternalFactSource } from '../internal-auth'

export function learningEventDeliveryLifecycleRoutes(deps: {
  service: ReadLearningEventDeliveryLifecycleService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post(
      '/auth/internal/learning-event-delivery-lifecycle',
      ({ body }) => deps.service.execute(body),
      {
        body: LearningEventDeliveryLifecycleRequestSchema.unwrap(),
      },
    )
}
