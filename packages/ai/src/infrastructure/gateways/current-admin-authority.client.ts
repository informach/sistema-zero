import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import {
  type AiAdminAuthoritySource,
  AiAdminAuthorityUnavailableError,
  CurrentAiAdminAuthority,
} from '../../domain/current-admin-authority'

/** Existing Auth source through an exclusively authenticated Gateway consumer, never human headers. */
export class AiAdminAuthorityClient implements AiAdminAuthoritySource {
  constructor(
    private options: {
      baseUrl?: string
      hmacSecret?: string
      fetchImpl?: typeof fetch
      clock?: () => number
    },
  ) {}
  capture(...[actor, operation, command]: Parameters<AiAdminAuthoritySource['capture']>) {
    return CurrentAiAdminAuthority.capture({
      actor,
      operation,
      command,
      clock: this.options.clock,
      read: async (request, remainingMs, observe) => {
        if (!this.options.baseUrl || !this.options.hmacSecret)
          throw new AiAdminAuthorityUnavailableError()
        const path = '/auth/internal/own-regular-session',
          body = JSON.stringify(request),
          timestamp = Math.floor(observe() / 1000)
        const response = await (this.options.fetchImpl ?? fetch)(
          new URL(path, this.options.baseUrl),
          {
            method: 'POST',
            body,
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(remainingMs),
            headers: {
              'content-type': 'application/json',
              'x-consumer-id': 'ai',
              'x-signature': `t=${timestamp},v1=${signHmac(this.options.hmacSecret, canonicalHmacMessage({ method: 'POST', path, body }), timestamp)}`,
            },
          },
        )
        observe()
        if (!response.ok || Number(response.headers.get('content-length') ?? '0') > 4096)
          throw new AiAdminAuthorityUnavailableError()
        const reader = response.body?.getReader()
        if (!reader) throw new AiAdminAuthorityUnavailableError()
        const chunks: Uint8Array[] = [],
          decoder = new TextDecoder()
        let length = 0
        try {
          while (true) {
            const chunk = await reader.read()
            observe()
            if (chunk.done) break
            length += chunk.value.byteLength
            if (length > 4096) throw new AiAdminAuthorityUnavailableError()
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
        const result: unknown = JSON.parse(decoder.decode(bytes))
        observe()
        return result
      },
    })
  }
}
