import {
  ProfileCommercialOriginRequestSchema,
  ProfileCommercialOriginSchema,
} from '@sistemazero/core/profile-admission'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'

export function createProfileCommercialOriginGateway(options: {
  baseUrl?: string
  internalToken?: string
  fetchImpl?: typeof fetch
}) {
  return {
    async read(profileId: string) {
      if (!options.baseUrl || !options.internalToken) throw new LearningIdentityUnavailableError()
      const request = ProfileCommercialOriginRequestSchema.parse({
        purpose: 'profile_commercial_origin',
        profileId,
      })
      const response = await (options.fetchImpl ?? fetch)(
        `${options.baseUrl.replace(/\/$/, '')}/auth/internal/profile-commercial-origin`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(2000),
        },
      )
      if (!response.ok) throw new LearningIdentityUnavailableError()
      const proof = ProfileCommercialOriginSchema.parse(await response.json())
      if (proof.profileId !== profileId) throw new LearningIdentityUnavailableError()
      return proof
    },
  }
}
