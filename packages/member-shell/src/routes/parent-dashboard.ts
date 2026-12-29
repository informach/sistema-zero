import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import { createParentReportRoute } from './parent-report-source'

export function createParentDashboardRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return createParentReportRoute(session, gateway, (params: { id: string }) => {
    const profile = IdentityUuidSchema.safeParse(params.id)
    if (!profile.success) return null
    return {
      path: `/members/parents/children/${profile.data}/dashboard`,
      parse(body: unknown) {
        const parsed = ParentDashboardSchema.safeParse(body)
        return parsed.success && parsed.data.profileId === profile.data ? parsed.data : null
      },
    }
  })
}
