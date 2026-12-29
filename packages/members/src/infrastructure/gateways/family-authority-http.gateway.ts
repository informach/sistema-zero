import {
  FamilyAuthorityDecisionSchema,
  FamilyAuthorityRequestSchema,
} from '@sistemazero/core/family-identity'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'

/** Cliente privado de `/auth/internal/family-authority`; resposta estrita e sem cache. */
export function createFamilyAuthorityHttpGateway(options: {
  baseUrl: string
  internalToken: string
  clock: () => Date
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): FamilyAuthority {
  if (!options.internalToken.trim()) throw new Error('Token interno da família obrigatório.')
  const base = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  return {
    async authorize(input) {
      const request = FamilyAuthorityRequestSchema.parse(input)
      const start = options.clock().getTime()
      if (!Number.isFinite(start)) throw new ParentAuthorityUnavailableError()
      try {
        const response = await doFetch(`${base}/auth/internal/family-authority`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
          cache: 'no-store',
        })
        if (!response.ok) throw new Error(`Dependência familiar respondeu ${response.status}.`)
        const result = FamilyAuthorityDecisionSchema.parse(await response.json())
        const completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < start ||
          Date.parse(result.checkedAt) > completed ||
          Date.parse(result.validUntil) <= completed ||
          result.actor.userId !== request.actor.userId ||
          result.actor.sessionId !== request.actor.sessionId ||
          result.familyId !== request.familyId ||
          result.permission !== request.permission
        )
          throw new ParentAuthorityUnavailableError()
        return result
      } catch (cause) {
        throw new ParentAuthorityUnavailableError(cause)
      }
    },
  }
}
