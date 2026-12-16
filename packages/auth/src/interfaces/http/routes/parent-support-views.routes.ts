import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { SupportChildViewService } from '../../../application/support-child-view/support-child-view.service'
import { resolveParentGatewaySession } from './parent-session'

/**
 * As últimas entradas da equipe na área da criança, para a família (Mesa da família, lote 6,
 * 16/12/2026). Só a sessão própria do responsável (suporte, perfil, Kids e desktop recusados pelo
 * `resolveParentGatewaySession`); o registro relê a sessão e a guarda `manage_consents`.
 */
export function parentSupportViewsRoutes(deps: {
  service: GuardianService
  views: Pick<SupportChildViewService, 'recentForParent'>
  internalToken: string | undefined
}) {
  return new Elysia().get(
    '/auth/parents/profiles/:id/support-views',
    async ({ headers, params, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      const { actor } = await resolveParentGatewaySession(headers, deps)
      return deps.views.recentForParent(actor, params.id)
    },
    { params: t.Object({ id: t.String({ pattern: IDENTITY_UUID_PATTERN }) }) },
  )
}
