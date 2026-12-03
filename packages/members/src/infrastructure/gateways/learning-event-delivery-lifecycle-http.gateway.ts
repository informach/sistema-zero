import {
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import {
  captureLearningEventLifecycle,
  LearningEventDeliveryLifecycleUnavailableError,
} from '../../domain/learning/learning-event-lifecycle'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'

export function createLearningEventDeliveryLifecycleHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): LearningEventDeliveryLifecycleSource {
  const send = options.fetchImpl ?? fetch
  return {
    async read(input) {
      const request = LearningEventDeliveryLifecycleRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.baseUrl?.trim() || !options.internalToken?.trim() || !Number.isFinite(started))
        throw new LearningEventDeliveryLifecycleUnavailableError()
      try {
        const url = new URL('/auth/internal/learning-event-delivery-lifecycle', options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol))
          throw new LearningEventDeliveryLifecycleUnavailableError()
        const response = await send(url, {
          method: 'POST',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2000),
        })
        if (response.status !== 200) throw new LearningEventDeliveryLifecycleUnavailableError()
        const facts = LearningEventDeliveryLifecycleSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (!Number.isFinite(completed) || completed < started)
          throw new LearningEventDeliveryLifecycleUnavailableError()
        return captureLearningEventLifecycle(facts, request, () => {
          const at = options.clock()
          if (at.getTime() < completed) throw new LearningEventDeliveryLifecycleUnavailableError()
          return at
        }).facts
      } catch {
        throw new LearningEventDeliveryLifecycleUnavailableError()
      }
    },
  }
}
