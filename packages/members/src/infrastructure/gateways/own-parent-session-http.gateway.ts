import {
  OwnParentSessionRequestSchema,
  OwnParentSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { OwnParentSessionAuthority } from '../../domain/ports/own-parent-session-authority.port'

export function createOwnParentSessionHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): OwnParentSessionAuthority {
  if (!options.baseUrl?.trim() || !options.internalToken?.trim())
    return {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
    }
  const url = new URL('/auth/internal/own-parent-session', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL da sessão parental inválida.')
  return {
    async read(input) {
      const request = OwnParentSessionRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new LearningIdentityUnavailableError()
      try {
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(2000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const proof = OwnParentSessionScopeSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < started ||
          completed >= started + 2000 ||
          canonicalJson(proof.request) !== canonicalJson(request) ||
          (proof.state === 'resolved' &&
            (proof.accountId !== request.actor.userId ||
              Date.parse(proof.checkedAt) > completed ||
              Date.parse(proof.validUntil) <= completed))
        )
          throw new LearningIdentityUnavailableError()
        return proof
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
