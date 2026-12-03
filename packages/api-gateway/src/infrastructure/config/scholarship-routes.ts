import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PATCH'

/**
 * Bolsas próprias (P1-09). A equipe lê, indica e retira a própria indicação; programa, orçamento,
 * aprovar, recusar, revogar, renovar e ler a justificativa são da administração (o Members confere
 * de novo no Auth e exige outra pessoa para aprovar). O resumo financeiro só traz agregados.
 * O responsável lê as bolsas da família na área dos pais; o Members exige a gestão familiar (D2).
 */
export function scholarshipGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES]
  const staffRoutes: [string, Method, string, string[], number, number][] = [
    ['libraries', 'GET', 'scholarship-libraries', admin, 60, 0],
    ['programs', 'GET', 'scholarship-programs', team, 60, 0],
    ['program-create', 'POST', 'scholarship-programs', admin, 20, 16_384],
    ['program-update', 'PATCH', 'scholarship-programs/:programId', admin, 20, 16_384],
    ['program-state', 'POST', 'scholarship-programs/:programId/state', admin, 20, 4_096],
    ['budget-add', 'POST', 'scholarship-programs/:programId/budgets', admin, 20, 4_096],
    ['budget-adjust', 'PATCH', 'scholarship-budgets/:budgetId', admin, 20, 4_096],
    ['awards', 'GET', 'scholarship-awards', team, 120, 0],
    ['award-nominate', 'POST', 'scholarship-awards', team, 30, 8_192],
    ['award-approve', 'POST', 'scholarship-awards/:awardId/approve', admin, 30, 4_096],
    ['award-reject', 'POST', 'scholarship-awards/:awardId/reject', admin, 30, 8_192],
    ['award-cancel', 'POST', 'scholarship-awards/:awardId/cancel', team, 30, 8_192],
    ['award-revoke', 'POST', 'scholarship-awards/:awardId/revoke', admin, 30, 8_192],
    ['award-renew', 'POST', 'scholarship-awards/:awardId/renew', admin, 30, 8_192],
    ['award-restricted', 'GET', 'scholarship-awards/:awardId/restricted', admin, 30, 0],
    ['award-history', 'GET', 'scholarship-awards/:awardId/history', team, 60, 0],
    ['finance', 'GET', 'scholarship-finance', team, 30, 0],
  ]
  return [
    ...staffRoutes.map<Route>(([id, method, path, roles, limit, maxBodyBytes]) => ({
      id: `members-scholarships-${id}`,
      methods: [method],
      pathPattern: `/members/admin/${path}`,
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles, statuses: ['active'] },
      transforms,
      rateLimit: { max: limit, windowMs: 60_000, by: 'principal' },
      ...(method === 'GET' ? {} : { maxBodyBytes, audit: {} }),
    })),
    {
      id: 'members-parents-family-scholarships',
      methods: ['GET'],
      pathPattern: '/members/parents/families/:familyId/scholarships',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
  ]
}
