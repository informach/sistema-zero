import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** Own regular administrator; Members rechecks Auth and the fixed authority window at every effect. */
export function conversationHistoryGatewayRoutes(transforms: Route['transforms']): Route[] {
  const routes: [string, 'GET' | 'POST', string, number][] = [
    ['index', 'GET', '', 0],
    ['capture', 'POST', '/plans', 4_096],
    ['plan', 'GET', '/plans/:planId', 0],
    ['case', 'POST', '/cases/inspect', 8_192],
    ['decision', 'POST', '/decisions', 16_384],
    ['backup', 'POST', '/backups', 8_192],
    ['import', 'POST', '/imports', 8_192],
    ['reconciliation', 'POST', '/reconciliations', 4_096],
    ['freeze', 'POST', '/source/freeze', 4_096],
    ['activate', 'POST', '/source/activate', 262_144],
  ]
  return routes.map<Route>(([id, method, path, maxBodyBytes]) => ({
    id: `members-admin-conversation-history-${id}`,
    methods: [method],
    pathPattern: `/members/admin/conversation-history${path}`,
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: method === 'GET' ? 60 : 20, windowMs: 60_000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes, audit: {} }),
  }))
}
