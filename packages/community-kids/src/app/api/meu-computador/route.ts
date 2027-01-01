import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { rotaDoDisco } from '@sistemazero/member-shell/server/disco-pessoal'
import { getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const { GET, PUT } = rotaDoDisco('kids', getSession, async (session) => {
  const gam = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  return gam?.status === 200 ? (learnerToolsForSession(gam.body, session)?.band ?? null) : null
})
