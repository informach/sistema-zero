import { isProfessorRole, isTeamRole } from '@/lib/types'
import { gatewayFetch } from '@/server/gateway'
import { createAdminLiveHandler } from '@/server/live-admin-proxy'
import { getSession } from '@/server/session'

const handler = createAdminLiveHandler({
  gatewayFetch,
  session: async () => {
    const user = await getSession()
    // A professora (papel `professor`): o gateway só a deixa nas rotas de condução, ajuda e
    // gravação, e o members confere o escopo dela em cada turma.
    return user
      ? {
          active: user.status === 'active' && (isTeamRole(user.role) || isProfessorRole(user.role)),
        }
      : null
  },
})
export const GET = handler
export const POST = handler
export const PATCH = handler
