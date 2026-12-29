import type { GatewayClient } from '../../lib/gateway-client'
import {
  CurrentEarlyExitAuthority,
  EarlyExitAuthorityUnavailableError,
  type EarlyExitHumanAuthority,
} from './early-exit-authority'
export function gatewayEarlyExitHumanAuthority(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): EarlyExitHumanAuthority {
  return {
    capture: (actor, action, body) =>
      CurrentEarlyExitAuthority.capture({
        actor,
        action,
        body,
        clock,
        read: async (request, remainingMs) => {
          const response = await gateway.postSigned(
            '/auth/internal/own-regular-session',
            request,
            undefined,
            { timeoutMs: remainingMs, signal: AbortSignal.timeout(remainingMs), redirect: 'error' },
          )
          if (response.status !== 200) throw new EarlyExitAuthorityUnavailableError()
          return response.body
        },
      }),
  }
}
