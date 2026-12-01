import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { GuardianCoverageService } from '../../../application/access-rights/guardian-coverage.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { assertInternalCaller, resolveUserId } from '../auth'

/**
 * Área dos responsáveis (Kids `/pais`): o que cobre cada perfil acompanhado, sem `fullPlan`.
 * A tela desta leitura é da P1-18; o responsável só vê perfil com `read_progress` atual.
 */
export function familyAccessRoutes(deps: {
  service: Pick<GuardianCoverageService, 'familyAccess'>
  internalToken: string | undefined
}) {
  return new Elysia().get(
    '/members/parents/family-access',
    async ({ headers, query, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (
        headers['x-auth-account-id'] ||
        headers['x-auth-kids-context'] !== 'parent' ||
        headers['x-auth-impersonator-id']
      )
        throw new AccessDeniedError('Use a sessão do responsável na área dos pais.')
      const actor = ParentProfileActorSchema.safeParse({
        userId: resolveUserId(headers),
        sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId],
      })
      if (!actor.success) throw new AccessDeniedError('Entre novamente na área dos responsáveis.')
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.familyAccess(actor.data, query.profileId)
    },
    { query: t.Object({ profileId: t.String({ format: 'uuid' }) }) },
  )
}
