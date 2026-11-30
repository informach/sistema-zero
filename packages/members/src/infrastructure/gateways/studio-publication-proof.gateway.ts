import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { StudioPublicationProvenanceReplySchema } from '@sistemazero/core/multiplayer'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { StudioPublicationProofPort } from '../../domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'

interface Options {
  baseUrl: string
  secret: string
  timeoutMs?: number
  now?: () => number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}
const path = '/hub/internal/studio-publication-provenance'
export class StudioPublicationProofGateway implements StudioPublicationProofPort {
  private readonly base: string
  constructor(private readonly options: Options) {
    const base = new URL(options.baseUrl)
    if (
      !['http:', 'https:'].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      base.pathname !== '/'
    )
      throw new Error('Origem interna da publicação inválida.')
    if (options.secret.length < 16) throw new Error('Segredo interno da publicação inválido.')
    this.base = base.origin
  }
  async read(publicationId: string) {
    const replies = await Promise.all(
      ['kids', 'adult'].map(async (audience) => {
        const body = JSON.stringify({ publicationId, audience }),
          ts = Math.floor((this.options.now ?? Date.now)() / 1000)
        const signature = signHmac(
          this.options.secret,
          canonicalHmacMessage({ method: 'POST', path, body }),
          ts,
        )
        const response = await (this.options.fetchImpl ?? fetch)(this.base + path, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'cache-control': 'no-store',
            'x-signature': `t=${ts},v1=${signature}`,
          },
          body,
          redirect: 'error',
          signal: AbortSignal.timeout(this.options.timeoutMs ?? 4000),
        })
        if (!response.ok) throw new PublicationOwnershipUnresolvedError('source-unavailable')
        const parsed = StudioPublicationProvenanceReplySchema.safeParse(
          await readJsonBodyWithLimit(response, 4096),
        )
        if (!parsed.success) throw new PublicationOwnershipUnresolvedError('source-unresolved')
        return parsed.data
      }),
    )
    if (replies.some((reply) => reply.status === 'unresolved'))
      throw new PublicationOwnershipUnresolvedError('source-unresolved')
    const available = replies.filter((reply) => reply.status === 'available')
    if (available.length > 1) throw new PublicationOwnershipUnresolvedError('source-unresolved')
    return available[0]?.proof ?? null
  }
}
