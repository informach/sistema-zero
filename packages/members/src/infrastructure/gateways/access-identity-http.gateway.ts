import {
  AccessIdentityRequestSchema,
  AccessIdentityScopeSchema,
} from '@sistemazero/core/access-rights'
import type { AccessIdentityAuthority } from '../../domain/ports/access-scope.port'

/** Sem cache: cada operação revalida a sessão e a autoridade atuais no Auth. */
export function createAccessIdentityHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): AccessIdentityAuthority {
  if (!options.internalToken.trim()) throw new Error('Token interno de identidade obrigatório.')
  const base = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  return {
    async scope(actor, selection) {
      const request = AccessIdentityRequestSchema.parse({
        actor,
        profileId: selection.profileId,
        action: selection.action,
      })
      const response = await doFetch(`${base}/auth/internal/access-identity`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': options.internalToken },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
      })
      if (!response.ok) throw new Error(`Dependência de identidade respondeu ${response.status}.`)
      const result = AccessIdentityScopeSchema.parse(await response.json())
      if (result.profileId !== selection.profileId)
        throw new Error('Resposta de identidade fora do escopo solicitado.')
      return result
    },
  }
}
