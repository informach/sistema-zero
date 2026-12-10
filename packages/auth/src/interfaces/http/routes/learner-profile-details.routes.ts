import { EditLearnerProfileDetailsCommandSchema } from '@sistemazero/core/family-identity'
import { Elysia } from 'elysia'
import type { LearnerProfileDetailsService } from '../../../application/profiles/learner-profile-details.service'
import type { TokenIssuer } from '../../../domain/ports/token-issuer.port'
import { readInternalBearerClaims } from '../internal-bearer-session'

/** O alvo vem do token assinado, nunca do body ou dos headers de identidade enviados pelo cliente. */
export function learnerProfileDetailsRoutes(deps: {
  service: LearnerProfileDetailsService
  tokenIssuer: TokenIssuer
  internalToken: string | undefined
}) {
  const claims = (headers: Record<string, string | undefined>) =>
    readInternalBearerClaims(headers, deps.tokenIssuer, deps.internalToken)
  return new Elysia()
    .get('/auth/kids/profile/details', async ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.read(await claims(headers))
    })
    .patch(
      '/auth/kids/profile/details',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.edit(await claims(headers), body)
      },
      { body: EditLearnerProfileDetailsCommandSchema.unwrap() },
    )
}
