import {
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'

export function createOwnRegularSessionHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
  /** Prazo da pergunta (padrão 10 s); a reconferência do Multiplayer usa um curto. */
  timeoutMs?: number
}): OwnRegularSessionAuthority {
  if (!options.baseUrl?.trim() || !options.internalToken?.trim())
    return {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
    }
  const url = new URL('/auth/internal/own-regular-session', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de sessão inválida.')
  return {
    async read(input) {
      const request = OwnRegularSessionRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new LearningIdentityUnavailableError()
      try {
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const proof = OwnRegularSessionScopeSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < started ||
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
