import { canonicalJson } from '@sistemazero/core/creations'
import {
  LearnerLegacyAccessOriginV2RequestSchema,
  LearnerLegacyAccessOriginV2ScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearnerLegacyAccessOriginAuthority } from '../../domain/ports/learner-legacy-access-origin-authority.port'

export function createLearnerLegacyAccessOriginHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): LearnerLegacyAccessOriginAuthority {
  if (!options.baseUrl?.trim() || !options.internalToken?.trim())
    return {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
    }
  const url = new URL('/auth/internal/learner-legacy-access-origin-v2', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL da origem legada inválida.')
  return {
    async read(input) {
      const request = LearnerLegacyAccessOriginV2RequestSchema.parse(input),
        started = options.clock().getTime()
      if (!Number.isFinite(started)) throw new LearningIdentityUnavailableError()
      try {
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken ?? '',
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(2000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const proof = LearnerLegacyAccessOriginV2ScopeSchema.parse(await response.json()),
          at = options.clock().getTime()
        if (
          !Number.isFinite(at) ||
          at < started ||
          at >= started + 2000 ||
          canonicalJson(proof.request) !== canonicalJson(request) ||
          (proof.state === 'resolved' &&
            (Date.parse(proof.checkedAt) > at || Date.parse(proof.validUntil) <= at))
        )
          throw new LearningIdentityUnavailableError()
        return proof
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
