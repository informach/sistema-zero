import 'server-only'
import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import { aiChatAllowed } from '../lib/kids-journey-access'
import { hasTool } from '../lib/learner-tools'
import type { MembersClient } from './clients'
import { type KidsCapabilityDecision, readKidsCapabilities } from './creative-apps-access'

interface ZappySession {
  role: string
}

/**
 * O Zappy no Estúdio: a ferramenta da faixa E a chave dos pais E a regra do Zappy da escola (E6)
 * (`body` = a gamificação).
 */
export function isStudioZappyAllowed(
  session: ZappySession | null | undefined,
  tools: LearnerToolsView | null,
  body?: Parameters<typeof aiChatAllowed>[0],
): boolean {
  return Boolean(session && tools && hasTool(tools, 'ai') && aiChatAllowed(body))
}

export async function getStudioZappyAccessForRequest(
  members: Pick<MembersClient, 'getGamification'>,
  session: ZappySession | null | undefined,
): Promise<KidsCapabilityDecision> {
  return session ? readKidsCapabilities(members, ['ai']) : 'locked'
}
