import { ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import { HubShowcaseCursorSchema } from '@sistemazero/core/hub-subject-report'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import { createParentReportRoute } from './parent-report-source'
export function createParentGamesRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return createParentReportRoute(
    session,
    gateway,
    (params: { id: string }, request) => {
      const profile = IdentityUuidSchema.safeParse(params.id),
        query = new URL(request.url).searchParams
      if (
        !profile.success ||
        query.getAll('afterAt').length > 1 ||
        query.getAll('afterId').length > 1 ||
        query.has('afterAt') !== query.has('afterId')
      )
        return null
      const cursor = query.has('afterAt')
        ? HubShowcaseCursorSchema.safeParse({
            createdAt: query.get('afterAt'),
            id: query.get('afterId'),
          })
        : null
      if (cursor && !cursor.success) return null
      const suffix = cursor?.success
        ? `?${new URLSearchParams({ afterAt: cursor.data.createdAt, afterId: cursor.data.id })}`
        : ''
      return {
        path: `/members/parents/children/${profile.data}/games${suffix}`,
        parse(body: unknown) {
          const result = ParentGamesSchema.safeParse(body)
          return result.success && result.data.profileId === profile.data ? result.data : null
        },
      }
    },
    ['afterAt', 'afterId'],
  )
}
