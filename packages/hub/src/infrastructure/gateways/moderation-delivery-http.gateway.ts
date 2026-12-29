import {
  HubModerationDeliveryReceiptSchema,
  HubModerationDeliveryRequestSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import { HubGeneralStorageUnavailableError } from '../../domain/identity/hub-general-context'
import type { GeneralModerationDeliveryTarget } from '../../domain/ports/general-moderation-delivery.port'

export function createModerationDeliveryHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): GeneralModerationDeliveryTarget {
  return {
    async apply(input) {
      try {
        const request = HubModerationDeliveryRequestSchema.parse(input)
        if (!options.baseUrl?.trim() || !options.internalToken?.trim())
          throw new HubGeneralStorageUnavailableError()
        const url = new URL('/members/internal/hub-moderation-deliveries/apply', options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol))
          throw new HubGeneralStorageUnavailableError()
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(2000),
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
            'x-consumer-id': 'hub',
          },
          body: JSON.stringify(request),
        })
        if (response.status !== 200) throw new HubGeneralStorageUnavailableError()
        const receipt = HubModerationDeliveryReceiptSchema.parse(await response.json())
        if (JSON.stringify(receipt.request) !== JSON.stringify(request))
          throw new HubGeneralStorageUnavailableError()
        return receipt
      } catch {
        throw new HubGeneralStorageUnavailableError()
      }
    },
  }
}
