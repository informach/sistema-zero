import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import type { StudioTier } from '@sistemazero/member-shell/lib/studio-tier'
import { studioTierFromTools } from '@sistemazero/member-shell/server/studio-unlocks'
import type { StudioUnlocksResult } from '@/lib/studio-cta'

/** A ferramenta que falta na faixa (`band`) é diferente da paleta de cursos vazia (`no-blocks`). */
export type StudioLockReason = 'band' | 'no-blocks'

export type StudioGate =
  | { kind: 'unavailable' }
  | { kind: 'locked'; reason: StudioLockReason }
  | { kind: 'open'; tier: StudioTier }

/**
 * Sem as ferramentas (leitura falhou) = indisponível; sem o Estúdio na faixa = trava da faixa
 * (`band`). A equipe (`catalog: 'all'`) ignora o currículo; quem aprende precisa da paleta de
 * blocos conquistados lida com sucesso.
 */
export function studioGate(
  tools: LearnerToolsView | null,
  unlocks: StudioUnlocksResult | null,
): StudioGate {
  if (!tools) return { kind: 'unavailable' }
  const semLista = studioTierFromTools(tools, [])
  if (!semLista.freeStudio) return { kind: 'locked', reason: 'band' }
  if (!semLista.allowBlocks) return { kind: 'open', tier: semLista }
  if (unlocks?.status !== 200 || !unlocks.body) return { kind: 'unavailable' }
  const tier = studioTierFromTools(tools, unlocks.body.blocks)
  if (!tier.hasPalette) return { kind: 'locked', reason: 'no-blocks' }
  return { kind: 'open', tier }
}
