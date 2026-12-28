/**
 * A tela do jogo da sala online (Etapa 6.4 e MP-45): o projeto que o SERVIDOR conferiu e compilou
 * (o jogo vem da sala, nunca do projeto de quem entra), montado com a execução online no mesmo
 * documento da prévia que a sala local usa. Serve à sala do editor (a equipe e a criança que abriu
 * a sala) e à página da sala de quem entra (`@sistemazero/studio/multiplayer-room`). O Turtle e o
 * Pygame Zero (MP-22) só rodam onde o host passou o ambiente Python do editor. O Mundo 3D recebe o
 * mapa publicado pelo servidor (`engineData`) e confere o próprio mundo contra ele.
 */
import type { StudioRuntimeSelection } from '@sistemazero/core/studio/project-environment'
import type { HostSession } from '@sistemazero/multiplayer-client/host'
import { isPythonProject, javaScriptProject } from '../../../core/editableProject'
import type { StudioRuntimeEnvironment } from '../../../runtime/environment'
import { buildSavedMultiplayerDocument } from '../../../runtime/javascript/multiplayerDocument'
import type { PythonMultiplayerAdmission } from '../../../runtime/python/multiplayer/admission'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import type {
  PreviewDocumentRequest,
  PreviewFrameSource,
} from '../../../state/previewDocumentFactory'
import type { StudioProRuntimeAdapter } from '../../../studio/pro-runtime'
import type { LocalMultiplayerExecution } from '../bridge/localExecution'
import { createOnlineMultiplayerExecution } from '../bridge/onlineExecution'
import { bindLoadedMultiplayerFrame } from '../bridge/window'
import { simulatorCopy } from '../simulator/panelCopy'
import { simulatorControls } from '../simulator/rulesControls'
import { loadGameIntoFrame } from './frameSource'
import { isLabPythonEngine, LabProblem, labAppearance, labSupport } from './labInputs'
import { type OnlineLabPresentation, type OnlineRoomArtifact, OnlineRoomRefusal } from './labOnline'
import { labPythonPresentation, pythonReleaseOpensMultiplayer } from './labPython'
import { attachedExecution } from './labSession'
import { createPythonMultiplayerScreen } from './pythonScreen'

const t = simulatorCopy('pt-BR')

/** O que o jogo Python da sala precisa do editor; sem isso, o Python não abre a sala aqui. */
export interface OnlinePythonHost {
  readonly environment: () => StudioRuntimeEnvironment | null
  readonly canExecute: () => boolean
  readonly writerEpoch: () => number | null
}

export type OnlinePreviewSecurity = Parameters<typeof buildSavedMultiplayerDocument>[4]

/** Põe o documento num quadro protegido (só `allow-scripts`, como a prévia) e liga a ponte. */
export function mountOnlineFrame(
  screen: HTMLElement,
  document: string,
  execution: LocalMultiplayerExecution,
  source?: PreviewFrameSource,
) {
  const frame = window.document.createElement('iframe')
  frame.title = t('online.screen')
  frame.dataset.onlineScreen = ''
  frame.sandbox.add('allow-scripts')
  frame.className =
    'sz-mp-lab-frame block aspect-[4/3] w-full rounded-xl border-2 border-sz-border bg-black'
  const bound = new Promise<void>((resolve, reject) => {
    const revoked = () => reject(execution.signal.reason ?? new Error('Execução revogada.'))
    if (execution.signal.aborted) return revoked()
    execution.signal.addEventListener('abort', revoked, { once: true })
    frame.addEventListener(
      'load',
      () => {
        execution.signal.removeEventListener('abort', revoked)
        void bindLoadedMultiplayerFrame({
          frame,
          owner: window,
          context: execution.context,
          rules: execution.rules,
          sink: execution.sink,
          signal: execution.signal,
        })
          .then((bridge) => execution.attach(bridge))
          .then(resolve, reject)
      },
      { once: true },
    )
  })
  loadGameIntoFrame(frame, document, source)
  screen.replaceChildren(frame)
  return bound
}

/** Monta o jogo da sala na tela dada; devolve como revogar a apresentação. */
export async function presentOnlineRoomGame(input: {
  readonly target: HTMLElement
  readonly session: HostSession
  readonly artifact: OnlineRoomArtifact
  readonly signal: AbortSignal
  readonly security: OnlinePreviewSecurity
  readonly python?: OnlinePythonHost
  /**
   * O compilador do servidor de quem monta a tela (MP-50): o jogo Pro da sala é o build da
   * prévia com as cópias trocadas, montado no navegador quando dá e por ele quando não.
   */
  readonly proRuntime?: StudioProRuntimeAdapter | null
}): Promise<OnlineLabPresentation> {
  const { target, session: host, artifact, signal, security, python, proRuntime } = input
  const prepared = await prepareEditableStudioProject(artifact.project)
  if (!prepared) throw new OnlineRoomRefusal('document')
  // MP-22: o motor Python roda na execução protegida, com a admissão da partida online.
  if (isPythonProject(prepared)) {
    if (!python) throw new OnlineRoomRefusal('python-runtime')
    return presentPython(target, prepared, host, artifact, signal, python)
  }
  const project = javaScriptProject(prepared)
  if (!project) throw new OnlineRoomRefusal('engine')
  const support = labSupport(project)
  if (!support.ok && (support.code === 'pro' || support.code === 'pro-world'))
    throw new OnlineRoomRefusal(support.code)
  if (!support.ok || isLabPythonEngine(support.engineId)) throw new OnlineRoomRefusal('engine')
  const engineId = support.engineId
  const request = {
    parentOrigin: window.location.origin,
    transformScript: (source: string) => source,
    trustedScripts: [],
    multiplayer: {
      signal,
      async prepare(_snapshot: unknown, prepareSignal: AbortSignal) {
        const made = await createOnlineMultiplayerExecution({
          session: host,
          rules: artifact.rules,
          signal: prepareSignal,
        })
        const controls = simulatorControls(made.rules)
        return {
          execution: made,
          declarationRules: artifact.declarationRules,
          appearance: labAppearance(made.rules, engineId),
          controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
          // Mundo 3D: o mapa publicado pelo servidor; a tela confere o próprio mundo contra ele.
          ...(artifact.engineData === undefined ? {} : { engineData: artifact.engineData }),
        }
      },
    },
  } satisfies PreviewDocumentRequest
  // MP-50: o jogo Pro da sala é o da revisão que o servidor conferiu, com as cópias trocadas.
  const result =
    project.kind === 'pro'
      ? await (async () => {
          const { buildSavedProMultiplayerDocument } = await import('./proDocument')
          try {
            return await buildSavedProMultiplayerDocument(
              project,
              request,
              signal,
              () => !signal.aborted,
              proRuntime,
            )
          } catch (error) {
            if (error instanceof LabProblem && error.code.startsWith('pro'))
              throw new OnlineRoomRefusal(error.code, error.detail)
            throw error
          }
        })()
      : await buildSavedMultiplayerDocument(
          project,
          request,
          signal,
          () => !signal.aborted,
          security,
        )
  if ('unavailable' in result || !result.execution) throw new OnlineRoomRefusal('loading')
  const made = result.execution
  await mountOnlineFrame(target, result.document, made, result.frame)
  return { close: (reason) => made.close(reason), closed: made.closed }
}

/**
 * A tela Python da sala online (MP-22): o projeto que o SERVIDOR conferiu e compilou, na
 * execução Python protegida, com a release do projeto aprovada pelo catálogo do editor. A
 * admissão confere que o programa que vai rodar é o mesmo que a sala compilou (projeto e
 * revisão da fonte) e entrega a execução online, a mesma interface da sala local.
 */
async function presentPython(
  target: HTMLElement,
  project: {
    readonly id: string
    readonly kind?: string
    readonly programmingLanguage?: string
    readonly installedExtensions?: readonly { readonly id: string }[]
    readonly runtime?: StudioRuntimeSelection
  },
  host: HostSession,
  artifact: { readonly rules: unknown; readonly declarationRules: unknown },
  signal: AbortSignal,
  python: OnlinePythonHost,
): Promise<OnlineLabPresentation> {
  const support = labSupport(project)
  if (!support.ok || !isLabPythonEngine(support.engineId)) throw new OnlineRoomRefusal('engine')
  const engine = support.engineId
  if (!pythonReleaseOpensMultiplayer(python.environment()?.catalog, project.runtime, engine))
    throw new OnlineRoomRefusal('python-runtime')
  const { preparePythonExecutionSnapshot } = await import('../../../runtime/python/snapshot')
  const expected = (await preparePythonExecutionSnapshot(project as never, { signal })).revision
  let made: LocalMultiplayerExecution | null = null
  let settle: { resolve(): void; reject(error: unknown): void } = {
    resolve() {},
    reject() {},
  }
  const attached = new Promise<void>((resolve, reject) => {
    settle = { resolve, reject }
  })
  const admission: PythonMultiplayerAdmission = {
    signal,
    async prepare(snapshot, identity, prepareSignal) {
      if (
        snapshot.projectId !== project.id ||
        snapshot.revision !== expected ||
        identity.revision !== snapshot.revision
      )
        throw new OnlineRoomRefusal('changed')
      const execution = await createOnlineMultiplayerExecution({
        session: host,
        rules: artifact.rules,
        signal: prepareSignal,
      })
      made = execution
      return {
        execution: attachedExecution(execution, () => settle.resolve()),
        declarationRules: artifact.declarationRules,
        presentation: labPythonPresentation(engine, execution.rules),
      }
    },
  }
  target.replaceChildren()
  const controller = await createPythonMultiplayerScreen({
    screen: target,
    instanceId: 'multiplayer-online',
    title: t('online.screen'),
    dataset: { onlineScreen: '' },
    project,
    environment: python.environment,
    canExecute: python.canExecute,
    writerEpoch: python.writerEpoch,
    admission,
    onFailed: (error) => settle.reject(error),
  })
  if (!controller) throw new OnlineRoomRefusal('loading')
  void controller.run().catch((error) => settle.reject(error))
  try {
    await attached
  } catch (error) {
    await controller.dispose().catch(() => undefined)
    throw error
  }
  const execution = made as LocalMultiplayerExecution | null
  if (!execution) {
    await controller.dispose().catch(() => undefined)
    throw new OnlineRoomRefusal('loading')
  }
  return {
    async close(reason) {
      await execution.close(reason)
      await controller.dispose()
    },
    closed: execution.closed,
  }
}
