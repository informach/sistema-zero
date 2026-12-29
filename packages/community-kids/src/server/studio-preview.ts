import type { CreatorCapability, LearnerToolsView } from '@sistemazero/core/creator-tools'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'

import { canShowPythonCreation } from '@sistemazero/member-shell/server/studio-unlocks'
import { cache } from 'react'

// Menu e página no mesmo render compartilham a leitura, nunca entre sessões.
const previewOptions = cache(async () => (await import('./members')).studioFreeOptionsReadonly())

type Session = {
  id: string
  role: string
  status: string
  act?: unknown
  activeProfile?: { accountId: string }
  kids?: { kind: string }
}

/** Só para as portas do Estúdio. A faixa, as conquistas e os demais serviços continuam os do perfil. */
export async function studioToolsForSession(
  learner: LearnerToolsView,
  session: Session | null,
  read: () => Promise<{ status: number; body: unknown }> = previewOptions,
): Promise<LearnerToolsView> {
  if (
    process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging' ||
    !session?.activeProfile?.accountId ||
    session.activeProfile.accountId === session.id ||
    session.status !== 'active' ||
    session.act ||
    !isPrivilegedRole(session.role) ||
    (session.kids && session.kids.kind !== 'student')
  )
    return learner
  const response = await read().catch(() => null)
  const options = response?.body
  if (
    response?.status !== 200 ||
    !options ||
    typeof options !== 'object' ||
    !('teamPreview' in options) ||
    options.teamPreview !== true
  )
    return learner
  const capabilities = new Set<CreatorCapability>(learner.capabilities)
  for (const key of ['studio', 'bridge', 'pro'] as const) capabilities.add(key)
  return { ...learner, capabilities: [...capabilities], catalog: 'all' }
}

/** O papel sozinho não basta. A paleta verificada alimenta as três portas da galeria. */
export function studioGalleryOptions(
  tools: LearnerToolsView,
  role: string | undefined,
  blocks: readonly string[],
) {
  const team = tools.catalog === 'all' && isPrivilegedRole(role)
  const preview = team && process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'
  return {
    previewWorld3D: preview,
    showExamples: team,
    multiplayerLab: team,
    showPythonCreation: preview || canShowPythonCreation(undefined, blocks),
  }
}
