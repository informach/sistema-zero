import 'server-only'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { aiChatAllowed } from '../lib/kids-journey-access'
import { hasTool, learnerTools } from '../lib/learner-tools'
import type { MembersClient } from './clients'

export type KidsCapabilityDecision = 'allowed' | 'locked' | 'unavailable'

/**
 * As ferramentas da faixa (`tools` do Members) decidem; a posse do produto e o currículo continuam
 * portões à parte. Nunca deduz direito pelo papel ou pelo posto.
 */
export async function readKidsCapabilities(
  members: Pick<MembersClient, 'getGamification'>,
  capabilities: readonly CreatorCapability[],
): Promise<KidsCapabilityDecision> {
  // Copiada antes de esperar o Members: quem chama não pode mudar a régua no meio da conferência.
  const required = [...capabilities]
  try {
    const result = await members.getGamification()
    if (result.status !== 200) return 'unavailable'
    const tools = learnerTools(result.body)
    if (!tools) return 'unavailable'
    // A conversa com IA desligada pelos pais ou pela regra da escola (E6) fecha o que pede `ai`.
    if (required.includes('ai') && !aiChatAllowed(result.body)) return 'locked'
    return required.every((capability) => hasTool(tools, capability)) ? 'allowed' : 'locked'
  } catch {
    return 'unavailable'
  }
}
