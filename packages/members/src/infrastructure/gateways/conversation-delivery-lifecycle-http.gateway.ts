import {
  ConversationDeliveryLifecycleRequestSchema,
  ConversationDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import {
  ConversationDeliveryLifecycleUnavailableError,
  captureConversationDeliveryLifecycle,
} from '../../domain/conversations/conversation-delivery-lifecycle'
import type { ConversationDeliveryLifecycleSource } from '../../domain/ports/conversation-delivery-lifecycle.port'

/** Prepared worker source; compose only after confirming its actual producer is deployed. */
export function createConversationDeliveryLifecycleHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
  clock: () => Date
}): ConversationDeliveryLifecycleSource {
  const url = new URL('/auth/internal/conversation-delivery-lifecycle', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL do estado de destinatários inválida.')
  return {
    async read(input) {
      const request = ConversationDeliveryLifecycleRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new ConversationDeliveryLifecycleUnavailableError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2000),
        })
        if (response.status !== 200) throw new ConversationDeliveryLifecycleUnavailableError()
        const result = ConversationDeliveryLifecycleSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (!Number.isFinite(completed) || completed < started)
          throw new ConversationDeliveryLifecycleUnavailableError()
        return captureConversationDeliveryLifecycle(result, request, options.clock).facts
      } catch {
        throw new ConversationDeliveryLifecycleUnavailableError()
      }
    },
  }
}
