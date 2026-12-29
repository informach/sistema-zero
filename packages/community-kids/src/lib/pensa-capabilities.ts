import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import { canOpenFreeStudio, type StudioUnlocksResult } from './studio-cta'

/**
 * A posse do produto é necessária, mas não suficiente: qualquer entrada vinda
 * do Pensa/Pinta precisa respeitar o mesmo gate usado por `/estudio` (ferramentas da faixa e
 * blocos conquistados). A régua é a do `canOpenFreeStudio`.
 */
export function canOpenPensaStudioTask({
  studioProductOwned,
  tools,
  unlocks,
}: {
  studioProductOwned: boolean
  tools: LearnerToolsView | null
  unlocks: StudioUnlocksResult | null
}): boolean {
  return canOpenFreeStudio(studioProductOwned, tools, unlocks)
}
