import { gatewayFetch } from '@/server/gateway'
import { createMultiplayerAdminHandler } from '@/server/multiplayer-admin'
import { getSession } from '@/server/session'
import { batchGetProfiles, batchGetUsers } from '@/server/users'

// MP-48: o Admin › Conteúdo › Multiplayer. Só as operações cadastradas em
// `lib/multiplayer-admin-route-policy.ts`; o resto é 404 aqui mesmo.
const handler = createMultiplayerAdminHandler({
  gatewayFetch,
  session: async () => {
    const user = await getSession()
    return user ? { status: user.status, role: user.role } : null
  },
  profiles: batchGetProfiles,
  users: batchGetUsers,
})
export const GET = handler
export const POST = handler
