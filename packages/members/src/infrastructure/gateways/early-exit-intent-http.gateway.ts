import { awaitWithSignal } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import {
  type EarlyExitIntentReader,
  EarlyExitIntentUnavailableError,
} from '../../domain/commerce/accepted-early-exit'
export function createEarlyExitIntentHttpGateway(options: {
  gatewayUrl: string | undefined
  hmacSecret: string | undefined
  clock: () => Date
  fetchImpl?: typeof fetch
}): EarlyExitIntentReader {
  return {
    async read(request, remainingMs) {
      if (!options.gatewayUrl || !options.hmacSecret) throw new EarlyExitIntentUnavailableError()
      const path = '/funnel/internal/family-early-exit-intents',
        body = JSON.stringify(request),
        ts = Math.floor(options.clock().getTime() / 1000),
        signature = signHmac(
          options.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path, body }),
          ts,
        ),
        signal = AbortSignal.timeout(remainingMs)
      try {
        const response = await awaitWithSignal(
          () =>
            (options.fetchImpl ?? fetch)(new URL(path, options.gatewayUrl), {
              method: 'POST',
              redirect: 'error',
              cache: 'no-store',
              body,
              signal,
              headers: {
                'content-type': 'application/json',
                'x-consumer-id': 'members',
                'x-signature': `t=${ts},v1=${signature}`,
              },
            }),
          signal,
        )
        const text = await awaitWithSignal(() => response.text(), signal)
        if (response.status !== 200 || text.length > 32768)
          throw new EarlyExitIntentUnavailableError()
        return JSON.parse(text)
      } catch {
        throw new EarlyExitIntentUnavailableError()
      }
    },
  }
}
