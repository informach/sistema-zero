import { canonicalJson } from '@sistemazero/core/creations'
import {
  LearnerCertificateIdentityRequestSchema,
  LearnerCertificateIdentityScopeSchema,
} from '@sistemazero/core/learning-identity/certificate'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearnerCertificateIdentityAuthority } from '../../domain/ports/learner-certificate-identity-authority.port'

export function createLearnerCertificateIdentityHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): LearnerCertificateIdentityAuthority {
  if (!options.baseUrl?.trim() || !options.internalToken?.trim())
    return {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
    }
  const url = new URL('/auth/internal/learner-certificate-identity', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL da identidade do certificado inválida.')
  return {
    async read(input) {
      const request = LearnerCertificateIdentityRequestSchema.parse(input),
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
          signal: AbortSignal.timeout(2000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const proof = LearnerCertificateIdentityScopeSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < started ||
          completed >= started + 2000 ||
          canonicalJson(proof.request) !== canonicalJson(request) ||
          (proof.state === 'resolved' &&
            (proof.identity.profileId !== request.actor.profileId ||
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
