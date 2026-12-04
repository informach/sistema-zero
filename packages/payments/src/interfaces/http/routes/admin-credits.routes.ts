import { Elysia, t } from 'elysia'
import type { DrizzleCreditApplicationRepository } from '../../../infrastructure/persistence/drizzle/credit-application.repository'
import { requireAdmin } from '../admin-auth'

/**
 * Crédito de uma conta para a ficha da família no admin (melhoria do admin, Lote 6): saldo,
 * movimentos e aplicações. Só leitura; a equipe lê, como as outras leituras do painel.
 */
export function adminCreditsRoutes(deps: {
  credits: Pick<DrizzleCreditApplicationRepository, 'accountSummary'>
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  return new Elysia({ prefix: '/payments/admin/credits' })
    .onBeforeHandle(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
    })
    .get('/accounts/:accountId', ({ params }) => deps.credits.accountSummary(params.accountId), {
      params: t.Object({ accountId: t.String({ format: 'uuid' }) }),
    })
}
