import { FamilyShowcaseRosterRequestSchema } from '@sistemazero/core/family-membership'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { FamilyShowcaseRosterService } from '../../../application/family/family-showcase-roster.service'
import { requireInternalToken } from '../internal-auth'

/**
 * `POST /auth/internal/family-showcase-roster`: só S2S (o Hub chama direto, fora do Gateway).
 * A borda pública nunca aceita um ator parental no corpo; o Auth revalida a sessão.
 */
export function familyShowcaseRosterRoutes(deps: {
  service: FamilyShowcaseRosterService
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/internal/family-showcase-roster',
    async ({ body, headers, set }) => {
      if (!deps.internalToken || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.execute(body)
    },
    // O schema estrito do core direto (Standard Schema): campo a mais é 400, não some calado.
    { body: FamilyShowcaseRosterRequestSchema },
  )
}
