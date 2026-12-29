import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Direitos positivos (P1-03). A equipe lê o estado e a cobertura de um perfil; só a administração
 * concede ou revoga (o Members confere de novo, inclusive sessão de suporte). O responsável lê a
 * cobertura do próprio perfil acompanhado na área dos pais (`/members/parents/*`, já liberada
 * para a sessão de responsável pela política do Kids; o Members exige `read_progress` atual).
 * As rotas privadas `/members/internal/access/*` (produtores de fonte) não passam pela borda.
 */
export function accessRightsGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    ...(['GET', 'POST'] as const).map<Route>((method) => ({
      id: `members-parents-family-profile-allocations-${method.toLowerCase()}`,
      methods: [method],
      pathPattern: '/members/parents/families/:familyId/profile-allocations',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60000, by: 'principal' },
      ...(method === 'POST' ? { maxBodyBytes: 8192, audit: {} } : {}),
    })),
    {
      id: 'members-parents-family-profile-allocation-release',
      methods: ['POST'],
      pathPattern: '/members/parents/families/:familyId/profile-allocations/release',
      maxBodyBytes: 8192,
      audit: {},
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60000, by: 'principal' },
    },
    ...[
      ['profile', 'GET', 'profiles/:profileId', 120],
      ['coverage', 'POST', 'coverage', 60],
      ['shadow', 'GET', 'shadow', 30],
      ['legacy-inventory', 'GET', 'legacy-inventory', 10],
      ['legacy-migration', 'POST', 'legacy-migrations', 10],
      ['manual-grant', 'POST', 'manual-grants', 30],
      ['manual-revoke', 'POST', 'manual-grants/:sourceId/revoke', 30],
    ].map<Route>(([id, method, path, limit]) => {
      const write = String(id).startsWith('manual-') || id === 'legacy-migration'
      return {
        id: `members-access-rights-${id}`,
        methods: [method === 'GET' ? 'GET' : 'POST'],
        pathPattern: `/members/admin/access-rights/${path}`,
        service: 'members',
        auth: { required: true, mode: 'any', strategies: ['jwt'] },
        authorize: {
          roles: write ? [...TEAM_ADMIN_ROLES] : [...TEAM_ROLES],
          statuses: ['active'],
        },
        transforms,
        rateLimit: { max: Number(limit), windowMs: 60_000, by: 'principal' },
        ...(method === 'POST' ? { maxBodyBytes: 8192 } : {}),
        ...(write ? { audit: {} } : {}),
      }
    }),
    {
      id: 'members-parents-family-access',
      methods: ['GET'],
      pathPattern: '/members/parents/family-access',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // P1-02: fontes da família para criar perfil; o Members exige a gestão atestada pelo Auth (D2).
      id: 'members-parents-family-profile-sources',
      methods: ['GET'],
      pathPattern: '/members/parents/families/:familyId/profile-sources',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
  ]
}
