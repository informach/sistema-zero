import { ParentCourseProgressSchema } from '@sistemazero/core/family-identity/parent-progress'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import { createParentReportRoute } from './parent-report-source'

export function createParentCourseProgressRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return createParentReportRoute(session, gateway, (params: { id: string; courseId: string }) => {
    const profile = IdentityUuidSchema.safeParse(params.id),
      course = IdentityUuidSchema.safeParse(params.courseId)
    if (!profile.success || !course.success) return null
    return {
      path: `/members/parents/children/${profile.data}/courses/${course.data}/progress`,
      parse(body: unknown) {
        const parsed = ParentCourseProgressSchema.safeParse(body)
        return parsed.success &&
          parsed.data.profileId === profile.data &&
          parsed.data.courseId === course.data
          ? parsed.data
          : null
      },
    }
  })
}
