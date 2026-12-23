import { gatewayFetch } from '@/server/gateway'
import { testAccountIds } from '@/server/learning-indicators'
import { createMultiplayerAdminHandler, findPeopleByName } from '@/server/multiplayer-admin'
import { getSession } from '@/server/session'
import { batchGetProfiles, batchGetUsers, listUsers, searchProfiles } from '@/server/users'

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
  findPeople: (q) =>
    findPeopleByName(q, {
      searchProfiles: (input) => searchProfiles(input),
      searchUsers: (input) => listUsers(input),
    }),
  // As contas de teste dos indicadores (marcadas no Payments, as só por e-mail achadas no Auth).
  testAccounts: testAccountIds,
})
export const GET = handler
export const POST = handler
