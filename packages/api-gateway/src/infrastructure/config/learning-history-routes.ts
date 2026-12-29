import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Classification of legacy lesson facts (P1-02, A1+A2 step 1). Administration only, read and write:
 * the Members asks Auth again for the current admin authority on every request. Decisions carry up
 * to 50 reviewed subjects (1 MiB, same as the Members limit); the Admin splits larger batches.
 */
export function learningHistoryGatewayRoutes(transforms: Route['transforms']): Route[] {
  const routes: [string, 'GET' | 'POST', string, number, number][] = [
    ['coverage', 'GET', 'coverage', 20, 0],
    ['plan-capture', 'POST', 'plans', 20, 4_096],
    ['plan', 'GET', 'plans/:planId', 60, 0],
    ['plan-preview', 'GET', 'plans/:planId/preview', 30, 0],
    ['decisions', 'POST', 'decisions', 30, 1_048_576],
  ]
  return routes.map<Route>(([id, method, path, limit, maxBodyBytes]) => ({
    id: `members-admin-learning-history-${id}`,
    methods: [method],
    pathPattern: `/members/admin/learning-history/${path}`,
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: limit, windowMs: 60_000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes, audit: {} }),
    // Up to 50 sequential items, each with its own Auth inspection and a transaction inside that
    // 2 s window (one Auth round trip plus one short transaction per item).
    ...(id === 'decisions' ? { timeoutMs: 120_000 } : {}),
  }))
}
