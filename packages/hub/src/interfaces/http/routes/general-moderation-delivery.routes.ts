import { UnauthorizedError } from '@sistemazero/core/http'
import { HubModerationDeliveryRequestSchema } from '@sistemazero/core/hub-moderation-delivery'
import { Elysia } from 'elysia'
import { HubGeneralStorageUnavailableError } from '../../../domain/identity/hub-general-context'
import type { GeneralModerationDeliveryRepository } from '../../../domain/ports/general-moderation-delivery.port'
import { assertInternalCaller } from '../auth'

/** Fonte privada de um aceite durável, sem relato de denúncia ou autorização de usuário. */
export function generalModerationDeliveryRoutes(deps: {
  repository: Pick<GeneralModerationDeliveryRepository, 'purpose'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new HubGeneralStorageUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (
        headers['x-consumer-id'] !== 'members' ||
        headers.authorization ||
        Object.keys(headers).some((key) => key.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Use o propósito privado de entrega.')
    })
    .post(
      '/hub/internal/moderation-deliveries/purpose',
      ({ body }) => deps.repository.purpose(body),
      {
        body: HubModerationDeliveryRequestSchema.unwrap(),
      },
    )
}
