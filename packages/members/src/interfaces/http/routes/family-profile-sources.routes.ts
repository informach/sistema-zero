import { UnauthorizedError } from '@sistemazero/core/http'
import {
  FamilyProfileAllocationChoiceSchema,
  FamilyProfileAllocationQuerySchema,
  FamilyProfileAllocationReleaseSchema,
  FamilyProfileSourcesQuerySchema,
} from '@sistemazero/core/profile-admission'
import { Elysia, t } from 'elysia'
import type { FamilyProfileAllocationsService } from '../../../application/profile-admission/family-profile-allocations.service'
import type { FamilyProfileSourcesService } from '../../../application/profile-admission/family-profile-sources.service'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { assertInternalCaller } from '../auth'
import { resolveParentActor } from '../parent-actor'

/** Área dos responsáveis (Kids `/pais`): fontes da família para criar um perfil (P1-02). */
export function familyProfileSourcesRoutes(deps: {
  service: Pick<FamilyProfileSourcesService, 'list'>
  internalToken: string | undefined
  allocations?: Pick<FamilyProfileAllocationsService, 'list' | 'allocate' | 'release'>
}) {
  const params = t.Object({ familyId: t.String({ format: 'uuid' }) })
  function actor(headers: Record<string, string | undefined>) {
    if (!deps.internalToken?.trim()) throw new UnauthorizedError('Origem interna não configurada.')
    assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    return resolveParentActor(headers)
  }
  const allocations = () => {
    if (!deps.allocations) throw new ParentAuthorityUnavailableError()
    return deps.allocations
  }
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/members/parents/families/:familyId/profile-allocations',
      ({ headers, params, query }) => allocations().list(actor(headers), params.familyId, query),
      { params, query: FamilyProfileAllocationQuerySchema },
    )
    .post(
      '/members/parents/families/:familyId/profile-allocations',
      ({ headers, params, body }) => allocations().allocate(actor(headers), params.familyId, body),
      { params, body: FamilyProfileAllocationChoiceSchema },
    )
    .post(
      '/members/parents/families/:familyId/profile-allocations/release',
      ({ headers, params, body }) => allocations().release(actor(headers), params.familyId, body),
      { params, body: FamilyProfileAllocationReleaseSchema },
    )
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
