import type { GatewayClient } from '../../lib/gateway-client'
import { FamilyAccountAuthorityUnavailableError } from './account-authority'
import {
  CurrentRiderReviewAuthority,
  type RiderReviewAuthoritySource,
} from './rider-review-authority'

export function gatewayRiderReviewAuthority(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): RiderReviewAuthoritySource {
  return {
    capture: (actor, action, body) =>
      CurrentRiderReviewAuthority.capture({
        actor,
        action,
        body,
        clock,
        async read(request, remainingMs) {
          const result = await gateway.postSigned(
            '/auth/internal/own-regular-session',
            request,
            undefined,
            { timeoutMs: remainingMs, signal: AbortSignal.timeout(remainingMs), redirect: 'error' },
          )
          if (result.status !== 200) throw new FamilyAccountAuthorityUnavailableError()
          return result.body
        },
      }),
  }
}
