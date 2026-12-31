import type { CreatorCapability, LearnerToolsView } from '@sistemazero/core/creator-tools'
import { STUDIO_UNRELEASED_EXTENSION_IDS } from '@sistemazero/core/studio/unreleased-extensions'

/**
 * A pré-visualização do Estúdio da equipe e o laboratório das extensões em construção: UMA regra,
 * usada pelas páginas do Estúdio do Kids (`community-kids/src/server/studio-preview.ts`) e pelo
 * Zappy (`routes/studio-zappy.ts`, MP-52). Antes da MP-52 a regra morava só no Kids, e o Zappy
 * não a via: a equipe abria o Multiplayer pelo laboratório do editor e o Zappy recusava o projeto
 * (`FORBIDDEN_EXTENSION`), porque as ferramentas do `/gamification/me` são as do perfil.
 *
 * Sem `server-only` de propósito: é uma função pura sobre o que o Members respondeu (o `read`).
 */
export type StudioTeamPreviewSession = {
  id: string
  role: string
  status: string
  act?: unknown
  activeProfile?: { accountId: string }
  kids?: { kind: string }
} | null

/**
 * Só para as portas do Estúdio. A faixa, as conquistas e os demais serviços continuam os do
 * perfil. O papel staff, num perfil, na staging, com a prova do Members (`teamPreview` das opções do
 * Estúdio livre), recebe o catálogo inteiro (`catalog: 'all'`) e o Estúdio, a Ponte e o Pro.
 */
export async function studioTeamPreviewTools(
  learner: LearnerToolsView,
  session: StudioTeamPreviewSession | undefined,
  read: () => Promise<{ status: number; body: unknown }>,
): Promise<LearnerToolsView> {
  if (
    process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging' ||
    !session?.activeProfile?.accountId ||
    session.activeProfile.accountId === session.id ||
    session.status !== 'active' ||
    session.act ||
    session.role !== 'staff' ||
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
  return fullStudioTools(learner)
}

/** Só a visão do Estúdio recebe o catálogo completo. As ferramentas da faixa ficam intactas. */
export function fullStudioTools(learner: LearnerToolsView): LearnerToolsView {
  const capabilities = new Set<CreatorCapability>(learner.capabilities)
  for (const key of ['studio', 'bridge', 'pro'] as const) capabilities.add(key)
  return { ...learner, capabilities: [...capabilities], catalog: 'all' }
}

/**
 * O laboratório das extensões em construção (o Multiplayer): o catálogo inteiro com papel de
 * staff. O passe administrativo do Família não habilita o laboratório. É a mesma regra do `multiplayerLab` da galeria do Kids, que liga a extensão no editor.
 */
export function studioTeamLab(tools: LearnerToolsView, role: string | undefined): boolean {
  return tools.catalog === 'all' && role === 'staff'
}

/**
 * As extensões em construção que o projeto declara e a pessoa ainda não pode usar. Enquanto o id
 * estiver em `STUDIO_UNRELEASED_EXTENSION_IDS`, só o laboratório da equipe usa a extensão; quando
 * ele sair da lista, nada é recusado aqui e vale a regra de sempre de cada caminho (no Clássico
 * JavaScript, as extensões liberadas pelos blocos conquistados).
 */
export function unreleasedExtensionsRefused(
  installed: readonly string[],
  teamLab: boolean,
  unreleased: readonly string[] = STUDIO_UNRELEASED_EXTENSION_IDS,
): string[] {
  if (teamLab) return []
  return [...new Set(installed.filter((id) => unreleased.includes(id)))]
}
