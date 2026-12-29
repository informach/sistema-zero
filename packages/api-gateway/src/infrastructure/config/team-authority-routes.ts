import { TEAM_ROLES } from '@sistemazero/core/identity'
import { TEAM_OPERATION_AUTHORITY_PATH } from '@sistemazero/core/team-operations/authority'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
export function teamAuthorityGatewayRoutes(
  authTransforms: Route['transforms'],
  helpdeskTransforms: Route['transforms'],
): Route[] {
  return [
    {
      id: 'auth-team-operation-authority',
      telemetry: 'protected',
      methods: ['POST'],
      pathPattern: TEAM_OPERATION_AUTHORITY_PATH,
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['helpdesk'] },
      transforms: authTransforms,
      maxBodyBytes: 16384,
      rateLimit: { max: 600, windowMs: 60000, by: 'principal' },
    },
    {
      id: 'helpdesk-team-owners-resolve',
      telemetry: 'protected',
      methods: ['POST'],
      pathPattern: '/helpdesk/team/owners/resolve',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: helpdeskTransforms,
      maxBodyBytes: 150000,
      rateLimit: { max: 240, windowMs: 60000, by: 'principal' },
    },
  ]
}
