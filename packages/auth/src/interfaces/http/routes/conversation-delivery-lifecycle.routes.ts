import { UnauthorizedError } from '@sistemazero/core/http'
import { ConversationDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { ReadConversationDeliveryLifecycleService } from '../../../application/internal/read-conversation-delivery-lifecycle.service'
import { requireInternalToken } from '../internal-auth'

export function conversationDeliveryLifecycleRoutes(deps: {
  service: ReadConversationDeliveryLifecycleService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (
        !deps.internalToken ||
        headers.authorization ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
    })
    .post(
      '/auth/internal/conversation-delivery-lifecycle',
      ({ body }) => deps.service.execute(body),
      { body: ConversationDeliveryLifecycleRequestSchema.unwrap() },
    )
}
