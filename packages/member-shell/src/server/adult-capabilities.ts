import 'server-only'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { learnerIdentity } from '../lib/learner-identity'
import { hasTool, learnerToolsForSession } from '../lib/learner-tools'
import type { SessionUser } from '../lib/types'
import type { MembersClient } from './clients'
export async function hasAdultCapability(
  members: Pick<MembersClient, 'getGamification'>,
  user: SessionUser,
  capability: CreatorCapability,
) {
  if (!learnerIdentity(user, 'adult')) return false
  const progress = await members.getGamification().catch(() => null)
  // As ferramentas da faixa (Trilhas por faixa, T8): o adulto é Realizador.
  const tools = progress?.status === 200 ? learnerToolsForSession(progress.body, user) : null
  return tools !== null && hasTool(tools, capability)
}
