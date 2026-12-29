import { EditLearnerProfileDetailsCommandSchema } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { LearnerProfileDetailsService } from '../../../application/profiles/learner-profile-details.service'
import type { TokenIssuer } from '../../../domain/ports/token-issuer.port'
import { extractBearer } from '../auth'
import { requireInternalToken } from '../internal-auth'

/** O alvo vem do token assinado, nunca do body ou dos headers de identidade enviados pelo cliente. */
export function learnerProfileDetailsRoutes(deps: {
  service: LearnerProfileDetailsService
  tokenIssuer: TokenIssuer
  internalToken: string | undefined
}) {
  async function claims(headers: Record<string, string | undefined>) {
    if (!deps.internalToken) throw new UnauthorizedError('Origem interna inválida.')
    requireInternalToken(headers, deps.internalToken)
    const token = extractBearer(headers.authorization),
      claims = token ? await deps.tokenIssuer.verifyAccessToken(token) : null
    if (!claims) throw new UnauthorizedError('Entre novamente para continuar.')
    return claims
  }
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
