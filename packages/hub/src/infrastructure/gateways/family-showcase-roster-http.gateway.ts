import { FamilyShowcaseRosterSchema } from '@sistemazero/core/family-membership'
import type { FamilyShowcaseRosterSource } from '../../domain/ports/family-showcase-roster-source.port'

/**
 * `POST {AUTH_BASE_URL}/auth/internal/family-showcase-roster` (token interno, fora do Gateway).
 * Status diferente de 200, resposta fora do contrato, outro viewer ou estouro do prazo lançam.
 */
export function createFamilyShowcaseRosterHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs: number
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): FamilyShowcaseRosterSource {
  const url = new URL('/auth/internal/family-showcase-roster', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('AUTH_BASE_URL precisa ser http(s)')
  return {
    async read(actor) {
      const response = await (options.fetchImpl ?? fetch)(url, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': options.internalToken,
        },
        body: JSON.stringify({ actor: { userId: actor.userId, sessionId: actor.sessionId } }),
        signal: AbortSignal.timeout(options.timeoutMs),
      })
      if (response.status !== 200)
        throw new Error(`auth family-showcase-roster respondeu ${response.status}`)
      const roster = FamilyShowcaseRosterSchema.parse(await response.json())
      // A resposta de outra pessoa nunca vira a família de quem pediu.
      if (roster.viewerId !== actor.userId.toLowerCase())
        throw new Error('auth family-showcase-roster: outro viewer')
      return roster
    },
  }
}
