import { createLiveRouteHandler } from '@sistemazero/member-shell/routes/live'
import { isProfessorRole, isTeamRole } from '@/lib/types'
import { gatewayFetch } from '@/server/gateway'
import { getSession } from '@/server/session'

const handler = createLiveRouteHandler({
  scope: 'teacher',
  gatewayFetch,
  session: async () => {
    const user = await getSession()
    // A professora (papel `professor`) também conduz: o members confere o escopo de cada turma.
    return user?.status === 'active' && (isTeamRole(user.role) || isProfessorRole(user.role))
      ? { readonly: false }
      : null
  },
})
export const GET = handler
export const POST = handler
export const PUT = handler
