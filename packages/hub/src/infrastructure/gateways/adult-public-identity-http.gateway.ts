import {
  ADULT_PUBLIC_IDENTITIES_MAX,
  AdultPublicIdentitiesResponseSchema,
} from '@sistemazero/core/family-membership'
import type {
  AdultPublicIdentity,
  AdultPublicIdentitySource,
} from '../../domain/ports/adult-public-identity-source.port'

/**
 * `POST {AUTH_BASE_URL}/auth/internal/adult-public-identities` (token interno, fora do Gateway),
 * em lotes de até 200 ids. Resposta fora do contrato, status diferente de 200 ou estouro do
 * prazo lançam: o chamador fecha em "sem apelido".
 */
export function createAdultPublicIdentityHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs: number
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): AdultPublicIdentitySource {
  const url = new URL('/auth/internal/adult-public-identities', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('AUTH_BASE_URL precisa ser http(s)')
  return {
    async read(userIds) {
      const ids = [...new Set(userIds)]
      const found = new Map<string, AdultPublicIdentity>()
      for (let offset = 0; offset < ids.length; offset += ADULT_PUBLIC_IDENTITIES_MAX) {
        const batch = ids.slice(offset, offset + ADULT_PUBLIC_IDENTITIES_MAX)
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify({ userIds: batch }),
          signal: AbortSignal.timeout(options.timeoutMs),
        })
        if (response.status !== 200)
          throw new Error(`auth adult-public-identities respondeu ${response.status}`)
        const { identities } = AdultPublicIdentitiesResponseSchema.parse(await response.json())
        const asked = new Set(batch)
        for (const identity of identities) {
          // Só o que foi pedido: uma resposta trocada não põe nome em autor de outro lote.
          if (!asked.has(identity.userId)) continue
          found.set(identity.userId, {
            nickname: identity.nickname?.trim() || null,
            moderated: identity.moderated,
          })
        }
      }
      return found
    },
  }
}
