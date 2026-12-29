import {
  HubModerationDeliveryPurposeSchema,
  HubModerationDeliveryRequestSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import {
  HubModerationDeliveryUnavailableError,
  qualifyHubModerationSource,
} from '../../domain/learning/hub-moderation-delivery'
import type { HubModerationDeliverySource } from '../../domain/ports/hub-moderation-delivery.port'

export function createHubModerationPurposeHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): HubModerationDeliverySource {
  return {
    async read(input, window) {
      const clock = window.clock ?? options.clock,
        deadline = window.deadline,
        started = clock().getTime()
      try {
        const request = HubModerationDeliveryRequestSchema.parse(input),
          remaining = Math.min(2000, deadline - started)
        if (
          !options.baseUrl?.trim() ||
          !options.internalToken?.trim() ||
          !Number.isFinite(remaining) ||
          remaining <= 0
        )
          throw new HubModerationDeliveryUnavailableError()
        const url = new URL('/hub/internal/moderation-deliveries/purpose', options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol))
          throw new HubModerationDeliveryUnavailableError()
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(Math.max(1, Math.ceil(remaining))),
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
            'x-consumer-id': 'members',
          },
          body: JSON.stringify(request),
        })
        if (response.status !== 200) throw new HubModerationDeliveryUnavailableError()
        const source = qualifyHubModerationSource(
          HubModerationDeliveryPurposeSchema.parse(await response.json()),
          request,
          started,
          clock,
        )
        if (clock().getTime() >= deadline) throw new HubModerationDeliveryUnavailableError()
        return source
      } catch {
        throw new HubModerationDeliveryUnavailableError()
      }
    },
  }
}
