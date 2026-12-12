import { canonicalJson } from '@sistemazero/core/creations'
import {
  OWNED_LEARNING_PROFILE_PATH,
  type OwnedLearningProfileRequest,
  OwnedLearningProfileRequestSchema,
  type OwnedLearningProfileScope,
  OwnedLearningProfileScopeSchema,
} from '@sistemazero/core/learning-identity'
import {
  type LearnerCertificateIdentityRequest,
  LearnerCertificateIdentityRequestSchema,
  type LearnerCertificateIdentityScope,
  LearnerCertificateIdentityScopeSchema,
} from '@sistemazero/core/learning-identity/certificate'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearnerCertificateIdentityAuthority } from '../../domain/ports/learner-certificate-identity-authority.port'

export function createLearnerCertificateIdentityHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): Required<LearnerCertificateIdentityAuthority> {
  if (!options.baseUrl?.trim() || !options.internalToken?.trim())
    return {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
      readOwned: async () => {
        throw new LearningIdentityUnavailableError()
      },
    }
  const base = new URL(options.baseUrl)
  if (!['http:', 'https:'].includes(base.protocol))
    throw new Error('URL da identidade do certificado inválida.')
  async function post(path: string, request: unknown) {
    const started = options.clock().getTime()
    if (!options.internalToken?.trim() || !Number.isFinite(started))
      throw new LearningIdentityUnavailableError()
    const url = new URL(path, base)
    const response = await (options.fetchImpl ?? fetch)(url, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: { 'content-type': 'application/json', 'x-internal-token': options.internalToken },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(2000),
    })
    if (response.status !== 200) throw new LearningIdentityUnavailableError()
    const raw = await response.json(),
      completed = options.clock().getTime()
    if (!Number.isFinite(completed) || completed < started || completed >= started + 2000)
      throw new LearningIdentityUnavailableError()
    return { raw, completed }
  }
  function accept(
    proof: LearnerCertificateIdentityScope | OwnedLearningProfileScope,
    request: LearnerCertificateIdentityRequest | OwnedLearningProfileRequest,
    completed: number,
  ) {
    if (
      canonicalJson(proof.request) !== canonicalJson(request) ||
      (proof.state === 'resolved' &&
        (proof.identity.profileId !== request.actor.profileId ||
          Date.parse(proof.checkedAt) > completed ||
          Date.parse(proof.validUntil) <= completed))
    )
      throw new LearningIdentityUnavailableError()
  }
  return {
    async read(input) {
      const request = LearnerCertificateIdentityRequestSchema.parse(input),
        path = '/auth/internal/learner-certificate-identity'
      try {
        const { raw, completed } = await post(path, request),
          proof = LearnerCertificateIdentityScopeSchema.parse(raw)
        accept(proof, request, completed)
        return proof
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
    async readOwned(input) {
      const request = OwnedLearningProfileRequestSchema.parse(input)
      if (request.includeCertificateIdentity !== true) throw new LearningIdentityUnavailableError()
      try {
        const { raw, completed } = await post(OWNED_LEARNING_PROFILE_PATH, request),
          proof = OwnedLearningProfileScopeSchema.parse(raw)
        accept(proof, request, completed)
        return proof
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
