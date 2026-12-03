import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'

export function createGuardianAuthorizationHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): GuardianAuthorizationAuthority {
  if (!options.internalToken.trim()) throw new Error('Token interno de guarda obrigatório.')
  const base = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  return {
    async authorize(input) {
      const request = GuardianAuthorizationRequestSchema.parse(input)
      const response = await doFetch(`${base}/auth/internal/guardian-authorization`, {
        method: 'POST',
        redirect: 'error',
        cache: 'no-store',
        headers: { 'content-type': 'application/json', 'x-internal-token': options.internalToken },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
      })
      if (!response.ok) {
        await response.body?.cancel()
        throw new Error(`Dependência de guarda respondeu ${response.status}.`)
      }
      return GuardianAuthorizationDecisionSchema.parse(await response.json())
    },
  }
}
