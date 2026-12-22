/**
 * A tela Python de uma partida (Turtle): a execução protegida do projeto, com a admissão da partida
 * entregue pelo host. A mesma montagem serve às quatro telas da sala local do laboratório e à tela
 * da sala online (MP-22); só a admissão muda (a execução local ou a online, a mesma interface).
 *
 * O provedor da execução põe o sandbox e a origem aprovada do quadro antes de carregar o runtime;
 * aqui só se cria o quadro e o lugar dele na tela. Nada vai para o documento do projeto.
 */

import { isPythonProject } from '../../../core/editableProject'
import type { StudioRuntimeEnvironment } from '../../../runtime/environment'
import type { PythonExecutionController } from '../../../runtime/python/controller'
import type { PythonMultiplayerAdmission } from '../../../runtime/python/multiplayer/admission'

export interface PythonMultiplayerScreenInput {
  readonly screen: HTMLElement
  readonly instanceId: string
  readonly title: string
  /** Marcas do quadro (`data-*`), como `player` no laboratório e `onlineScreen` na sala online. */
  readonly dataset: Readonly<Record<string, string>>
  /**
   * O projeto que foi compilado (laboratório) ou conferido pelo servidor (sala online), sempre o
   * mesmo objeto: a store pode trocá-lo sem mudar a fonte, e a execução cancelaria a carga.
   */
  readonly project: unknown
  readonly environment: () => StudioRuntimeEnvironment | null
  readonly canExecute: () => boolean
  readonly writerEpoch: () => number | null
  readonly admission: PythonMultiplayerAdmission
  readonly onFailed: (error: Error) => void
}

/** Cria a execução da tela; `null` se a admissão já foi revogada enquanto o runtime carregava. */
export async function createPythonMultiplayerScreen(
  input: PythonMultiplayerScreenInput,
): Promise<PythonExecutionController | null> {
  const { createPythonExecutionController } = await import('../../../runtime/python/controller')
  if (input.admission.signal.aborted) return null
  const project = input.project
  return createPythonExecutionController({
    instanceId: input.instanceId,
    project: () => (isPythonProject(project as never) ? (project as never) : null),
    environment: input.environment,
    canExecute: input.canExecute,
    writerEpoch: input.writerEpoch,
    multiplayer: () => input.admission,
    mountFrame: (staging) => {
      const frame = window.document.createElement('iframe')
      frame.title = input.title
      for (const [key, value] of Object.entries(input.dataset)) frame.dataset[key] = value
      frame.className =
        'sz-mp-lab-frame block aspect-[4/3] w-full rounded-xl border-2 border-sz-border bg-black'
      frame.hidden = staging === true
      input.screen.append(frame)
      return {
        frame,
        release: () => frame.remove(),
        present: () => {
          frame.hidden = false
        },
      }
    },
    onEvent: (event) => {
      if (event.type === 'failed') input.onFailed(new Error(event.message))
    },
  })
}
