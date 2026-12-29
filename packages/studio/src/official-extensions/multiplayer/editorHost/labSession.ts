/**
 * A sessão do laboratório do Multiplayer no editor: quatro participações do projeto SALVO numa
 * sala local (o kernel real num Worker), cada uma no documento que a prévia monta. Segue a bancada
 * de navegador `e2e/fixtures/multiplayer-editor-four`, agora presa ao editor de verdade:
 *
 * - a primeira preparação compila as regras do snapshot gravado e abre a sala; as outras três
 *   conferem que o snapshot é o mesmo (fontes iguais) antes de entrar;
 * - trocar de projeto ou mudar as fontes depois de começar encerra a partida (`changed`);
 * - no Mundo 3D, antes das telas, o mundo gravado é fotografado num quadro escondido
 *   (`labWorldCapture.ts`): o compilador publica o mapa dessa foto, e cada tela recebe o mapa;
 * - nos motores Python (o Turtle na Etapa 4.1 e o Pygame Zero), as regras saem do projeto aberto
 *   pelo analisador da distribuição Python do projeto, a sala abre antes das telas, e cada tela é
 *   uma execução Python protegida do mesmo projeto: a admissão da vaga só entra se a revisão
 *   capturada for a compilada;
 * - parar, recomeçar e falhar revogam as execuções pela sala e removem os quadros.
 *
 * Nada aqui é gravado no projeto. O DOM (quadros e ponte) fica com quem hospeda (`mount`).
 */
import type { RulesArtifact } from '@sistemazero/core/multiplayer'
import { projectRoomOutput } from '@sistemazero/core/multiplayer/output-projection'
import type { ServerPythonParser } from '../../../python/language/serverSyntaxError'
import type { PythonMultiplayerAdmission } from '../../../runtime/python/multiplayer/admission'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import type {
  PreviewDocumentFactory,
  PreviewDocumentRequest,
  PreviewFrameSource,
} from '../../../state/previewDocumentFactory'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import type {
  createLocalMultiplayerExecution,
  LocalMultiplayerExecution,
} from '../bridge/localExecution'
import { MULTIPLAYER_PREVIEW_LOADING, pageRunsCodeWhileParsing } from '../preview/enginePreludes'
import { type RoomOutputNotice, roomOutputNotice } from '../roomOutput'
import { createRoomClock, type RoomClock } from '../simulator/clock'
import type { LocalRoomClient } from '../simulator/roomClient'
import type { RoomSnapshot } from '../simulator/roomProtocol'
import { simulatorControls } from '../simulator/rulesControls'
import type { LocalRoomConfig, PlayerSlot } from '../simulator/types'
import {
  isLabPythonEngine,
  type LabEngineId,
  LabProblem,
  type LabPythonEngineId,
  labAppearance,
  labSourceKey,
  labSupport,
} from './labInputs'
import { labPythonPresentation } from './labPython'
import { captureWorldPhoto, worldCaptureScript, worldCaptureTransform } from './labWorldCapture'

export const LAB_SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

/**
 * Quanto o laboratório espera a prévia do editor ficar pronta (os materiais do motor ainda
 * carregando logo depois de abrir o projeto) antes de dizer que o jogo ainda está carregando.
 */
export const LAB_PREVIEW_READY_DEADLINE_MS = 60_000

export type LabPhase =
  | 'idle'
  | 'preparing'
  | 'playing'
  | 'pausing'
  | 'paused'
  | 'resuming'
  | 'restarting'
  | 'stopped'
  | 'failed'

export interface LabState {
  readonly phase: LabPhase
  readonly problem: LabProblem | null
  readonly snapshot: RoomSnapshot | null
  /**
   * MP-58: o jogo roda aqui, mas a sala online não abriria (a saída projetada passa do teto, a
   * mesma conta da recusa do servidor). Só aviso: o teste de quatro telas continua.
   */
  readonly notice?: RoomOutputNotice | null
}

export interface LabCompiled {
  readonly rules: RulesArtifact
  readonly declarationRules: unknown
  readonly rulesHash: string
  /** O mapa publicado do Mundo 3D, que vai a cada tela (os outros motores não têm). */
  readonly world3dMap?: unknown
}

type LabProject = Parameters<typeof labSourceKey>[0] & {
  readonly id: string
  readonly kind?: string
  readonly programmingLanguage?: string
  readonly installedExtensions?: readonly { readonly id: string }[]
}

export interface LabSessionDeps {
  /** A fábrica do documento da prévia montada (`stores.previewDocument.get`). */
  readonly factory: () => PreviewDocumentFactory | null
  /** Avisa quando a prévia registra outra fábrica (`stores.previewDocument.subscribe`). */
  readonly subscribeFactory?: (listener: () => void) => () => void
  readonly currentProject: () => LabProject | null
  readonly subscribeProject: (listener: () => void) => () => void
  readonly loadKernel: (signal: AbortSignal) => Promise<{ bytes: Uint8Array; hash: string }>
  readonly compile: (
    project: unknown,
    kernelHash: string,
    signal: AbortSignal,
    /** A foto do mundo gravado (só no Mundo 3D). */
    worldPhoto?: World3dCollisionMapExport,
    /** O parser do quadro de análise do projeto (só nos motores Python). */
    pythonParser?: ServerPythonParser,
  ) => Promise<LabCompiled>
  readonly openRoom: (config: LocalRoomConfig) => Promise<LocalRoomClient>
  readonly createExecution: typeof createLocalMultiplayerExecution
  /** Põe o documento num quadro, liga a ponte e anexa à execução. Resolve com a ponte ligada. */
  readonly mount: (
    slot: PlayerSlot,
    document: string,
    execution: LocalMultiplayerExecution,
    /** O jogo da partida do Pro: o nome do quadro e, do servidor, o endereço do artefato. */
    source?: PreviewFrameSource,
  ) => Promise<void>
  /** Remove todos os quadros. A execução já foi revogada quando é chamada. */
  readonly unmount: () => void
  /**
   * Um quadro escondido para a foto do mundo do Mundo 3D, numa origem opaca como as telas.
   * Sem ele, o Mundo 3D não abre no laboratório.
   */
  readonly captureFrame?: (
    document: string,
    src?: string,
  ) => { readonly window: Window | null; remove(): void }
  /** As telas dos motores Python (Etapa 4.1). Sem isto, os projetos Python não abrem. */
  readonly python?: LabPythonHost
  readonly parentOrigin: string
  readonly onChange: (state: LabState) => void
}

export interface LabPythonHost {
  /**
   * A release Python do projeto abre a partida deste motor (`pythonReleaseOpensMultiplayer`)?
   * Sem isso a execução recusaria a extensão; o laboratório diz antes, sem abrir sala nem quadro.
   */
  supports(project: LabProject, engineId: LabPythonEngineId): boolean
  /** O parser do quadro de análise da distribuição do projeto; `dispose` fecha o quadro. */
  parser(
    project: LabProject,
    revision: string,
    signal: AbortSignal,
  ): Promise<{ readonly parser: ServerPythonParser; dispose(): void }>
  /** A revisão da execução Python do projeto, a mesma que a execução captura ao rodar. */
  revision(project: LabProject, signal: AbortSignal): Promise<string>
  /**
   * Abre a tela com a execução Python da admissão desta vaga, sempre do `project` que o
   * laboratório compilou e mediu (o mesmo objeto nas quatro telas: a execução exige o mesmo
   * objeto durante a carga, e a store pode trocá-lo sem mudar a fonte). Uma falha da execução,
   * antes ou depois de entrar na partida, vai para `report`. `unmount` encerra as execuções.
   */
  mount(
    slot: PlayerSlot,
    admission: PythonMultiplayerAdmission,
    report: (error: unknown) => void,
    project: LabProject,
  ): void
}

/**
 * A mesma execução, avisando quando a ponte da tela é anexada e, com `released`, quando a ponte
 * acaba com `disposed` antes de a execução ser revogada deste lado: foi a tela que soltou a partida
 * (ela só faz isso ao falhar ou parar, e diz o motivo pelo canal da execução, outra porta). Revogada
 * pela sala, pelo recomeço ou pela parada, a execução aborta antes de fechar a ponte.
 */
export function attachedExecution(
  execution: LocalMultiplayerExecution,
  attached: () => void,
  released?: () => void,
): LocalMultiplayerExecution {
  const inner = execution.sink
  const sink = Object.freeze<LocalMultiplayerExecution['sink']>({
    sendInput: (intent, signal) => inner.sendInput(intent, signal),
    sendAction: (intent, signal) => inner.sendAction(intent, signal),
    leave(reason, signal) {
      if (reason === 'disposed' && !execution.signal.aborted) released?.()
      return inner.leave(reason, signal)
    },
  })
  return Object.freeze({
    get context() {
      return execution.context
    },
    get rules() {
      return execution.rules
    },
    get initial() {
      return execution.initial
    },
    get sink() {
      return sink
    },
    get signal() {
      return execution.signal
    },
    get closed() {
      return execution.closed
    },
    attach(host: Parameters<LocalMultiplayerExecution['attach']>[0]) {
      execution.attach(host)
      attached()
    },
    close: (reason?: Parameters<LocalMultiplayerExecution['close']>[0]) => execution.close(reason),
  })
}

export interface LabSession {
  readonly state: LabState
  start(): Promise<void>
  pause(): Promise<void>
  resume(): Promise<void>
  restart(): Promise<void>
  stop(): Promise<void>
}

export function createLabSession(deps: LabSessionDeps): LabSession {
  let state: LabState = { phase: 'idle', problem: null, snapshot: null }
  let lifetime: AbortController | null = null
  let room: LocalRoomClient | null = null
  let clock: RoomClock | null = null
  let compiled: LabCompiled | null = null
  let sourceKey: string | null = null
  /** A mesma chave, tirada do projeto da store no momento em que a partida conferiu as fontes. */
  let storeKey: string | null = null
  let projectId: string | null = null
  let kernel: { bytes: Uint8Array; hash: string } | null = null
  /** A foto do mundo gravado (Mundo 3D) e a chave das fontes da store quando ela foi tirada. */
  let worldPhoto: { photo: World3dCollisionMapExport; storeKey: string | null } | null = null
  let runs: LocalMultiplayerExecution[] = []
  let slotControllers: AbortController[] = []
  let unsubscribeProject: (() => void) | null = null
  let unsubscribeRoom: (() => void) | null = null
  let stopping: Promise<void> | null = null
  /** O motor da partida aberta. */
  let engineId: LabEngineId | null = null
  /** O parser do Turtle enquanto as regras compilam. */
  let pythonParser: { readonly parser: ServerPythonParser; dispose(): void } | null = null
  /** O projeto Turtle que compilou e foi medido: é o que as quatro telas executam. */
  let pythonProject: LabProject | null = null

  function set(next: Partial<LabState>) {
    state = { ...state, ...next }
    deps.onChange(state)
  }
  // Cada operação troca a fase ANTES do primeiro await: um segundo clique encontra a fase de
  // transição e é ignorado, em vez de pedir à sala uma troca que ela recusa.
  const busy = () =>
    state.phase === 'preparing' ||
    state.phase === 'playing' ||
    state.phase === 'pausing' ||
    state.phase === 'paused' ||
    state.phase === 'resuming' ||
    state.phase === 'restarting'

  function fail(error: unknown): Promise<void> {
    if (state.phase === 'failed' || state.phase === 'stopped') return stopping ?? Promise.resolve()
    const problem = error instanceof LabProblem ? error : new LabProblem('failed', String(error))
    if (problem.code === 'failed' || problem.detail)
      console.error('[multiplayer] o laboratório parou', error)
    return teardown('failed', problem)
  }

  function watchProject() {
    unsubscribeProject = deps.subscribeProject(() => {
      if (!busy()) return
      const project = deps.currentProject()
      // Trocar de projeto revoga sempre; mudar as fontes revoga depois que a partida as conferiu.
      // Compara a store com a store (o snapshot normalizado só se compara com outro normalizado).
      if (!project || project.id !== projectId) void fail(new LabProblem('changed'))
      else if (storeKey !== null && labSourceKey(project) !== storeKey)
        void fail(new LabProblem('changed'))
    })
  }

  async function openRoomFor(project: unknown, signal: AbortSignal) {
    if (!kernel) throw new LabProblem('kernel')
    const result = await deps.compile(
      project,
      kernel.hash,
      signal,
      worldPhoto?.photo,
      pythonParser?.parser,
    )
    signal.throwIfAborted()
    compiled = result
    set({ notice: roomOutputNotice(projectRoomOutput(result.rules)) })
    const opened = await deps.openRoom({ rules: result.rules, kernel, minimumPlayers: 2 })
    // Encerrada enquanto a sala abria: o teardown não a conhecia, então o Worker é descartado aqui.
    if (signal.aborted) {
      await opened.dispose().catch((error) => console.error('[multiplayer]', error))
      throw signal.reason
    }
    room = opened
    for (const slot of LAB_SLOTS) await opened.join(slot)
    await opened.start()
    unsubscribeRoom = opened.subscribe((snapshot) => {
      set({ snapshot })
    })
    return opened
  }

  function request(slot: PlayerSlot, controller: AbortController): PreviewDocumentRequest {
    return {
      parentOrigin: deps.parentOrigin,
      transformScript: (source) => source,
      trustedScripts: [],
      multiplayer: {
        signal: controller.signal,
        async prepare(snapshot, signal) {
          const normalized = await prepareEditableStudioProject(snapshot)
          if (!normalized) throw new LabProblem('failed', 'O snapshot gravado não abriu.')
          if (normalized.id !== projectId) throw new LabProblem('changed')
          const support = labSupport(normalized)
          if (!support.ok) throw new LabProblem(support.code)
          if (isLabPythonEngine(support.engineId)) throw new LabProblem('python')
          const key = labSourceKey(normalized)
          if (sourceKey === null) {
            sourceKey = key
            const stored = deps.currentProject()
            storeKey = stored ? labSourceKey(stored) : null
          } else if (key !== sourceKey) throw new LabProblem('changed')
          // A foto do mundo é do mesmo projeto gravado que as telas abrem.
          if (worldPhoto && storeKey !== worldPhoto.storeKey) throw new LabProblem('changed')
          const local = room ?? (await openRoomFor(normalized, signal))
          if (!compiled) throw new LabProblem('failed', 'Regras ausentes.')
          const execution = await deps.createExecution({
            room: local,
            slot,
            rules: compiled.rules,
            signal,
          })
          if (execution.context.rulesHash !== compiled.rulesHash) {
            await execution.close('replaced')
            throw new LabProblem('failed', 'O hash das regras da sala diverge do compilado.')
          }
          const controls = simulatorControls(compiled.rules)
          return {
            execution,
            declarationRules: compiled.declarationRules,
            appearance: labAppearance(compiled.rules, support.engineId),
            controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
            ...(compiled.world3dMap === undefined ? {} : { engineData: compiled.world3dMap }),
          }
        },
      },
    }
  }

  /** Espera a próxima fábrica da prévia, até o prazo; sem aviso possível, desiste já. */
  function nextFactory(signal: AbortSignal, readyBy: number): Promise<void> {
    const subscribe = deps.subscribeFactory
    const remaining = readyBy - Date.now()
    if (!subscribe || remaining <= 0) return Promise.reject(new LabProblem('loading'))
    return new Promise((resolve, reject) => {
      let stop: () => void = () => {}
      const timer = setTimeout(
        () => finish(new LabProblem('loading', 'A prévia do editor não ficou pronta.')),
        remaining,
      )
      const onAbort = () => finish(signal.reason)
      function finish(error?: unknown) {
        clearTimeout(timer)
        stop()
        signal.removeEventListener('abort', onAbort)
        if (error === undefined) resolve()
        else reject(error)
      }
      signal.addEventListener('abort', onAbort, { once: true })
      stop = subscribe(() => finish())
    })
  }

  /**
   * O documento da prévia para o pedido. A prévia ainda preparando os materiais responde
   * 'loading': espera ela registrar a fábrica pronta e tenta de novo, em vez de falhar logo depois
   * de abrir o projeto.
   */
  async function documentFor(
    make: () => PreviewDocumentRequest,
    signal: AbortSignal,
  ): Promise<Exclude<Awaited<ReturnType<PreviewDocumentFactory>>, { unavailable: unknown }>> {
    let readyBy: number | null = null
    let result: Awaited<ReturnType<PreviewDocumentFactory>> | null = null
    for (;;) {
      signal.throwIfAborted()
      const factory = deps.factory()
      if (factory) {
        result = await factory(make())
        if (!('unavailable' in result) || result.unavailable !== 'loading') break
      }
      readyBy ??= Date.now() + LAB_PREVIEW_READY_DEADLINE_MS
      await nextFactory(signal, readyBy)
    }
    if ('unavailable' in result)
      throw new LabProblem(result.unavailable === 'unsaved' ? 'unsaved' : 'loading')
    return result
  }

  /** A foto do mundo gravado do Mundo 3D, num quadro escondido, antes das quatro telas. */
  async function photographWorld(project: LabProject, signal: AbortSignal) {
    if (!deps.captureFrame)
      throw new LabProblem('failed', 'O laboratório não tem onde fotografar o mundo.')
    // A mesma recusa das telas: o código da página rodaria antes do motor e do script da foto.
    const files = (project as { files?: Record<string, unknown> }).files ?? {}
    const extra =
      (project as { extraFiles?: readonly { language?: string; content?: unknown }[] })
        .extraFiles ?? []
    if (
      MULTIPLAYER_PREVIEW_LOADING['world-3d'] === 'module' &&
      pageRunsCodeWhileParsing(files['index.html'], extra)
    )
      throw new LabProblem('page', 'O projeto tem código na página (index.html).')
    const token = crypto.randomUUID()
    const keyNow = () => {
      const stored = deps.currentProject()
      return stored ? labSourceKey(stored) : null
    }
    // A fábrica grava o projeto antes de montar o documento: a foto só vale para um projeto que
    // não mudou do começo ao fim da montagem (a gravação de edições pendentes muda a chave uma vez,
    // e a montagem seguinte já é estável).
    let built: Awaited<ReturnType<typeof documentFor>> | null = null
    let before: string | null = null
    for (let attempt = 0; attempt < 3 && !built; attempt++) {
      const start = keyNow()
      const candidate = await documentFor(
        () => ({
          parentOrigin: deps.parentOrigin,
          transformScript: worldCaptureTransform,
          trustedScripts: [worldCaptureScript(token)],
          // MP-44: no Pro, a fábrica monta a árvore da foto (o Clássico ignora).
          worldCapture: true,
        }),
        signal,
      )
      if (keyNow() === start) {
        built = candidate
        before = start
      }
    }
    if (!built) throw new LabProblem('changed')
    const photo = await captureWorldPhoto({
      document: built.document,
      ...(built.frame?.src === undefined ? {} : { src: built.frame.src }),
      token,
      createFrame: deps.captureFrame,
      signal,
      deadlineMs: LAB_PREVIEW_READY_DEADLINE_MS,
    })
    const after = deps.currentProject()
    if (!after || labSourceKey(after) !== before) throw new LabProblem('changed')
    worldPhoto = { photo, storeKey: before }
  }

  async function mountAll(signal: AbortSignal) {
    for (const slot of LAB_SLOTS) {
      signal.throwIfAborted()
      const controller = new AbortController()
      slotControllers.push(controller)
      const result = await documentFor(() => request(slot, controller), signal)
      if (!result.execution) throw new LabProblem('failed', 'A prévia recusou a participação.')
      const execution = result.execution
      runs.push(execution)
      // Uma tela que encerra a participação sozinha (o motor não abriu, a cena 3D sem WebGL)
      // para a partida com o motivo, em vez de deixar as outras três esperando.
      void execution.closed.then((reason) => {
        if (reason !== 'replaced' && runs.includes(execution))
          void fail(new LabProblem('screen', `Jogador ${slot}: ${reason}`))
      })
      signal.throwIfAborted()
      await deps.mount(slot, result.document, result.execution, result.frame)
    }
  }

  /**
   * Motor Python: as regras do projeto aberto, pelo analisador da distribuição do projeto, e a sala
   * aberta antes das telas. A revisão compilada é a que cada admissão confere.
   */
  async function preparePython(
    project: LabProject,
    python: LabPythonEngineId,
    signal: AbortSignal,
  ) {
    const host = deps.python
    if (!host) throw new LabProblem('python-editor')
    if (!host.supports(project, python)) throw new LabProblem('python-runtime')
    storeKey = labSourceKey(project)
    let revision: string
    try {
      revision = await host.revision(project, signal)
    } catch (error) {
      signal.throwIfAborted()
      // A execução recusa o projeto com uma frase clara (blocos ainda não aplicados ao código,
      // dependências desatualizadas): ela é a causa, sem o prefixo do erro.
      if (error instanceof LabProblem) throw error
      const reason = error instanceof Error ? error.message : String(error)
      throw new LabProblem('python-project', reason, { reason })
    }
    signal.throwIfAborted()
    sourceKey = revision
    pythonParser = await host.parser(project, revision, signal)
    try {
      signal.throwIfAborted()
      await openRoomFor(project, signal)
    } finally {
      pythonParser?.dispose()
      pythonParser = null
    }
    const now = deps.currentProject()
    if (!now || now.id !== projectId || labSourceKey(now) !== storeKey)
      throw new LabProblem('changed')
    pythonProject = project
  }

  async function mountPythonAll(python: LabPythonEngineId, signal: AbortSignal) {
    const host = deps.python
    const compiledProject = pythonProject
    if (!host) throw new LabProblem('python-editor')
    if (!compiledProject) throw new LabProblem('failed', 'O projeto compilado não está guardado.')
    for (const slot of LAB_SLOTS) {
      signal.throwIfAborted()
      const controller = new AbortController()
      slotControllers.push(controller)
      let attached = false
      /** A tela soltou a partida sozinha: a frase dela (`report`) é o motivo, mesmo depois. */
      let released = false
      let mine: LocalMultiplayerExecution | null = null
      let refused: LabProblem | null = null
      let settle: { resolve(): void; reject(error: unknown): void } | null = null
      const entered = new Promise<void>((resolve, reject) => {
        settle = { resolve, reject }
      })
      const report = (error: unknown) => {
        const problem =
          refused ??
          (error instanceof LabProblem
            ? error
            : new LabProblem('python-screen', `Jogador ${slot}: ${String(error)}`))
        if (!attached) settle?.reject(problem)
        // A sala revogou esta execução (recomeço, fim): a tela encerra sozinha e não é falha; uma
        // revogação de outro motivo já para a partida pelo `closed`.
        else if (
          mine &&
          runs.includes(mine) &&
          (released || !mine.signal.aborted) &&
          !controller.signal.aborted
        )
          void fail(problem)
      }
      const admission: PythonMultiplayerAdmission = {
        signal: controller.signal,
        async prepare(snapshot, identity, prepareSignal) {
          try {
            if (
              snapshot.projectId !== projectId ||
              snapshot.revision !== sourceKey ||
              identity.revision !== snapshot.revision
            )
              throw new LabProblem('changed')
            const local = room
            const rules = compiled
            if (!local || !rules) throw new LabProblem('failed', 'A sala não está aberta.')
            const execution = await deps.createExecution({
              room: local,
              slot,
              rules: rules.rules,
              signal: prepareSignal,
            })
            if (execution.context.rulesHash !== rules.rulesHash) {
              await execution.close('replaced')
              throw new LabProblem('failed', 'O hash das regras da sala diverge do compilado.')
            }
            runs.push(execution)
            mine = execution
            void execution.closed.then((reason) => {
              // Solta pela tela, a partida espera a frase dela: o fechamento da ponte e o `failed`
              // da execução vêm por portas diferentes, e o fechamento costuma chegar primeiro.
              if (reason !== 'replaced' && runs.includes(execution) && !released)
                void fail(new LabProblem('python-screen', `Jogador ${slot}: ${reason}`))
            })
            return {
              execution: attachedExecution(
                execution,
                () => {
                  attached = true
                  settle?.resolve()
                },
                () => {
                  released = true
                },
              ),
              declarationRules: rules.declarationRules,
              presentation: labPythonPresentation(python, rules.rules),
            }
          } catch (error) {
            refused = error instanceof LabProblem ? error : new LabProblem('failed', String(error))
            throw error
          }
        },
      }
      host.mount(slot, admission, report, compiledProject)
      const aborted = () => settle?.reject(signal.reason)
      signal.addEventListener('abort', aborted, { once: true })
      try {
        await entered
      } finally {
        signal.removeEventListener('abort', aborted)
      }
    }
  }

  function mountScreens(signal: AbortSignal) {
    return engineId && isLabPythonEngine(engineId)
      ? mountPythonAll(engineId, signal)
      : mountAll(signal)
  }

  function startClock(local: LocalRoomClient) {
    clock?.stop()
    clock = createRoomClock({
      step: (ticks) => local.step(ticks),
      onError: (error) => void fail(error),
    })
    clock.start()
  }

  async function retireRuns() {
    for (const controller of slotControllers) controller.abort()
    slotControllers = []
    const old = runs
    runs = []
    await Promise.allSettled(old.map((run) => run.close('replaced')))
    deps.unmount()
  }

  async function teardown(phase: 'stopped' | 'failed', problem: LabProblem | null) {
    if (stopping) return stopping
    stopping = (async () => {
      clock?.stop()
      clock = null
      lifetime?.abort(problem ?? new LabProblem('changed'))
      lifetime = null
      unsubscribeProject?.()
      unsubscribeProject = null
      await retireRuns()
      unsubscribeRoom?.()
      unsubscribeRoom = null
      pythonParser?.dispose()
      pythonParser = null
      pythonProject = null
      const local = room
      room = null
      compiled = null
      sourceKey = null
      storeKey = null
      worldPhoto = null
      if (local) await local.dispose().catch((error) => console.error('[multiplayer]', error))
      set({ phase, problem, snapshot: null })
    })()
    try {
      await stopping
    } finally {
      stopping = null
    }
  }

  return {
    get state() {
      return state
    },
    async start() {
      if (busy()) return
      const project = deps.currentProject()
      if (!project) return
      const support = labSupport(project)
      if (!support.ok) {
        set({ phase: 'failed', problem: new LabProblem(support.code), snapshot: null })
        return
      }
      projectId = project.id
      engineId = support.engineId
      lifetime = new AbortController()
      const signal = lifetime.signal
      set({ phase: 'preparing', problem: null, snapshot: null, notice: null })
      watchProject()
      try {
        kernel ??= await deps.loadKernel(signal)
        if (isLabPythonEngine(support.engineId))
          await preparePython(project, support.engineId, signal)
        else if (support.engineId === 'world-3d') await photographWorld(project, signal)
        await mountScreens(signal)
        signal.throwIfAborted()
        if (!room) throw new LabProblem('failed', 'A sala não abriu.')
        startClock(room)
        set({ phase: 'playing' })
      } catch (error) {
        await fail(signal.aborted && !(error instanceof LabProblem) ? signal.reason : error)
      }
    },
    async pause() {
      const local = room
      if (state.phase !== 'playing' || !local) return
      set({ phase: 'pausing' })
      clock?.stop()
      try {
        await local.step()
        await local.pause()
        set({ phase: 'paused' })
      } catch (error) {
        await fail(error)
      }
    },
    async resume() {
      const local = room
      if (state.phase !== 'paused' || !local) return
      set({ phase: 'resuming' })
      try {
        await local.resume()
        startClock(local)
        set({ phase: 'playing' })
      } catch (error) {
        await fail(error)
      }
    },
    async restart() {
      const local = room
      if ((state.phase !== 'playing' && state.phase !== 'paused') || !local || !lifetime) return
      const signal = lifetime.signal
      const wasPaused = state.phase === 'paused'
      set({ phase: 'restarting' })
      clock?.stop()
      try {
        if (wasPaused) await local.resume()
        await local.step()
        const old = runs
        await local.reset()
        // A sala revoga as execuções antigas antes de qualquer limpeza manual.
        const reasons = await Promise.all(old.map((run) => run.closed))
        if (reasons.some((reason) => reason !== 'replaced'))
          throw new LabProblem('failed', 'A sala não revogou todas as execuções antigas.')
        await retireRuns()
        await local.start()
        await mountScreens(signal)
        signal.throwIfAborted()
        startClock(local)
        set({ phase: 'playing' })
      } catch (error) {
        await fail(error)
      }
    },
    async stop() {
      if (state.phase === 'idle' || state.phase === 'stopped' || state.phase === 'failed') return
      await teardown('stopped', null)
    },
  }
}
