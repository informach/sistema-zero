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
      // Revisão do C3: rede, prazo e resposta torta também são "o Auth não respondeu", a mesma
      // indisponibilidade tipada (nunca um 500 cru nem uma decisão sem a classificação).
      let response: Response
      try {
        response = await (options.fetchImpl ?? fetch)(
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
      } catch (cause) {
        throw new LearningIdentityUnavailableError(cause)
      }
      if (!response.ok) throw new LearningIdentityUnavailableError()
      const proof = ProfileCommercialOriginSchema.safeParse(await response.json().catch(() => null))
      if (!proof.success || proof.data.profileId !== profileId)
        throw new LearningIdentityUnavailableError()
      return proof.data
    },
  }
}
