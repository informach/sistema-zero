import { canonicalJson } from '@sistemazero/core/creations'
import {
  GUARDED_PROFILE_DISCOVERY_PATH,
  GuardedProfileDiscoveryRequestSchema,
  GuardedProfileDiscoveryResponseSchema,
} from '@sistemazero/core/family-identity/guarded-profile-discovery'
import { awaitWithSignal } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { LiveUnavailableError } from '../../domain/live/live.errors'
import type { GuardedProfileDiscovery } from '../../domain/ports/guarded-profile-discovery.port'

export function createGuardedProfileDiscoveryHttpGateway(options: {
  gatewayUrl: string | undefined
  hmacSecret: string | undefined
  clock: () => Date
  fetchImpl?: typeof fetch
}): GuardedProfileDiscovery {
  return {
    async read(input, window) {
      const request = GuardedProfileDiscoveryRequestSchema.parse(input),
        clock = window.clock ?? options.clock,
        remaining = window.deadline - clock().getTime()
      if (
        !options.gatewayUrl ||
        !options.hmacSecret ||
        !Number.isFinite(remaining) ||
        remaining <= 0
      )
        throw new LiveUnavailableError()
      const body = JSON.stringify(request),
        ts = Math.floor(clock().getTime() / 1000),
        signature = signHmac(
          options.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path: GUARDED_PROFILE_DISCOVERY_PATH, body }),
          ts,
        ),
        signal = AbortSignal.timeout(Math.max(1, Math.ceil(remaining)))
      try {
        const response = await awaitWithSignal(
          () =>
            (options.fetchImpl ?? fetch)(
              new URL(GUARDED_PROFILE_DISCOVERY_PATH, options.gatewayUrl),
              {
                method: 'POST',
                body,
                redirect: 'error',
                cache: 'no-store',
                signal,
                headers: {
                  'content-type': 'application/json',
                  'x-consumer-id': 'members',
                  'x-signature': `t=${ts},v1=${signature}`,
                },
              },
            ),
          signal,
        )
        const text = await awaitWithSignal(() => response.text(), signal)
        if (response.status !== 200 || text.length > 65536 || clock().getTime() >= window.deadline)
          throw new LiveUnavailableError()
        const value = GuardedProfileDiscoveryResponseSchema.parse(JSON.parse(text))
        if (canonicalJson(value.request) !== canonicalJson(request))
          throw new LiveUnavailableError()
        return value
      } catch {
        throw new LiveUnavailableError()
      }
    },
  }
}
