/**
 * O documento da partida de UMA tela do Pro JavaScript (MP-50, item 1): o build da prévia com as
 * cópias da plataforma trocadas (`modes/pro/multiplayerBuild.ts`), o mesmo nas quatro telas, e os
 * dados da participação no nome do quadro. É a peça do Pro que corresponde a
 * `buildSavedMultiplayerDocument` (Clássico): o laboratório e a sala online o pedem do mesmo jeito.
 *
 * Só baixado quando uma tela do Pro abre (nunca na abertura do editor).
 */
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { Project } from '../../../core/project'
import { ProMultiplayerRefusal } from '../../../modes/pro/multiplayerBuild'
import type {
  PreviewDocumentRequest,
  PreviewDocumentResult,
} from '../../../state/previewDocumentFactory'
import type { StudioProRuntimeAdapter } from '../../../studio/pro-runtime'
import type { LocalMultiplayerExecution } from '../bridge/localExecution'
import { LabProblem } from './labInputs'

/** A recusa do build da partida do Pro, com a frase do painel (`lab.problem.<código>`). */
export function proLabProblem(error: unknown): unknown {
  return error instanceof ProMultiplayerRefusal ? new LabProblem(error.code, error.detail) : error
}

export async function buildSavedProMultiplayerDocument(
  project: Project,
  request: PreviewDocumentRequest,
  lifetime: AbortSignal,
  current: () => boolean,
  runtime: StudioProRuntimeAdapter | null | undefined,
): Promise<PreviewDocumentResult> {
  const preparation = request.multiplayer
  if (!preparation) throw new Error('Esta execução não tem uma preparação Multiplayer.')
  const signal = AbortSignal.any(
    runtime?.signal
      ? [lifetime, preparation.signal, runtime.signal]
      : [lifetime, preparation.signal],
  )
  const live = () => !signal.aborted && current()
  if (!live()) return { unavailable: 'loading' }
  const { buildProMultiplayerGame, proMultiplayerFrameName } = await import(
    '../../../modes/pro/multiplayerBuild'
  )
  let build: Awaited<ReturnType<typeof buildProMultiplayerGame>>
  try {
    build = await buildProMultiplayerGame(project, runtime, signal)
  } catch (error) {
    signal.throwIfAborted()
    throw proLabProblem(error)
  }
  if (!live()) return { unavailable: 'loading' }
  let execution: LocalMultiplayerExecution | null = null
  try {
    const prepared = await preparation.prepare(copyStudioProjectJson(project), signal)
    execution = prepared.execution
    if (!live() || execution.signal.aborted) {
      await execution.close('replaced')
      return { unavailable: 'loading' }
    }
    const name = proMultiplayerFrameName(build.engine, {
      parentOrigin: request.parentOrigin,
      context: execution.context,
      rules: execution.rules,
      declarationRules: prepared.declarationRules,
      initial: execution.initial,
      appearance: prepared.appearance,
      controls: prepared.controls,
      ...(prepared.engineData === undefined ? {} : { engineData: prepared.engineData }),
    })
    const made = execution
    const retire = () => {
      void made.close('replaced').catch((error) => {
        console.error('[multiplayer] a execução foi revogada, mas seu encerramento falhou', error)
      })
    }
    signal.addEventListener('abort', retire, { once: true })
    void made.closed.then(() => signal.removeEventListener('abort', retire))
    const game = build.game
    return game.kind === 'document'
      ? { execution: made, document: game.html, frame: { name } }
      : { execution: made, document: '', frame: { name, src: game.url } }
  } catch (error) {
    if (execution) {
      try {
        await execution.close('replaced')
      } catch (closingError) {
        throw new AggregateError(
          [error, closingError],
          'A preparação foi recusada e seu encerramento falhou.',
        )
      }
    }
    throw error
  }
}

/**
 * A FOTO do mundo do Mundo 3D do Pro para o laboratório (MP-44, 29/12/2026): a árvore do Pro com o
 * script da foto no fim da cópia do motor e o `mp` local sem partida (`buildProWorldCapture`),
 * montada como o jogo da partida (execução leve ou o compilador do editor). O quadro escondido abre
 * o documento (`srcdoc`) ou o artefato (`src`).
 */
export async function buildSavedProWorldCaptureDocument(
  project: Project,
  request: PreviewDocumentRequest,
  lifetime: AbortSignal,
  current: () => boolean,
  runtime: StudioProRuntimeAdapter | null | undefined,
): Promise<PreviewDocumentResult> {
  if (!request.worldCapture) throw new Error('Este pedido não é a foto do mundo.')
  const signal = runtime?.signal ? AbortSignal.any([lifetime, runtime.signal]) : lifetime
  const live = () => !signal.aborted && current()
  if (!live()) return { unavailable: 'loading' }
  const { buildProWorldCapture } = await import('../../../modes/pro/multiplayerBuild')
  let game: Awaited<ReturnType<typeof buildProWorldCapture>>
  try {
    game = await buildProWorldCapture(project, request.trustedScripts, runtime, signal)
  } catch (error) {
    signal.throwIfAborted()
    throw proLabProblem(error)
  }
  if (!live()) return { unavailable: 'loading' }
  return game.kind === 'document'
    ? { document: game.html }
    : { document: '', frame: { name: '', src: game.url } }
}
