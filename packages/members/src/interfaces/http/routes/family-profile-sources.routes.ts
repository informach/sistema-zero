import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { FamilyProfileSourcesQuerySchema } from '@sistemazero/core/profile-admission'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { FamilyProfileSourcesService } from '../../../application/profile-admission/family-profile-sources.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { assertInternalCaller, resolveUserId } from '../auth'

/** Área dos responsáveis (Kids `/pais`): fontes da família para criar um perfil (P1-02). */
export function familyProfileSourcesRoutes(deps: {
  service: Pick<FamilyProfileSourcesService, 'list'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/members/parents/families/:familyId/profile-sources',
      async ({ headers, params, query, set }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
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
        return deps.service.list(actor.data, params.familyId, query)
      },
      {
        params: t.Object({ familyId: t.String({ format: 'uuid' }) }),
        query: FamilyProfileSourcesQuerySchema.unwrap(),
      },
    )
}
