import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import {
  CurrentRecurringReviewAuthority,
  type RecurringReviewAuthoritySource,
  RecurringReviewAuthorityUnavailableError,
} from '../../domain/subscription/current-recurring-review-authority'
export class RecurringReviewAuthorityClient implements RecurringReviewAuthoritySource {
  constructor(
    private options: { baseUrl?: string; hmacSecret?: string; fetchImpl?: typeof fetch },
  ) {}
  capture(...[actor, id, kind, body]: Parameters<RecurringReviewAuthoritySource['capture']>) {
    return CurrentRecurringReviewAuthority.capture({
      actor,
      subscriptionId: id,
      kind,
      body,
      read: async (request, remainingMs, observe) => {
        if (!this.options.baseUrl || !this.options.hmacSecret)
          throw new RecurringReviewAuthorityUnavailableError()
        const path = '/auth/internal/own-regular-session',
          raw = JSON.stringify(request),
          timestamp = Math.floor(observe() / 1000)
        const response = await (this.options.fetchImpl ?? fetch)(
          `${this.options.baseUrl.replace(/\/$/, '')}${path}`,
          {
            method: 'POST',
            body: raw,
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(remainingMs),
            headers: {
              'content-type': 'application/json',
              'x-consumer-id': 'payments',
              'x-signature': `t=${timestamp},v1=${signHmac(this.options.hmacSecret, canonicalHmacMessage({ method: 'POST', path, body: raw }), timestamp)}`,
            },
          },
        )
        observe()
        if (!response.ok || Number(response.headers.get('content-length') ?? '0') > 4096)
          throw new RecurringReviewAuthorityUnavailableError()
        const reader = response.body?.getReader()
        if (!reader) throw new RecurringReviewAuthorityUnavailableError()
        const chunks: Uint8Array[] = []
        let length = 0
        try {
          while (true) {
            const chunk = await reader.read()
            observe()
            if (chunk.done) break
            length += chunk.value.byteLength
            if (length > 4096) throw new RecurringReviewAuthorityUnavailableError()
            chunks.push(chunk.value)
          }
        } finally {
          await reader.cancel().catch(() => {})
        }
        const bytes = new Uint8Array(length)
        let offset = 0
        for (const chunk of chunks) {
          bytes.set(chunk, offset)
          offset += chunk.length
        }
        observe()
        return JSON.parse(new TextDecoder().decode(bytes))
      },
    })
  }
}
