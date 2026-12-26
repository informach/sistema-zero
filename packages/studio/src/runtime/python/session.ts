import { GAME_FRAME_FOCUS_ALLOW } from '@sistemazero/core/studio/frame-permissions'
import {
  assertStudioPythonActivityScope,
  type StudioPythonActivity,
  type StudioPythonActivityFeedback,
  StudioPythonActivitySchema,
  verifyStudioPythonActivityFeedback,
} from '@sistemazero/core/studio/python-activity'
import {
  readStudioPythonMissionProbe,
  type StudioPythonMissionFrameObservation,
  type StudioPythonMissionProbe,
  verifyStudioPythonMissionObservation,
} from '@sistemazero/core/studio/python-mission-observation'
import {
  PYTHON_BACKGROUND_FOCUS_FEATURE,
  PYTHON_PROJECT_SPRITE_FRAME_FEATURE,
  supportsPythonSpriteDrawEvidence,
} from '@sistemazero/core/studio/python-runtime-features'
import {
  type BridgeHostSink,
  createHostBridge,
  type HostBridge,
  observeBridgePromise,
} from '@sistemazero/multiplayer-client/bridge'
import type { LocalMultiplayerExecution } from '../../official-extensions/multiplayer/bridge/localExecution'
import {
  type StudioExecutionIdentity,
  type StudioHostAudioPreference,
  type StudioRuntimeEvent,
  type StudioRuntimeImage,
  type StudioRuntimePerformanceSlice,
  type StudioRuntimeSession,
  StudioRuntimeUnavailableError,
} from '../types'
import { createPythonAudioService } from './audio/service'
import { createPythonBootResourceBroker } from './bootResourceBroker'
import { preparePythonBootResourceHost } from './bootResourceHost'
import { pythonCanvasExtension } from './canvasExtension'
import { readPythonFrameMessage } from './frameMessages'
import {
  type PythonFrameCommand,
  type PythonRuntimePayload,
  samePythonExecutionIdentity,
} from './frameProtocol'
import type { PythonMultiplayerAdmission } from './multiplayer/admission'
import {
  isPythonNativeFrameEngine,
  PYTHON_MULTIPLAYER_ENGINE_FEATURES,
  PYTHON_MULTIPLAYER_ENGINE_NAMES,
} from './multiplayer/engineFeatures'
import { readPythonNativeFrameData } from './multiplayer/frameBootstrap'
import {
  type PgzeroPresentationBatch,
  type PgzeroPresentationInput,
  readPgzeroPresentationBatch,
} from './pgzero/presentationProtocol'
import { supportsPythonPintaScenes } from './pintaScenesContract'
import type { PythonExecutionSnapshot } from './protocol'
import type { PythonSavedFileChange } from './savedFiles'
import {
  readTurtlePresentationBatch,
  type TurtlePresentationBatch,
} from './turtle/presentationProtocol'
import { isPythonRequestId } from './workerEvents'

type Command = PythonFrameCommand extends infer Value
  ? Value extends PythonFrameCommand
    ? Omit<Value, 'protocol' | 'challenge' | 'identity' | 'commandId'>
    : never
  : never

const frameOwners = new WeakMap<HTMLIFrameElement, symbol>()

/**
 * A porta da partida compartilhada de uma execução Turtle (MP-39): o anfitrião manda lotes da
 * camada e recebe as teclas da partida. Vale só para esta execução; parar, falhar ou descartar a
 * fecha, e depois disso nada mais é enviado nem avisado.
 */
export interface PythonTurtlePresentationPort {
  readonly identity: StudioExecutionIdentity
  /** Valida e manda um lote; resolve quando o quadro confirma. */
  apply(batch: TurtlePresentationBatch): Promise<void>
  subscribeKeys(listener: (key: string, down: boolean) => void): () => void
  /** A execução ainda aceita lotes (preparada e não encerrada). */
  readonly open: boolean
}
const turtlePresentationPorts = new WeakMap<StudioRuntimeSession, PythonTurtlePresentationPort>()

/** A porta da partida de uma sessão Python com Turtle; `null` para os outros motores. */
export function pythonTurtlePresentation(
  session: StudioRuntimeSession,
): PythonTurtlePresentationPort | null {
  return turtlePresentationPorts.get(session) ?? null
}

/**
 * A porta da partida compartilhada de uma execução Pygame Zero (MP-40): o anfitrião manda lotes da
 * camada e recebe as teclas e o toque da partida. Vale só para esta execução; parar, falhar ou
 * descartar a fecha, e depois disso nada mais é enviado nem avisado.
 */
export interface PythonPgzeroPresentationPort {
  readonly identity: StudioExecutionIdentity
  /** Valida e manda um lote; resolve quando o quadro confirma. */
  apply(batch: PgzeroPresentationBatch): Promise<void>
  subscribeInput(listener: (input: PgzeroPresentationInput) => void): () => void
  /** A execução ainda aceita lotes (preparada e não encerrada). */
  readonly open: boolean
}
const pgzeroPresentationPorts = new WeakMap<StudioRuntimeSession, PythonPgzeroPresentationPort>()

/** A porta da partida de uma sessão Python com Pygame Zero; `null` para os outros motores. */
export function pythonPgzeroPresentation(
  session: StudioRuntimeSession,
): PythonPgzeroPresentationPort | null {
  return pgzeroPresentationPorts.get(session) ?? null
}

/** One host-owned iframe and one disposable execution generation. */
export function preparePythonFrameSession(options: {
  frame: HTMLIFrameElement
  frameURL: URL
  identity: StudioExecutionIdentity
  snapshot: PythonExecutionSnapshot
  signal: AbortSignal
  activity?: StudioPythonActivity
  mission?: true
  background?: true
  /** Host declares an admitted regional material; ordinary PNGs in Python remain opaque. */
  requirePintaScenes?: true
  hostAudio?: StudioHostAudioPreference
  multiplayer?: PythonMultiplayerAdmission
  /**
   * A file the program saved; the host keeps it for the next run (savedFiles.ts). A deleted
   * file comes with bytes null.
   */
  onSavedFile?(file: PythonSavedFileChange): void
}): Promise<StudioRuntimeSession> {
  const { frame, signal } = options
  const identity = Object.freeze({ ...options.identity })
  const background = options.background === true
  const requirePintaScenes = options.requirePintaScenes === true
  const activity =
    options.activity === undefined ? undefined : StudioPythonActivitySchema.parse(options.activity)
  if (activity) assertStudioPythonActivityScope(activity, options.snapshot.configuration)
  if (signal.aborted)
    return Promise.reject(signal.reason ?? new DOMException('Execução cancelada.', 'AbortError'))
  if (!frame.isConnected)
    return Promise.reject(
      new StudioRuntimeUnavailableError(
        'frame-not-mounted',
        'A área de execução não está disponível.',
      ),
    )
  if (frameOwners.has(frame))
    return Promise.reject(
      new StudioRuntimeUnavailableError(
        'frame-in-use',
        'Encerre a execução anterior antes de reutilizar esta área.',
      ),
    )
  const challenge = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  const url = new URL(options.frameURL)
  url.hash = challenge
  const owner = Symbol('python-frame-session')
  frameOwners.set(frame, owner)
  const listeners = new Set<(event: StudioRuntimeEvent) => void>()
  const pending = new Map<
    number,
    {
      capture: boolean
      resolve(snapshot?: StudioRuntimeImage | null): void
      reject(reason: unknown): void
      timer: ReturnType<typeof setTimeout>
    }
  >()
  let port: MessagePort | undefined
  const bootOwner = new AbortController()
  const bootSignal = AbortSignal.any([
    signal,
    bootOwner.signal,
    ...(options.multiplayer ? [options.multiplayer.signal] : []),
  ])
  let multiplayer: LocalMultiplayerExecution | undefined
  let roomPort: MessagePort | undefined
  let roomBridge: HostBridge | undefined
  /**
   * O quadro soltou a participação por conta própria (a ponte acabou com `disposed` antes de a
   * execução ser revogada deste lado). Ele só faz isso ao falhar ou parar, e diz qual dos dois no
   * canal da execução, que é outra porta: o fechamento da ponte pode chegar antes da frase.
   */
  let participationReleased = false
  let bootBroker: ReturnType<typeof createPythonBootResourceBroker> | undefined
  let audio: ReturnType<typeof createPythonAudioService> | undefined
  let pendingAudio: string | undefined
  let active = true
  let prepared = false
  let disposed = false
  let closed = false
  let stopPromise: Promise<void> | undefined
  let commandId = 0
  let incomingSequence = 0
  let eventSequence = 0
  let state = 'preparing'
  let inputId: string | undefined
  let commandInFlight = false
  /** A aba Desempenho: quem recebe as fatias de meio segundo do quadro (`null` = desligada). */
  let perfListener: ((slice: StudioRuntimePerformanceSlice) => void) | null = null
  // A pausa da aba Investigar: quem espera o programa parar no próximo quadro.
  let pauseWaiters: ((frame: number | null) => void)[] = []
  const settlePause = (frame: number | null) => {
    const waiting = pauseWaiters
    pauseWaiters = []
    for (const resolve of waiting) resolve(frame)
  }
  let captureInFlight = false
  let frameWindowStart = performance.now()
  let frameMessages = 0
  let activityRequested = false
  let pendingMission:
    | {
        requestId: string
        probe: StudioPythonMissionProbe
        resolve(value: StudioPythonMissionFrameObservation): void
        reject(reason: unknown): void
        timer: ReturnType<typeof setTimeout>
      }
    | undefined
  const turtle =
    !options.multiplayer &&
    pythonCanvasExtension(options.snapshot.configuration.extensions) === 'python-turtle'
  const presentationKeys = new Set<(key: string, down: boolean) => void>()
  // With the protected execution the Frame owns the match layer: no host presentation port.
  const pgzero =
    !options.multiplayer &&
    pythonCanvasExtension(options.snapshot.configuration.extensions) === 'python-pgzero'
  const presentationInputs = new Set<(input: PgzeroPresentationInput) => void>()
  let activityControlsApplied = false
  let activityControlsInFlight = false
  let pendingActivity:
    | {
        requestId: string
        resolve(value: StudioPythonActivityFeedback): void
        reject(reason: unknown): void
        timer: ReturnType<typeof setTimeout>
      }
    | undefined

  return new Promise<StudioRuntimeSession>((resolve, reject) => {
    const preparationTimer = setTimeout(
      () => fail('O ambiente Python demorou demais para iniciar.'),
      35_000,
    )
    function emit(payload: PythonRuntimePayload) {
      const event = { ...payload, identity, sequence: ++eventSequence } as StudioRuntimeEvent
      for (const listener of [...listeners]) {
        if (
          !active &&
          !(payload.type === 'state' && payload.state === 'stopped') &&
          payload.type !== 'failed'
        )
          break
        try {
          listener(event)
        } catch (error) {
          reportError(error)
        }
      }
    }
    function rejectMission(reason: unknown) {
      if (pendingMission) {
        clearTimeout(pendingMission.timer)
        pendingMission.reject(reason)
        pendingMission = undefined
      }
    }
    function rejectCommands(reason: unknown) {
      rejectMission(reason)
      for (const waiting of pending.values()) {
        clearTimeout(waiting.timer)
        waiting.reject(reason)
      }
      pending.clear()
      if (pendingActivity) {
        clearTimeout(pendingActivity.timer)
        pendingActivity.reject(reason)
        pendingActivity = undefined
      }
    }
    function cleanup() {
      if (closed) return
      closed = true
      bootOwner.abort(new DOMException('Execução encerrada.', 'AbortError'))
      bootBroker?.dispose()
      audio?.dispose()
      pendingAudio = undefined
      presentationKeys.clear()
      presentationInputs.clear()
      clearTimeout(preparationTimer)
      window.removeEventListener('message', initialize)
      signal.removeEventListener('abort', aborted)
      options.multiplayer?.signal.removeEventListener('abort', aborted)
      if (multiplayer)
        void observeBridgePromise(multiplayer.close(), null, (error) => reportError(error))
      if (roomBridge)
        void observeBridgePromise(roomBridge.close(), null, (error) => reportError(error))
      roomPort?.close()
      roomPort = undefined
      port?.close()
      port = undefined
      rejectCommands(new DOMException('Execução encerrada.', 'AbortError'))
      if (frameOwners.get(frame) === owner) {
        frameOwners.delete(frame)
        frame.removeAttribute('srcdoc')
        frame.src = 'about:blank'
      }
    }
    function fail(message: string) {
      if (!active) return
      active = false
      state = 'failed'
      const error = new StudioRuntimeUnavailableError('python-frame-failed', message)
      reject(error)
      rejectCommands(error)
      emit({ type: 'failed', code: 'runtime-unavailable', message })
      cleanup()
    }
    function send(
      command: Command,
      timeout = 5000,
    ): Promise<StudioRuntimeImage | null | undefined> {
      if (!port || closed) return Promise.reject(new Error('O canal de execução está fechado.'))
      const id = ++commandId
      return new Promise<StudioRuntimeImage | null | undefined>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          const error = new StudioRuntimeUnavailableError(
            'command-timeout',
            'O ambiente não confirmou o comando.',
          )
          reject(error)
          if (active) fail(error.message)
        }, timeout)
        pending.set(id, { capture: command.type === 'capture', resolve, reject, timer })
        try {
          port!.postMessage({
            ...command,
            protocol: 1,
            challenge,
            identity,
            commandId: id,
          } satisfies PythonFrameCommand)
        } catch (error) {
          clearTimeout(timer)
          pending.delete(id)
          reject(error)
        }
      })
    }
    let projectSpriteFrames = false
    function receive(event: MessageEvent<unknown>) {
      if (closed) return
      const now = performance.now()
      if (now - frameWindowStart >= 1000) {
        frameWindowStart = now
        frameMessages = 0
      }
      if (++frameMessages > 1000) {
        fail('O ambiente excedeu o limite de mensagens.')
        return
      }
      const message = readPythonFrameMessage(event.data)
      if (
        !message ||
        message.challenge !== challenge ||
        !samePythonExecutionIdentity(message.identity, identity) ||
        message.sequence !== incomingSequence + 1
      ) {
        fail('A mensagem não pertence à execução atual.')
        return
      }
      incomingSequence = message.sequence
      if (message.type === 'ack') {
        const waiting = pending.get(message.commandId)
        if (!waiting) {
          if (active) fail('Confirmação de comando fora de ordem.')
          return
        }
        clearTimeout(waiting.timer)
        pending.delete(message.commandId)
        if (message.ok && waiting.capture !== Object.hasOwn(message, 'snapshot')) {
          waiting.reject(new Error('A confirmação não corresponde ao comando.'))
          fail('A confirmação não corresponde ao comando.')
          return
        }
        if (message.ok) waiting.resolve(message.snapshot)
        else waiting.reject(new Error(message.error ?? 'O comando foi recusado.'))
        return
      }
      // Saved files keep arriving while a stop is under way (the frame sends the last ones).
      if (message.type === 'saved-file') {
        if (!prepared) {
          fail('Arquivo guardado fora da execução atual.')
          return
        }
        try {
          options.onSavedFile?.({ path: message.path, bytes: message.bytes })
        } catch {
          // Keeping the file is best effort: the game goes on without it.
        }
        return
      }
      if (!active) return
      if (message.type === 'perf') {
        perfListener?.(message.slice)
        return
      }
      if (message.type === 'pause') {
        if (message.held) settlePause(message.frame)
        return
      }
      if (message.type === 'turtle-presentation-key') {
        if (!turtle || !prepared) {
          fail('Tecla da partida fora da execução Turtle.')
          return
        }
        for (const listener of [...presentationKeys]) {
          try {
            listener(message.key, message.down)
          } catch (error) {
            reportError(error)
          }
        }
        return
      }
      if (message.type === 'pgzero-presentation-input') {
        if (!pgzero || !prepared) {
          fail('Entrada da partida fora da execução Pygame Zero.')
          return
        }
        for (const listener of [...presentationInputs]) {
          try {
            listener(message.input)
          } catch (error) {
            reportError(error)
          }
        }
        return
      }
      if (message.type === 'mission-result') {
        const waiting = pendingMission
        if (!options.mission || !waiting || message.requestId !== waiting.requestId) {
          fail('Observação de missão fora de ordem.')
          return
        }
        try {
          verifyStudioPythonMissionObservation(message.result.observation, waiting.probe)
          if (
            waiting.probe.type !== 'sprite' &&
            waiting.probe.type !== 'projectSprite' &&
            message.result.pose !== undefined
          )
            throw new Error('Posição gráfica não solicitada.')
        } catch {
          fail('A observação não corresponde à missão atual.')
          return
        }
        pendingMission = undefined
        clearTimeout(waiting.timer)
        waiting.resolve(message.result)
        return
      }
      if (message.type === 'prepared') {
        if (prepared || state !== 'ready') {
          fail('Preparação Python fora de ordem.')
          return
        }
        prepared = true
        clearTimeout(preparationTimer)
        resolve(session)
        return
      }
      if (message.type === 'activity-result') {
        if (!activity || !pendingActivity || message.requestId !== pendingActivity.requestId) {
          fail('Resultado de tarefa fora de ordem.')
          return
        }
        let feedback: StudioPythonActivityFeedback
        try {
          feedback = verifyStudioPythonActivityFeedback(message.feedback, activity)
        } catch {
          fail('O resultado não corresponde à tarefa atual.')
          return
        }
        const waiting = pendingActivity
        pendingActivity = undefined
        clearTimeout(waiting.timer)
        waiting.resolve(feedback)
        return
      }
      if (message.type === 'audio-request') {
        if (!prepared || state !== 'running' || pendingAudio) {
          fail('Pedido de áudio fora da execução atual.')
          return
        }
        pendingAudio = message.requestId
        void Promise.resolve()
          .then(async () => {
            if (!active || closed || pendingAudio !== message.requestId) return
            audio ??= createPythonAudioService({
              snapshot: options.snapshot,
              signal: bootSignal,
              onError: (error) => fail(error.message),
              hostAudio: options.hostAudio,
            })
            const response = await audio.exchange(message.request)
            if (!active || closed || pendingAudio !== message.requestId) return
            pendingAudio = undefined
            await send({ type: 'audio-response', requestId: message.requestId, response })
          })
          .catch((error: unknown) => {
            if (active) fail(error instanceof Error ? error.message : 'Falha do áudio Python.')
          })
        return
      }
      const payload = message.event
      // O quadro que soltou a partida e parou sem dizer por quê: o mesmo aviso de sempre.
      if (participationReleased && payload.type === 'state' && payload.state === 'stopped') {
        fail('Esta participação na partida foi encerrada.')
        return
      }
      if (payload.type === 'state') state = payload.state
      if (payload.type === 'input-request') inputId = payload.requestId
      if (payload.type === 'failed') {
        active = false
        state = 'failed'
        const error = new StudioRuntimeUnavailableError(payload.code, payload.message)
        reject(error)
        rejectCommands(error)
        emit(payload)
        cleanup()
      } else emit(payload)
    }
    async function initialize(event: MessageEvent<unknown>) {
      if (!active || port || event.source !== frame.contentWindow || event.origin !== 'null') return
      const message = event.data
      if (
        !message ||
        typeof message !== 'object' ||
        !('type' in message) ||
        message.type !== 'python-frame-ready' ||
        !('protocol' in message) ||
        message.protocol !== 1 ||
        !('challenge' in message) ||
        message.challenge !== challenge
      )
        return
      if (!('bootResources' in message) || message.bootResources !== 1) {
        fail('Protocolo de carregamento Python incompatível.')
        return
      }
      window.removeEventListener('message', initialize)
      const channel = new MessageChannel()
      port = channel.port1
      port.onmessage = receive
      port.onmessageerror = () => fail('Não foi possível ler a resposta do ambiente.')
      port.start()
      let resourcePort: MessagePort | undefined
      try {
        const result = await bootPreparation
        if (!result.ok) throw result.error
        const host = result.host
        projectSpriteFrames =
          host.features.includes(PYTHON_PROJECT_SPRITE_FRAME_FEATURE) &&
          supportsPythonSpriteDrawEvidence(host.features, options.snapshot.configuration.extensions)
        if (background && !host.features.includes(PYTHON_BACKGROUND_FOCUS_FEATURE))
          throw new StudioRuntimeUnavailableError(
            'background-focus-unsupported',
            'Atualize o ambiente Python para rodar testes sem tirar o foco da oficina.',
          )
        if (
          requirePintaScenes &&
          !supportsPythonPintaScenes(options.snapshot.configuration.extensions, host.features)
        )
          throw new StudioRuntimeUnavailableError(
            'pinta-scenes-unsupported',
            'Escolha um ambiente Python 2D que abra os cenários deste projeto.',
          )
        if (!active || closed || bootSignal.aborted) {
          channel.port2.close()
          return
        }
        let multiplayerData: ReturnType<typeof readPythonNativeFrameData>
        if (options.multiplayer) {
          // The engine comes from the validated snapshot; each one needs its own protected
          // execution in this distribution (the mark never opens an engine without it).
          const engine = pythonCanvasExtension(options.snapshot.configuration.extensions)
          if (!isPythonNativeFrameEngine(engine))
            throw new StudioRuntimeUnavailableError(
              'multiplayer-unsupported',
              'Esta partida precisa do Turtle, do Pygame Zero, do pygame-ce ou do Raylib neste ambiente Python.',
            )
          const feature = PYTHON_MULTIPLAYER_ENGINE_FEATURES[engine]
          if (!feature || !host.features.includes(feature))
            throw new StudioRuntimeUnavailableError(
              'multiplayer-unsupported',
              `Atualize o ambiente Python para jogar esta partida com ${PYTHON_MULTIPLAYER_ENGINE_NAMES[engine]}.`,
            )
          const prepared = await options.multiplayer.prepare(options.snapshot, identity, bootSignal)
          multiplayer = prepared.execution
          if (closed || !active || bootSignal.aborted || multiplayer.signal.aborted) {
            await multiplayer.close()
            channel.port2.close()
            return
          }
          multiplayerData = readPythonNativeFrameData(
            {
              initialization: {
                version: 1,
                identity,
                engineId: engine,
                rules: multiplayer.rules,
                declarationRules: prepared.declarationRules,
                context: multiplayer.context,
                initial: multiplayer.initial,
              },
              presentation: prepared.presentation,
            },
            3,
            identity,
            options.snapshot,
          )
          const room = new MessageChannel()
          const sandboxRoomPort = room.port2
          roomPort = sandboxRoomPort
          const execution = multiplayer
          const sink = execution.sink
          const bridge = await createHostBridge({
            port: room.port1,
            context: execution.context,
            rules: execution.rules,
            sink: Object.freeze<BridgeHostSink>({
              sendInput: (intent, signal) => sink.sendInput(intent, signal),
              sendAction: (intent, signal) => sink.sendAction(intent, signal),
              leave(reason, signal) {
                // Revogada daqui (sala, parada, recomeço), a execução já abortou antes de a ponte
                // acabar; com o sinal vivo, quem acabou a ponte foi o quadro.
                if (reason === 'disposed' && !execution.signal.aborted) participationReleased = true
                return sink.leave(reason, signal)
              },
            }),
            signal: bootSignal,
          })
          roomBridge = bridge
          if (closed || !active || bootSignal.aborted || multiplayer.signal.aborted) {
            await bridge.close()
            await multiplayer.close()
            sandboxRoomPort.close()
            roomPort = undefined
            channel.port2.close()
            return
          }
          multiplayer.attach(bridge)
          void observeBridgePromise(
            multiplayer.closed,
            () => {
              // Solta pelo quadro: a falha (com a frase do motor) ou a parada dele decide.
              if (active && !closed && !participationReleased)
                fail('Esta participação na partida foi encerrada.')
            },
            (error) => {
              if (active && !closed)
                fail(error instanceof Error ? error.message : 'A partida foi encerrada.')
            },
          )
        }
        const resources = new MessageChannel()
        resourcePort = resources.port2
        bootBroker = createPythonBootResourceBroker({
          port: resources.port1,
          manifest: host.manifest,
          store: host.store,
          signal: bootSignal,
          onError: (error) => fail(error.message),
        })
        if (closed || !active || bootSignal.aborted || multiplayer?.signal.aborted)
          throw new DOMException('Esta participação foi encerrada.', 'AbortError')
        frame.contentWindow!.postMessage(
          {
            type: 'python-frame-init',
            protocol: 1,
            challenge,
            identity,
            snapshot: options.snapshot,
            ...(activity ? { activity } : {}),
            ...(options.mission ? { mission: true } : {}),
            ...(background ? { background: true } : {}),
            bootResources: 1,
            // The Frame reads the engine again from the snapshot: only the two transient fields.
            ...(multiplayerData
              ? {
                  multiplayer: {
                    initialization: multiplayerData.initialization,
                    presentation: multiplayerData.presentation,
                  },
                }
              : {}),
          },
          '*',
          [channel.port2, resourcePort, ...(roomPort ? [roomPort] : [])],
        )
      } catch (error) {
        channel.port2.close()
        resourcePort?.close()
        fail(
          error instanceof StudioRuntimeUnavailableError &&
            [
              'background-focus-unsupported',
              'pinta-scenes-unsupported',
              'multiplayer-unsupported',
            ].includes(error.reasonCode)
            ? error.message
            : 'Não foi possível preparar o canal Python.',
        )
      }
    }
    async function command(value: Command, expectedState: string) {
      if (!active || !prepared || commandInFlight || state !== expectedState)
        throw new Error('O interpretador está ocupado ou não está pronto.')
      commandInFlight = true
      try {
        await send(value)
      } finally {
        commandInFlight = false
      }
    }
    function stop(): Promise<void> {
      if (stopPromise) return stopPromise
      if (!active) {
        cleanup()
        return Promise.resolve()
      }
      // Revoke before any async wait; late frames cannot emit effects again.
      active = false
      bootOwner.abort(new DOMException('Execução interrompida.', 'AbortError'))
      bootBroker?.dispose()
      state = 'stopped'
      inputId = undefined
      reject(new DOMException('Execução cancelada.', 'AbortError'))
      clearTimeout(preparationTimer)
      rejectCommands(new DOMException('Execução interrompida.', 'AbortError'))
      // Reserve the promise before callbacks, which may call stop/dispose again.
      let finish!: () => void
      stopPromise = new Promise<void>((resolve) => {
        finish = resolve
      })
      emit({ type: 'state', state: 'stopped' })
      void (port ? send({ type: 'stop' }, 200) : Promise.resolve())
        .catch(() => {})
        .finally(() => {
          cleanup()
          finish()
        })
      return stopPromise
    }
    function aborted() {
      void stop()
    }
    const session: StudioRuntimeSession = {
      identity,
      playback: { kind: 'stop-only' },
      async measurePerformance(listener) {
        if (!active || !prepared) throw new Error('O programa ainda não está rodando.')
        perfListener = listener
        await send({ type: 'perf', on: listener !== null })
      },
      async pausePython(on) {
        if (!active || !prepared) throw new Error('O programa ainda não está rodando.')
        if (!on) {
          settlePause(null)
          await send({ type: 'pause', on: false })
          return null
        }
        // O programa para no próximo quadro pintado; o que não pinta em 2 s fica esperando.
        const held = new Promise<number | null>((resolve) => {
          pauseWaiters.push(resolve)
          setTimeout(() => resolve(null), 2000)
        })
        await send({ type: 'pause', on: true })
        const frame = await held
        return frame === null ? null : { frame }
      },
      async stepPython() {
        if (!active || !prepared) throw new Error('O programa ainda não está rodando.')
        const held = new Promise<number | null>((resolve) => {
          pauseWaiters.push(resolve)
          setTimeout(() => resolve(null), 2000)
        })
        await send({ type: 'step' })
        const frame = await held
        return frame === null ? null : { frame }
      },
      async pressKey(key, down) {
        if (!active || !prepared) throw new Error('O programa ainda não está rodando.')
        if (typeof key !== 'string' || key.length > 20 || typeof down !== 'boolean')
          throw new Error('Tecla de teste inválida.')
        await send({ type: 'key', key, down })
      },
      repl: {
        kind: 'python',
        async evaluate({ requestId, source }) {
          if (!isPythonRequestId(requestId) || typeof source !== 'string' || source.length > 20_000)
            throw new Error('Comando do console inválido.')
          await command({ type: 'evaluate', requestId, source }, 'completed')
        },
      },
      run: () => command({ type: 'run' }, 'ready'),
      ...(activity
        ? {
            async applyPythonActivityControls() {
              if (
                !active ||
                !prepared ||
                activityRequested ||
                activityControlsApplied ||
                activityControlsInFlight ||
                commandInFlight ||
                !['running', 'waiting-input', 'completed'].includes(state)
              )
                throw new Error('Os controles da tarefa não estão disponíveis nesta execução.')
              activityControlsApplied = true
              // Readiness may depend on input(). Keep that independent channel
              // available while the host waits for Turtle's first event-loop turn.
              activityControlsInFlight = true
              try {
                await send({ type: 'activity-controls' }, 12_000)
                if (!active) throw new DOMException('Execução encerrada.', 'AbortError')
              } finally {
                activityControlsInFlight = false
              }
            },
            async checkPythonActivity() {
              if (
                !active ||
                !prepared ||
                activityRequested ||
                activityControlsInFlight ||
                (!!activity.recipe &&
                  !!(activity.recipe.keys.length || activity.recipe.clicks.length) &&
                  !activityControlsApplied) ||
                commandInFlight ||
                (state !== 'running' && state !== 'completed') ||
                inputId
              )
                throw new Error('A tarefa não pode ser corrigida nesta execução.')
              activityRequested = true
              const requestId = `activity-${crypto.randomUUID()}`
              const feedback = new Promise<StudioPythonActivityFeedback>((resolve, reject) => {
                const timer = setTimeout(
                  () => fail('A correção Python não respondeu dentro do prazo.'),
                  12_000,
                )
                pendingActivity = { requestId, resolve, reject, timer }
              })
              try {
                const [, result] = await Promise.all([
                  send({ type: 'activity-check', requestId }),
                  feedback,
                ])
                if (!active) throw new DOMException('Execução encerrada.', 'AbortError')
                return result
              } catch (error) {
                if (pendingActivity) {
                  clearTimeout(pendingActivity.timer)
                  pendingActivity.reject(error)
                  pendingActivity = undefined
                }
                void stop()
                throw error
              }
            },
          }
        : {}),
      async captureSnapshot() {
        if (!active || !prepared || captureInFlight)
          throw new Error('A captura não está disponível nesta execução.')
        captureInFlight = true
        try {
          const snapshot = await send({ type: 'capture' })
          if (!active) throw new DOMException('Execução encerrada.', 'AbortError')
          return snapshot ? { ...snapshot, identity } : null
        } finally {
          captureInFlight = false
        }
      },
      ...(options.mission
        ? {
            async observePythonMission(raw: StudioPythonMissionProbe) {
              if (
                !active ||
                !prepared ||
                pendingMission ||
                pendingActivity ||
                commandInFlight ||
                captureInFlight ||
                inputId ||
                !['running', 'completed'].includes(state)
              )
                throw new Error('A missão não pode observar esta execução.')
              const probe = readStudioPythonMissionProbe(raw)
              if (probe.type === 'projectSprite' && !projectSpriteFrames)
                throw new StudioRuntimeUnavailableError(
                  'project-sprite-frame-unsupported',
                  'Este ambiente Python ainda não confirma a posição gráfica por módulo.',
                )
              const requestId = `mission-${crypto.randomUUID()}`
              const result = new Promise<StudioPythonMissionFrameObservation>((resolve, reject) => {
                pendingMission = {
                  requestId,
                  probe,
                  resolve,
                  reject,
                  timer: setTimeout(
                    () => fail('A observação Python não respondeu dentro do prazo.'),
                    12_000,
                  ),
                }
              })
              try {
                const [, observation] = await Promise.all([
                  send({ type: 'mission-observe', requestId, probe }),
                  result,
                ])
                if (!active) throw new DOMException('Execução encerrada.', 'AbortError')
                return observation
              } catch (error) {
                rejectMission(error)
                void stop()
                throw error
              }
            },
          }
        : {}),
      subscribe(listener) {
        if (disposed) return () => {}
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
      stop,
      async dispose() {
        if (disposed) return stopPromise
        disposed = true
        await stop()
        listeners.clear()
      },
      async provideInput(requestId, response) {
        if (
          requestId !== inputId ||
          !response ||
          (response.kind !== 'eof' &&
            (response.kind !== 'line' ||
              typeof response.text !== 'string' ||
              response.text.length > 4096 ||
              /[\r\n]/.test(response.text)))
        )
          throw new Error('Entrada de texto inválida.')
        await command(
          {
            type: 'input',
            requestId,
            response:
              response.kind === 'eof' ? { kind: 'eof' } : { kind: 'line', text: response.text },
          },
          'waiting-input',
        )
        if (inputId === requestId) inputId = undefined
      },
    }
    if (turtle)
      turtlePresentationPorts.set(session, {
        identity,
        get open() {
          return active && prepared && !closed
        },
        async apply(batch) {
          if (!active || !prepared || closed)
            throw new Error('Esta execução Turtle não recebe mais a partida.')
          await send({ type: 'turtle-presentation', batch: readTurtlePresentationBatch(batch) })
        },
        subscribeKeys(listener) {
          if (!active || closed) return () => {}
          presentationKeys.add(listener)
          return () => {
            presentationKeys.delete(listener)
          }
        },
      })
    if (pgzero)
      pgzeroPresentationPorts.set(session, {
        identity,
        get open() {
          return active && prepared && !closed
        },
        async apply(batch) {
          if (!active || !prepared || closed)
            throw new Error('Esta execução Pygame Zero não recebe mais a partida.')
          await send({ type: 'pgzero-presentation', batch: readPgzeroPresentationBatch(batch) })
        },
        subscribeInput(listener) {
          if (!active || closed) return () => {}
          presentationInputs.add(listener)
          return () => {
            presentationInputs.delete(listener)
          }
        },
      })
    window.addEventListener('message', initialize)
    signal.addEventListener('abort', aborted, { once: true })
    options.multiplayer?.signal.addEventListener('abort', aborted, { once: true })
    if (options.multiplayer?.signal.aborted) {
      aborted()
      return
    }
    // Public pinned metadata is independent of document loading. Observe failure
    // now, but consume it only after the authenticated hello negotiates this port.
    const bootPreparation = Promise.resolve()
      .then(() =>
        preparePythonBootResourceHost({
          frameURL: new URL('frame.html', url),
          runtimeManifestSha256: identity.runtimeManifestSha256,
          signal: bootSignal,
        }),
      )
      .then(
        (host) => ({ ok: true as const, host }),
        (error: unknown) => ({ ok: false as const, error }),
      )
    frame.removeAttribute('srcdoc')
    // Pro hosts keep COEP; anonymous framing permits this isolated runtime without cookies.
    frame.setAttribute('credentialless', '')
    frame.sandbox.value = 'allow-scripts allow-pointer-lock'
    frame.allow = background ? "focus-without-user-activation 'none'" : GAME_FRAME_FOCUS_ALLOW
    frame.referrerPolicy = 'no-referrer'
    frame.src = url.href
  })
}
