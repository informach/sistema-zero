import { Elysia, t } from 'elysia'
import type { GuardianCoverageService } from '../../../application/access-rights/guardian-coverage.service'
import { assertInternalCaller } from '../auth'
import { resolveParentActor } from '../parent-actor'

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
      const actor = resolveParentActor(headers)
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.familyAccess(actor, query.profileId)
    },
    { query: t.Object({ profileId: t.String({ format: 'uuid' }) }) },
  )
}
