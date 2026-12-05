import 'server-only'
import type { KidsCreatorCapability } from '@sistemazero/core/journey'
import { aiChatAllowed, hasKidsCapability, kidsJourneyAccess } from '../lib/kids-journey-access'
import type { MembersClient } from './clients'

export type KidsCapabilityDecision = 'allowed' | 'locked' | 'unavailable'

/** Product ownership and contextual curriculum remain separate gates. Never infer rights from role/rank. */
export async function readKidsCapabilities(
  members: Pick<MembersClient, 'getGamification'>,
  capabilities: readonly KidsCreatorCapability[],
): Promise<KidsCapabilityDecision> {
  const required = [...capabilities]
  try {
    const result = await members.getGamification()
    if (result.status !== 200) return 'unavailable'
    const journey = kidsJourneyAccess(result.body)
    if (!journey) return 'unavailable'
    // A conversa com IA desligada pelos pais ou pela regra da escola (E6) fecha o que pede `ai`,
    // sem mexer na Jornada.
    if (required.includes('ai') && !aiChatAllowed(result.body)) return 'locked'
    return required.every((capability) => hasKidsCapability(journey, capability))
      ? 'allowed'
      : 'locked'
  } catch {
    return 'unavailable'
  }
}
