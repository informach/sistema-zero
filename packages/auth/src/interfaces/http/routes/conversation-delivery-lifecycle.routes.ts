import { ConversationDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { ReadConversationDeliveryLifecycleService } from '../../../application/internal/read-conversation-delivery-lifecycle.service'
import { requireInternalFactSource } from '../internal-auth'

export function conversationDeliveryLifecycleRoutes(deps: {
  service: ReadConversationDeliveryLifecycleService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post(
      '/auth/internal/conversation-delivery-lifecycle',
      ({ body }) => deps.service.execute(body),
      { body: ConversationDeliveryLifecycleRequestSchema.unwrap() },
    )
}
