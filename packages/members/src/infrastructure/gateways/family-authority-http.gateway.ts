import {
  FamilyAuthorityDecisionSchema,
  FamilyAuthorityRequestSchema,
} from '@sistemazero/core/family-identity'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'

/** Cliente privado de `/auth/internal/family-authority`; resposta estrita e sem cache. */
export function createFamilyAuthorityHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): FamilyAuthority {
  if (!options.internalToken.trim()) throw new Error('Token interno da família obrigatório.')
  const base = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  return {
    async authorize(input) {
      const request = FamilyAuthorityRequestSchema.parse(input)
      const response = await doFetch(`${base}/auth/internal/family-authority`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': options.internalToken },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
      })
      if (!response.ok) throw new Error(`Dependência familiar respondeu ${response.status}.`)
      return FamilyAuthorityDecisionSchema.parse(await response.json())
    },
  }
}
