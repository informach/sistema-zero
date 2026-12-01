import {
  type FamilyAuthorityDecision,
  type FamilyAuthorityRequest,
  FamilyAuthorityRequestSchema,
} from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { requireInternalToken } from '../internal-auth'

/**
 * D2, somente S2S: autoridade familiar atual (gestão/cobrança). A borda pública nunca aceita um
 * ator adulto no corpo; o consumidor (Members/Funnel) envia o ator que o Gateway atestou.
 */
export function familyAuthorityRoutes(deps: {
  authority: {
    authorize(request: FamilyAuthorityRequest, now: Date): Promise<FamilyAuthorityDecision>
  }
  clock: () => Date
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/internal/family-authority',
    async ({ body, headers, set }) => {
      if (!deps.internalToken || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      return deps.authority.authorize(body, deps.clock())
    },
    { body: FamilyAuthorityRequestSchema.unwrap() },
  )
}
