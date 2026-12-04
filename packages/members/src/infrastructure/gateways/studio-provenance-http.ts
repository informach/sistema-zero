import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'

export interface StudioProvenanceHttpOptions {
  baseUrl: string
  secret: string
  timeoutMs?: number
  now?: () => number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}

/** Common authenticated transport; each caller supplies its own strict versioned parser. */
export class StudioProvenanceHttpTransport {
  private readonly base: string
  private readonly options: StudioProvenanceHttpOptions
  constructor(options: StudioProvenanceHttpOptions) {
    this.options = { ...options }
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
  async read(publicationId: string, audience: string, path: string): Promise<unknown> {
    const body = JSON.stringify({
      publicationId: IdentityUuidSchema.parse(publicationId),
      audience,
    })
    const ts = Math.floor((this.options.now ?? Date.now)() / 1000)
    const signature = signHmac(
      this.options.secret,
      canonicalHmacMessage({ method: 'POST', path, body }),
      ts,
    )
    const response = await (this.options.fetchImpl ?? fetch)(this.base + path, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        'x-signature': `t=${ts},v1=${signature}`,
      },
      body,
      signal: AbortSignal.timeout(this.options.timeoutMs ?? 4000),
    })
    if (!response.ok) throw new PublicationOwnershipUnresolvedError('source-unavailable')
    return readJsonBodyWithLimit(response, 4096)
  }
}

type Reply<T> =
  | { status: 'available'; proof: T }
  | { status: 'not-found' }
  | { status: 'unresolved'; reason: string }
export async function readUniqueStudioPublicationProof<T>(
  transport: StudioProvenanceHttpTransport,
  publicationId: string,
  path: string,
  parse: (value: unknown) => Reply<T>,
  identity: (proof: T) => { publicationId: string; audience: string },
): Promise<T | null> {
  publicationId = IdentityUuidSchema.parse(publicationId)
  const replies = await Promise.all(
    ['kids', 'adult'].map(async (audience) => {
      const body = await transport.read(publicationId, audience, path)
      try {
        const parsed = parse(body)
        if (parsed.status === 'available') {
          const actual = identity(parsed.proof)
          if (actual.publicationId !== publicationId || actual.audience !== audience)
            throw new PublicationOwnershipUnresolvedError('source-unresolved')
        }
        return parsed
      } catch {
        throw new PublicationOwnershipUnresolvedError('source-unresolved')
      }
    }),
  )
  let found: T | null = null
  let count = 0
  for (const reply of replies) {
    if (reply.status === 'unresolved')
      throw new PublicationOwnershipUnresolvedError('source-unresolved')
    if (reply.status === 'available') {
      if (++count > 1) throw new PublicationOwnershipUnresolvedError('source-unresolved')
      found = reply.proof
    }
  }
  return found
}
