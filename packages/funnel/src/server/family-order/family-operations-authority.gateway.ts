import type { GatewayClient } from '../../lib/gateway-client'
import { FamilyAccountAuthorityUnavailableError } from './account-authority'
import {
  CurrentFamilyOperationsAuthority,
  type FamilyOperationsAuthoritySource,
} from './family-operations-authority'

export function gatewayFamilyOperationsAuthority(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyOperationsAuthoritySource {
  return {
    capture: (actor, action, body) =>
      CurrentFamilyOperationsAuthority.capture({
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
