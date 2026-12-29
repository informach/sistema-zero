import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { BonusUnavailableError } from '../../domain/bonus-reconciliation'
import {
  type BonusAdminAuthoritySource,
  type BonusAdminOperation,
  type BonusHumanActor,
  CurrentBonusAdminAuthority,
} from '../../domain/current-bonus-admin-authority'

/** Uses the existing Auth own-regular-session source. Gateway must explicitly admit referrals. */
export class BonusAdminAuthorityClient implements BonusAdminAuthoritySource {
  constructor(
    private readonly opts: { baseUrl?: string; hmacSecret?: string; fetchImpl?: typeof fetch },
  ) {}
  capture(actor: BonusHumanActor, id: string, kind: BonusAdminOperation, body: unknown) {
    return CurrentBonusAdminAuthority.capture({
      actor,
      id,
      kind,
      body,
      read: async (request, remainingMs) => {
        if (!this.opts.baseUrl || !this.opts.hmacSecret) throw new BonusUnavailableError()
        const path = '/auth/internal/own-regular-session',
          raw = JSON.stringify(request),
          timestamp = Math.floor(Date.now() / 1000)
        const response = await (this.opts.fetchImpl ?? fetch)(
          `${this.opts.baseUrl.replace(/\/$/, '')}${path}`,
          {
            method: 'POST',
            body: raw,
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(Math.floor(remainingMs)),
            headers: {
              'content-type': 'application/json',
              'x-consumer-id': 'referrals',
              'x-signature': `t=${timestamp},v1=${signHmac(this.opts.hmacSecret, canonicalHmacMessage({ method: 'POST', path, body: raw }), timestamp)}`,
            },
          },
        )
        if (!response.ok || Number(response.headers.get('content-length') ?? '0') > 4096)
          throw new BonusUnavailableError()
        const reader = response.body?.getReader()
        if (!reader) throw new BonusUnavailableError()
        try {
          const chunks: Uint8Array[] = []
          let length = 0
          while (true) {
            const chunk = await reader.read()
            if (chunk.done) break
            length += chunk.value.byteLength
            if (length > 4096) throw new BonusUnavailableError()
            chunks.push(chunk.value)
          }
          const bytes = new Uint8Array(length)
          let offset = 0
          for (const chunk of chunks) {
            bytes.set(chunk, offset)
            offset += chunk.byteLength
          }
          return JSON.parse(new TextDecoder().decode(bytes))
        } finally {
          await reader.cancel().catch(() => {})
        }
      },
    })
  }
}
