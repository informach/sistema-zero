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
    async read(input, window) {
      const request = OwnParentSessionRequestSchema.parse(input),
        clock = window?.clock ?? options.clock,
        started = clock().getTime(),
        deadline = Math.min(started + 2000, window?.deadline ?? Infinity)
      let last = started
      const current = () => {
        const at = clock().getTime()
        if (![started, at, deadline].every(Number.isFinite) || at < last || at >= deadline)
          throw new LearningIdentityUnavailableError()
        last = at
        return at
      }
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new LearningIdentityUnavailableError()
      try {
        current()
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(Math.max(1, Math.ceil(deadline - current()))),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const proof = OwnParentSessionScopeSchema.parse(await response.json()),
          completed = current()
        if (
          !Number.isFinite(completed) ||
          completed < started ||
          completed >= deadline ||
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
