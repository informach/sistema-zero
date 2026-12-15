/**
 * "Fazer no Estúdio" do Pensa Faísca (15/12/2026): cria E PERSISTE o projeto da Cena Viva de uma
 * ideia, ou acha o que já existe. Subpath `@sistemazero/studio/pensa-cena`, no molde do
 * `pinta-game` (`buildTilemapGameProject`): o host chama da página do Pensa e navega para
 * `/estudio?projeto=<id>`.
 *
 * O id é estável por quadro (`ideia-<32 hex>`): a segunda vez abre o MESMO projeto, com o que a
 * criança já programou. O palco nunca é sobrescrito por aqui (mudar o quadro depois não apaga os
 * blocos); a faixa "Minha ideia" do editor lê a história de novo a cada abertura.
 */
import type { PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import {
  cenaVivaIRFromPensaStory,
  pensaIdeaProjectId,
} from '../official-extensions/cena-viva/pensaStory'
import type { CenaStageKind } from '../official-extensions/cena-viva/stage'
import { loadProjectSummaryById, persistProject } from '../state/persistence'
import { captureProjectStorageScope, getProjectStorageScope } from '../state/projectStorageRuntime'
import { sanitizeProjectName } from '../state/projectValidation'
import { buildProjectFromIR } from './projectFromIR'

export { pensaIdeaProjectId }

export interface PensaCenaProjectResult {
  id: string
  /** `true` quando o projeto nasceu agora; `false` quando a ideia já tinha projeto. */
  created: boolean
}

export async function openCenaProjectFromPensaStory(
  story: PensaFaiscaStory,
  options: {
    boardId: string
    palco?: CenaStageKind
    namespace?: string
    signal?: AbortSignal
    /** No primeiro acesso neste aparelho, o host consulta a conta antes de semear o palco. */
    existsInCloud?: (id: string) => Promise<boolean>
  },
): Promise<PensaCenaProjectResult> {
  const scope =
    options.namespace === undefined
      ? captureProjectStorageScope()
      : getProjectStorageScope(options.namespace)
  const { signal } = options
  signal?.throwIfAborted()
  const id = pensaIdeaProjectId(options.boardId)
  if (await loadProjectSummaryById(id, scope)) return { id, created: false }
  signal?.throwIfAborted()
  if (options.existsInCloud) {
    // O Estúdio restaura o jogo remoto ao entrar. Uma cópia vazia com o mesmo id
    // faria a abertura preferir o palco local e geraria um conflito artificial.
    const remote = await options.existsInCloud(id)
    signal?.throwIfAborted()
    if (remote || (await loadProjectSummaryById(id, scope))) return { id, created: false }
    signal?.throwIfAborted()
  }
  const name = sanitizeProjectName(story.titulo.trim() || 'Minha ideia')
  const project = {
    ...buildProjectFromIR(name, cenaVivaIRFromPensaStory(story, options.palco ?? '2d')),
    id,
  }
  await persistProject(project, {}, scope)
  return { id, created: true }
}

/**
 * O selo "No Estúdio" da galeria do Pensa Faísca: dos quadros pedidos, os que já têm o projeto
 * da ideia (`ideia-<32 hex>`) neste aparelho. Só lê; quadro com id inválido fica de fora.
 */
export async function pensaIdeaProjectsExisting(
  boardIds: readonly string[],
  options: { namespace?: string; signal?: AbortSignal } = {},
): Promise<string[]> {
  const scope =
    options.namespace === undefined
      ? captureProjectStorageScope()
      : getProjectStorageScope(options.namespace)
  const found: string[] = []
  for (const boardId of boardIds) {
    options.signal?.throwIfAborted()
    let id: string
    try {
      id = pensaIdeaProjectId(boardId)
    } catch {
      continue
    }
    if (await loadProjectSummaryById(id, scope)) found.push(boardId)
  }
  options.signal?.throwIfAborted()
  return found
}
