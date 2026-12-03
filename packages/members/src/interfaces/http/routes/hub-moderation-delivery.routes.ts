import { UnauthorizedError } from '@sistemazero/core/http'
import { HubModerationDeliveryRequestSchema } from '@sistemazero/core/hub-moderation-delivery'
import { Elysia } from 'elysia'
import type { ApplyHubModerationDeliveryService } from '../../../application/learning/apply-hub-moderation-delivery.service'
import { HubModerationDeliveryUnavailableError } from '../../../domain/learning/hub-moderation-delivery'
import { assertInternalCaller } from '../auth'

export function hubModerationDeliveryRoutes(deps: {
  service: Pick<ApplyHubModerationDeliveryService, 'execute'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new HubModerationDeliveryUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (
        headers['x-consumer-id'] !== 'hub' ||
        headers.authorization ||
        Object.keys(headers).some((key) => key.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Use a entrega privada aceita pelo Hub.')
    })
    .post(
      '/members/internal/hub-moderation-deliveries/apply',
      ({ body }) => deps.service.execute(body),
      {
        body: HubModerationDeliveryRequestSchema.unwrap(),
      },
    )
}
