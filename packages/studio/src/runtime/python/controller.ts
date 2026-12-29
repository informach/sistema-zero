import {
  type StudioPythonActivity,
  StudioPythonActivitySchema,
  verifyStudioPythonActivityFeedback,
} from '@sistemazero/core/studio/python-activity'
import type { StudioPythonMissionProbe } from '@sistemazero/core/studio/python-mission-observation'
import type { PythonProjectDocument } from '../../core/editableProject'
import {
  hasRegionalPintaReference,
  PRIVATE_REGIONAL_PROJECT,
} from '../../core/pintaRegionalReference'
import type { ProjectStorageScope } from '../../state/projectStorageRuntime'
import type { StudioRuntimeEnvironment } from '../environment'
import { assertStudioRuntimeExecutionAccess, assertStudioRuntimeOperationAccess } from '../registry'
import type {
  StudioExecutionIdentity,
  StudioRuntimeEvent,
  StudioRuntimeInput,
  StudioRuntimePerformanceSlice,
  StudioRuntimeSession,
  StudioRuntimeSnapshot,
} from '../types'
import { samePythonExecutionIdentity } from './frameProtocol'
import {
  PRIVATE_PYTHON_MULTIPLAYER,
  type PythonMultiplayerAdmission,
} from './multiplayer/admission'
import { preparePythonExecutionSnapshot } from './snapshot'

export interface PythonExecutionView {
  status:
    | 'idle'
    | 'loading'
    | 'ready'
    | 'running'
    | 'waiting-input'
    | 'paused'
    | 'completed'
    | 'stopped'
    | 'failed'
  identity?: StudioExecutionIdentity
  /** Exact immutable editor document captured at Run, for stale-preview indication. */
  project?: PythonProjectDocument
  input?: { requestId: string; prompt: string }
  error?: string
}
interface Generation {
  audioListeners: Set<() => void>
  abort: AbortController
  project: PythonProjectDocument
  writerEpoch: number | null
  environment: StudioRuntimeEnvironment
  regionalScope?: ProjectStorageScope
  multiplayer?: PythonMultiplayerAdmission
  session?: StudioRuntimeSession
  unsubscribe?: () => void
  releaseFrame?: () => void
  releaseAuthority?: () => void
  capture?: Promise<StudioRuntimeSnapshot | null>
}
const cancelled = () => new DOMException('Execução cancelada.', 'AbortError')

/** Shared lifecycle for the editor and anonymous player; never writes the project. */
export function createPythonExecutionController(options: {
  instanceId: string
  environment(): StudioRuntimeEnvironment | null
  project(): PythonProjectDocument | null
  canExecute(): boolean
  writerEpoch?(): number | null
  audioMuted?(): boolean
  regionalScope?(): ProjectStorageScope | undefined
  /** Stable, parent-owned admission request for this captured execution generation. */
  multiplayer?(): PythonMultiplayerAdmission | undefined
  mountFrame(staging?: boolean): { frame: HTMLIFrameElement; release(): void; present?(): void }
  onEvent?(event: StudioRuntimeEvent): void
  /** A dedicated formative generation; absent for ordinary editor/public playback. */
  pythonActivity?: StudioPythonActivity
  /**
   * A aba Investigar do editor: a execução começa no modo de observação (o observador das
   * missões, que lê as variáveis a cada quadro sem mudar o programa). Lido a cada Rodar.
   */
  observation?(): boolean
  /** Keep keyboard ownership in the host while an isolated test runs. */
  readonly background?: true
}) {
  const background = options.background === true
  const activity =
    options.pythonActivity === undefined
      ? undefined
      : StudioPythonActivitySchema.parse(options.pythonActivity)
  let view: PythonExecutionView = { status: 'idle' }
  let generation: Generation | undefined
  let staged: Generation | undefined
  let disposed = false
  let releasing: Promise<void> = Promise.resolve()
  const listeners = new Set<() => void>()
  const epoch = () => options.writerEpoch?.() ?? null
  function publish(next: PythonExecutionView) {
    view = next
    for (const listener of listeners) {
      try {
        listener()
      } catch (error) {
        reportError(error)
      }
    }
  }
  function owns(current: Generation) {
    return (
      !disposed &&
      generation === current &&
      !current.abort.signal.aborted &&
      !current.environment.signal?.aborted &&
      !current.regionalScope?.signal?.aborted &&
      !current.multiplayer?.signal.aborted &&
      options.multiplayer?.() === current.multiplayer &&
      (!current.regionalScope || options.regionalScope?.() === current.regionalScope) &&
      options.canExecute() &&
      options.project()?.id === current.project.id &&
      epoch() === current.writerEpoch &&
      options.environment() === current.environment
    )
  }
  function requireOwner(current: Generation, preparing = false) {
    if (staged === current) {
      if (
        disposed ||
        current.abort.signal.aborted ||
        current.environment.signal?.aborted ||
        current.regionalScope?.signal?.aborted ||
        current.multiplayer?.signal.aborted ||
        options.multiplayer?.() !== current.multiplayer ||
        !options.canExecute() ||
        options.project() !== current.project ||
        options.environment() !== current.environment ||
        options.regionalScope?.() !== current.regionalScope ||
        epoch() !== current.writerEpoch
      )
        throw cancelled()
      return
    }
    if (!owns(current) || (preparing && options.project() !== current.project)) throw cancelled()
  }
  function cancelStaged() {
    if (!staged) return
    const pending = staged
    staged = undefined
    pending.releaseAuthority?.()
    pending.abort.abort()
  }
  function retire(): Promise<void> {
    const previous = generation
    generation = undefined // revoke authority before any callback or await
    if (!previous) return releasing
    previous.unsubscribe?.()
    previous.audioListeners.clear()
    previous.releaseAuthority?.()
    previous.abort.abort()
    const prior = releasing
    releasing = Promise.allSettled([prior, previous.session?.dispose()]).then(() => {
      previous.releaseFrame?.()
      previous.releaseFrame = undefined
    })
    return releasing
  }
  function handle(current: Generation, event: StudioRuntimeEvent) {
    if (
      !owns(current) ||
      !current.session ||
      !samePythonExecutionIdentity(event.identity, current.session.identity)
    )
      return
    if (event.type === 'state')
      publish({
        ...view,
        status: event.state,
        input: event.state === 'waiting-input' ? view.input : undefined,
      })
    else if (event.type === 'input-request')
      publish({
        ...view,
        status: 'waiting-input',
        input: { requestId: event.requestId, prompt: event.prompt },
      })
    else if (event.type === 'failed')
      publish({ ...view, status: 'failed', input: undefined, error: event.message })
    if (owns(current)) {
      try {
        options.onEvent?.(event)
      } catch (error) {
        reportError(error)
      }
    }
  }
  async function run(): Promise<void> {
    if (disposed) throw new Error('Esta área de execução foi encerrada.')
    cancelStaged()
    const project = options.project()
    const environment = options.environment()
    const multiplayer = options.multiplayer?.()
    const regionalScope = project?.assets?.some(hasRegionalPintaReference)
      ? options.regionalScope?.()
      : undefined
    const cleanup = regionalScope ? Promise.resolve() : retire()
    if (!project || !environment || !options.canExecute()) {
      const message = !environment
        ? 'O ambiente Python ainda não está disponível nesta página.'
        : 'A execução não está disponível agora.'
      publish({ status: 'failed', error: message })
      throw new Error(message)
    }
    const current: Generation = {
      audioListeners: new Set(),
      abort: new AbortController(),
      project,
      environment,
      regionalScope,
      multiplayer,
      writerEpoch: epoch(),
    }
    if (regionalScope) staged = current
    else generation = current
    const authorityLost = () => {
      if (staged === current) {
        cancelStaged()
        if (!generation) publish({ status: 'stopped' })
        return
      }
      if (generation !== current) return
      void retire()
      publish({
        status: 'failed',
        project,
        error: 'O acesso a este ambiente mudou. Seu código continua preservado.',
      })
    }
    environment.signal?.addEventListener('abort', authorityLost, { once: true })
    regionalScope?.signal?.addEventListener('abort', authorityLost, { once: true })
    multiplayer?.signal.addEventListener('abort', authorityLost, { once: true })
    current.releaseAuthority = () => {
      environment.signal?.removeEventListener('abort', authorityLost)
      regionalScope?.signal?.removeEventListener('abort', authorityLost)
      multiplayer?.signal.removeEventListener('abort', authorityLost)
    }
    if (!generation || !regionalScope) publish({ status: 'loading', project })
    try {
      await cleanup
      requireOwner(current, true)
      const snapshot = await preparePythonExecutionSnapshot(project, {
        [PRIVATE_REGIONAL_PROJECT]: regionalScope,
        signal: current.abort.signal,
      })
      requireOwner(current, true)
      await environment.authorize?.({
        project,
        operation: 'execute',
        revision: snapshot.revision,
        signal: current.abort.signal,
      })
      requireOwner(current, true)
      const provider = await environment.registry.load({
        project,
        catalog: environment.catalog,
        access: environment.access(project),
        signal: current.abort.signal,
      })
      requireOwner(current, true)
      // Policy can change while the snapshot is hashed. Check again before creating a frame.
      assertStudioRuntimeExecutionAccess({
        project,
        catalog: environment.catalog,
        access: environment.access(project),
      })
      requireOwner(current, true)
      const mounted = options.mountFrame(Boolean(regionalScope))
      current.releaseFrame = mounted.release
      const identity: StudioExecutionIdentity = Object.freeze({
        projectId: project.id,
        revision: snapshot.revision,
        instanceId: options.instanceId,
        runId: crypto.randomUUID(),
        writerEpoch: current.writerEpoch,
        runtimeManifestSha256: project.runtime.manifestSha256,
      })
      const session = await provider.prepare({
        project,
        identity,
        signal: current.abort.signal,
        [PRIVATE_REGIONAL_PROJECT]: regionalScope,
        [PRIVATE_PYTHON_MULTIPLAYER]: multiplayer,
        frame: mounted.frame,
        hostAudio: {
          getMuted() {
            requireOwner(current)
            const value = options.audioMuted ? options.audioMuted() : false
            if (typeof value !== 'boolean') throw new Error('Preferência de som inválida.')
            return value
          },
          subscribe(listener) {
            if (!owns(current)) return () => {}
            current.audioListeners.add(listener)
            return () => {
              current.audioListeners.delete(listener)
            }
          },
        },
        ...(activity ? { pythonActivity: activity } : {}),
        ...(!activity && options.observation?.() ? { pythonMission: true as const } : {}),
        ...(background ? { pythonBackground: true as const } : {}),
      })
      current.session = session
      requireOwner(current, true)
      if (staged === current) {
        staged = undefined
        const release = retire()
        generation = current
        await release
        requireOwner(current, true)
        mounted.present?.()
      }
      current.unsubscribe = session.subscribe((event) => handle(current, event))
      publish({ status: 'ready', project, identity: session.identity })
      requireOwner(current, true)
      assertStudioRuntimeExecutionAccess({
        project,
        catalog: environment.catalog,
        access: environment.access(project),
      })
      requireOwner(current, true)
      await session.run()
      requireOwner(current)
    } catch (error) {
      const failedCandidate = staged === current
      if (failedCandidate) {
        cancelStaged()
        const message =
          error instanceof Error ? error.message : 'Não foi possível executar o projeto.'
        publish(
          generation ? { ...view, error: message } : { status: 'failed', project, error: message },
        )
      }
      if (generation === current) {
        const wasCancelled = error instanceof DOMException && error.name === 'AbortError'
        void retire()
        publish(
          wasCancelled
            ? { status: 'stopped' }
            : {
                status: 'failed',
                project,
                error:
                  error instanceof Error ? error.message : 'Não foi possível executar o projeto.',
              },
        )
      } else {
        // A provider may settle after Stop. Its own signal is revoked; release any late handle.
        await current.session?.dispose()
        current.releaseFrame?.()
        current.releaseFrame = undefined
      }
      throw error
    }
  }
  async function active(operation: 'execute' | 'python-repl' = 'execute') {
    const current = generation
    if (!current?.session) throw new Error('Execute o projeto primeiro.')
    requireOwner(current)
    await current.environment.authorize?.({
      project: current.project,
      operation,
      revision: current.session.identity.revision,
      signal: current.abort.signal,
    })
    requireOwner(current)
    assertStudioRuntimeExecutionAccess({
      project: current.project,
      catalog: current.environment.catalog,
      access: current.environment.access(current.project),
    })
    requireOwner(current)
    return { current, session: current.session }
  }
  return {
    getSnapshot: () => view,
    subscribe(listener: () => void) {
      if (disposed) return () => {}
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    run,
    syncAudioPreference() {
      const current = generation
      if (!current || !owns(current)) return
      for (const listener of [...current.audioListeners]) {
        if (!owns(current)) break
        listener()
      }
    },
    async applyActivityControls() {
      if (!activity) throw new Error('Esta execução não tem tarefa Python.')
      const { current, session } = await active()
      requireOwner(current, true)
      if (!session.applyPythonActivityControls)
        throw new Error('Este ambiente não oferece controles de tarefa Python.')
      await session.applyPythonActivityControls()
      requireOwner(current, true)
    },
    async checkActivity() {
      if (!activity) throw new Error('Esta execução não tem tarefa Python.')
      const { current, session } = await active()
      requireOwner(current, true)
      if (!session.checkPythonActivity)
        throw new Error('Este ambiente não oferece correção Python.')
      const feedback = await session.checkPythonActivity()
      requireOwner(current, true)
      await current.environment.authorize?.({
        project: current.project,
        operation: 'execute',
        revision: session.identity.revision,
        signal: current.abort.signal,
      })
      requireOwner(current, true)
      assertStudioRuntimeExecutionAccess({
        project: current.project,
        catalog: current.environment.catalog,
        access: current.environment.access(current.project),
      })
      requireOwner(current, true)
      return verifyStudioPythonActivityFeedback(feedback, activity)
    },
    stop(): Promise<void> {
      cancelStaged()
      const cleanup = retire()
      if (!disposed) publish({ status: 'stopped' })
      return cleanup
    },
    async capture(): Promise<StudioRuntimeSnapshot | null> {
      const current = generation
      if (!current?.session) throw new Error('Execute o projeto primeiro.')
      requireOwner(current)
      if (current.capture) return current.capture
      const pending = (async () => {
        const { session } = await active()
        requireOwner(current)
        const snapshot = (await session.captureSnapshot?.()) ?? null
        requireOwner(current)
        return snapshot
      })()
      current.capture = pending
      try {
        return await pending
      } finally {
        if (current.capture === pending) current.capture = undefined
      }
    },
    /**
     * A aba Desempenho: liga (com um ouvinte) ou desliga (`null`) a medida da execução da vez. As
     * fatias de uma execução que já saiu não chegam (o dono é conferido a cada fatia).
     */
    async measurePerformance(listener: ((slice: StudioRuntimePerformanceSlice) => void) | null) {
      const { current, session } = await active()
      requireOwner(current)
      if (!session.measurePerformance)
        throw new Error('Este ambiente não mede o desempenho do programa.')
      await session.measurePerformance(
        listener
          ? (slice) => {
              if (owns(current)) listener(slice)
            }
          : null,
      )
      requireOwner(current)
    },
    /**
     * A aba Investigar: pausa (`true`) ou continua o programa na troca de quadro; avançar 1 quadro
     * com `step`. Só numa execução que começou no modo de observação (os valores pausados são
     * lidos pelo observador das missões). Recusa no programa sem tela e no quadro anterior ao
     * comando.
     */
    async pause(on: boolean) {
      const { current, session } = await active()
      requireOwner(current)
      if (!session.pausePython) throw new Error('Este ambiente não pausa o programa.')
      const result = await session.pausePython(on)
      requireOwner(current)
      return result
    },
    async step() {
      const { current, session } = await active()
      requireOwner(current)
      if (!session.stepPython) throw new Error('Este ambiente não pausa o programa.')
      const result = await session.stepPython()
      requireOwner(current)
      return result
    },
    /**
     * A aba Meus testes: aperta (`down`) ou solta uma tecla no programa da execução da vez, como
     * o teclado faria. Recusa quando o quadro do Python não conhece o comando.
     */
    async pressKey(key: string, down: boolean) {
      const { current, session } = await active()
      requireOwner(current)
      if (!session.pressKey) throw new Error('Este ambiente não aperta teclas no programa.')
      await session.pressKey(key, down)
      requireOwner(current)
    },
    /**
     * A aba Investigar: lê um valor do programa (uma variável, `a.b.c` no máximo quatro nomes)
     * no próximo quadro, ou no fim quando o programa já terminou. Só numa execução que começou no
     * modo de observação; nunca muda o programa.
     */
    async observe(probe: StudioPythonMissionProbe) {
      const { current, session } = await active()
      requireOwner(current)
      if (!session.observePythonMission)
        throw new Error('Esta execução não começou no modo de observação.')
      const result = await session.observePythonMission(probe)
      requireOwner(current)
      return result
    },
    async input(requestId: string, response: StudioRuntimeInput) {
      const { current, session } = await active()
      await session.provideInput(requestId, response)
      requireOwner(current)
    },
    async evaluate(requestId: string, source: string) {
      const { current, session } = await active('python-repl')
      assertStudioRuntimeOperationAccess(
        {
          project: current.project,
          catalog: current.environment.catalog,
          access: current.environment.access(current.project),
        },
        'python-repl',
      )
      requireOwner(current)
      if (session.repl.kind !== 'python')
        throw new Error('Este ambiente não oferece um console Python.')
      await session.repl.evaluate({ requestId, source })
      requireOwner(current)
    },
    async dispose() {
      if (disposed) return releasing
      disposed = true
      cancelStaged()
      listeners.clear()
      await retire()
    },
  }
}
export type PythonExecutionController = ReturnType<typeof createPythonExecutionController>
