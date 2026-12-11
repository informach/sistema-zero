import type { GatewayClient } from '../../lib/gateway-client'
import {
  CurrentFamilyAccountAuthority,
  FamilyAccountAuthorityUnavailableError,
  type FamilyAccountSessionAuthority,
} from './account-authority'

export function gatewayFamilyAccountAuthority(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyAccountSessionAuthority {
  return {
    capture: (actor, action, body, assurance) =>
      CurrentFamilyAccountAuthority.capture({
        actor,
        action,
        body,
        clock,
        ...assurance,
        async read(request, remainingMs) {
          const response = await gateway.postSigned(
            '/auth/internal/own-regular-session',
            request,
            undefined,
            {
              timeoutMs: remainingMs,
              signal: AbortSignal.timeout(remainingMs),
              redirect: 'error',
            },
          )
          if (response.status !== 200) throw new FamilyAccountAuthorityUnavailableError()
          return response.body
        },
      }),
  }
}
