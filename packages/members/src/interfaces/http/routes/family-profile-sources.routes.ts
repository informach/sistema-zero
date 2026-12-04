import { UnauthorizedError } from '@sistemazero/core/http'
import { FamilyProfileSourcesQuerySchema } from '@sistemazero/core/profile-admission'
import { Elysia, t } from 'elysia'
import type { FamilyProfileSourcesService } from '../../../application/profile-admission/family-profile-sources.service'
import { assertInternalCaller } from '../auth'
import { resolveParentActor } from '../parent-actor'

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
        const actor = resolveParentActor(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.list(actor, params.familyId, query)
      },
      {
        params: t.Object({ familyId: t.String({ format: 'uuid' }) }),
        query: FamilyProfileSourcesQuerySchema.unwrap(),
      },
    )
}
