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
import {
  isFaiscaPintaSketchId,
  type PensaFaiscaStory,
  pensaIdeaProjectId,
} from '@sistemazero/core/pensa/faisca'
import type { CenaStageKind } from '../official-extensions/cena-viva/stage'
import { readAllKeys } from '../state/idbTransaction'
import { loadProjectSummaryById } from '../state/projectListStorage'
import {
  captureProjectStorageScope,
  getProjectStorageScope,
  type ProjectStorageScope,
} from '../state/projectStorageRuntime'
import { hasSynchronousExitJournal } from '../state/synchronousExitJournalProbe'
import type { StudioPintaImportedAsset } from '../studio/pinta-library'

export { pensaIdeaProjectId }

// A busca de um resumo ausente aciona os leitores de documentos antigos. As chaves
// das versões locais e de recuperação incluem o id da ideia. O diário de saída
// pode existir só fora do IndexedDB, mesmo quando o aparelho parece vazio.
async function localIdeaProbe(scope: ProjectStorageScope) {
  const keys = await readAllKeys(scope.store)
  const journal = hasSynchronousExitJournal(scope.exitJournalStorage, scope.identity)
  return (id: string) => journal || keys.some((key) => typeof key !== 'string' || key.includes(id))
}

export interface PensaCenaProjectResult {
  id: string
  /** `true` quando o projeto nasceu agora; `false` quando a ideia já tinha projeto. */
  created: boolean
}

export async function openCenaProjectFromPensaStory(
  story: PensaFaiscaStory,
  options: {
    boardId: string
    loadActor?: (id: string, snapshot: string) => Promise<StudioPintaImportedAsset | null>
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
  const mayExist = await localIdeaProbe(scope)
  signal?.throwIfAborted()
  if (mayExist(id) && (await loadProjectSummaryById(id, scope))) return { id, created: false }
  signal?.throwIfAborted()
  if (options.existsInCloud) {
    // O Estúdio restaura o jogo remoto ao entrar. Uma cópia vazia com o mesmo id
    // faria a abertura preferir o palco local e geraria um conflito artificial.
    const remote = await options.existsInCloud(id)
    signal?.throwIfAborted()
    if (remote) return { id, created: false }
  }
  // Só uma ideia nova precisa dos geradores, do Blockly e do catálogo de extensões.
  const { createPensaCenaProject } = await import('./createPensaCenaProject')
  signal?.throwIfAborted()
  // Os jogos existentes conservam seus blocos e materiais. Na primeira criação,
  // a cópia do quadro continua funcionando sem Pinta, sem rede ou com a arte alterada.
  // O Caprichar leva ao Estúdio a imagem confirmada no quadro como material independente.
  const source = story.personagemPintaId
  const image = story.imagens?.quem
  const actor =
    source && !isFaiscaPintaSketchId(options.boardId, source) && image && options.loadActor
      ? await options.loadActor(source, image).catch(() => null)
      : null
  signal?.throwIfAborted()
  // A outra aba pode ter guardado o jogo enquanto a conta e os módulos carregavam.
  if (await loadProjectSummaryById(id, scope)) return { id, created: false }
  signal?.throwIfAborted()
  await createPensaCenaProject(id, story, options.palco ?? '2d', scope, actor)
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
  if (!boardIds.length) return found
  options.signal?.throwIfAborted()
  const mayExist = await localIdeaProbe(scope)
  for (const boardId of boardIds) {
    options.signal?.throwIfAborted()
    let id: string
    try {
      id = pensaIdeaProjectId(boardId)
    } catch {
      continue
    }
    if (mayExist(id) && (await loadProjectSummaryById(id, scope))) found.push(boardId)
  }
  options.signal?.throwIfAborted()
  return found
}
