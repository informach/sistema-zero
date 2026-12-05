import 'server-only'
import {
  aiChatAllowed,
  hasKidsCapability,
  type KidsJourneyAccess,
} from '../lib/kids-journey-access'
import type { MembersClient } from './clients'
import { type KidsCapabilityDecision, readKidsCapabilities } from './creative-apps-access'

interface ZappySession {
  role: string
}

/**
 * O Zappy no Estúdio: a capacidade da Jornada E a chave dos pais E a regra do Zappy da escola (E6)
 * (`body` = a gamificação).
 */
export function isStudioZappyAllowed(
  session: ZappySession | null | undefined,
  journey: KidsJourneyAccess | null,
  body?: Parameters<typeof aiChatAllowed>[0],
): boolean {
  return Boolean(session && journey && hasKidsCapability(journey, 'ai') && aiChatAllowed(body))
}

export async function getStudioZappyAccessForRequest(
  members: Pick<MembersClient, 'getGamification'>,
  session: ZappySession | null | undefined,
): Promise<KidsCapabilityDecision> {
  return session ? readKidsCapabilities(members, ['ai']) : 'locked'
}
