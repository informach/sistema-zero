import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import {
  type StudioTeamPreviewSession,
  studioTeamLab,
  studioTeamPreviewTools,
} from '@sistemazero/member-shell/server/studio-team-preview'
import { canShowPythonCreation } from '@sistemazero/member-shell/server/studio-unlocks'
import { cache } from 'react'

// Menu e página no mesmo render compartilham a leitura, nunca entre sessões.
const previewOptions = cache(async () => (await import('./members')).studioFreeOptionsReadonly())

/**
 * Só para as portas do Estúdio. A faixa, as conquistas e os demais serviços continuam os do perfil.
 * A regra mora no member-shell (`server/studio-team-preview.ts`), a mesma que o Zappy usa (MP-52).
 */
export async function studioToolsForSession(
  learner: LearnerToolsView,
  session: StudioTeamPreviewSession,
  read: () => Promise<{ status: number; body: unknown }> = previewOptions,
): Promise<LearnerToolsView> {
  return studioTeamPreviewTools(learner, session, read)
}

/** O papel sozinho não basta. A paleta verificada alimenta as três portas da galeria. */
export function studioGalleryOptions(
  tools: LearnerToolsView,
  role: string | undefined,
  blocks: readonly string[],
) {
  // O laboratório do Multiplayer é o mesmo que o Zappy aceita (`studioTeamLab`, MP-52).
  const team = studioTeamLab(tools, role)
  const preview = team && process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'
  return {
    teamPreview: preview,
    showExamples: team,
    multiplayerLab: team,
    showPythonCreation: preview || canShowPythonCreation(undefined, blocks),
  }
}
