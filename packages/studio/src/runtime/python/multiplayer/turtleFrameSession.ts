/** The protected Frame owns presentation and the outer bridge; the Worker never receives them. */

import {
  type ConfirmedSnapshot,
  type EngineId,
  multiplayerActionChannel,
} from '@sistemazero/core/multiplayer'
import { prepareConfirmedAuthoringView } from '@sistemazero/multiplayer-client/authoring'
import {
  BRIDGE_DEADLINE_MS,
  captureNativeBridgePortFactory,
  createHostBridge,
  createSandboxBridge,
  type HostBridge,
  observeBridgePromise,
  type SandboxBridge,
} from '@sistemazero/multiplayer-client/bridge'
import type {
  AdapterPresentationDescriptor,
  EngineRuntimeBridge,
  ParticipantState,
} from '../../../official-extensions/multiplayer/adapter-runtime-contract'
import { PYTHON_PGZERO_PRESENTATION } from '../../../official-extensions/multiplayer/adapters/pythonPgzeroPresentation'
import {
  createPythonPgzeroRuntimeBridge,
  pythonPgzeroShapes,
} from '../../../official-extensions/multiplayer/adapters/pythonPgzeroRuntimeBridge'
import { PYTHON_PYGAME_PRESENTATION } from '../../../official-extensions/multiplayer/adapters/pythonPygamePresentation'
import {
  createPythonPygameRuntimeBridge,
  pythonPygameShapes,
} from '../../../official-extensions/multiplayer/adapters/pythonPygameRuntimeBridge'
import {
  PYTHON_RAYLIB2D_PRESENTATION,
  PYTHON_RAYLIB3D_PRESENTATION,
} from '../../../official-extensions/multiplayer/adapters/pythonRaylibPresentation'
import {
  createPythonRaylib2dRuntimeBridge,
  createPythonRaylib3dRuntimeBridge,
  pythonRaylibShapes,
} from '../../../official-extensions/multiplayer/adapters/pythonRaylibRuntimeBridge'
import { PYTHON_TURTLE_PRESENTATION } from '../../../official-extensions/multiplayer/adapters/pythonTurtlePresentation'
import { createPythonTurtleRuntimeBridge } from '../../../official-extensions/multiplayer/adapters/pythonTurtleRuntimeBridge'
import {
  createReplicaAdapter,
  type MovementLayout,
} from '../../../official-extensions/multiplayer/adapters/replicaAdapter'
import { simulatorControls } from '../../../official-extensions/multiplayer/simulator/rulesControls'
import type { StudioExecutionIdentity } from '../../types'
import type { PgzeroRenderer } from '../pgzero/renderer'
import type { RaylibRenderer } from '../raylib/renderer'
import type { TurtleRenderer } from '../turtle/renderer'
import { createTurtleNativeReceiver } from './nativeChannel'
import {
  PGZERO_NATIVE,
  PYGAME_NATIVE,
  type PythonNativeProtocol,
  RAYLIB2D_NATIVE,
  RAYLIB3D_NATIVE,
  TURTLE_NATIVE,
} from './nativeProtocol'
import {
  readPgzeroFramePresentation,
  readPygameFramePresentation,
  readRaylib2dFramePresentation,
  readRaylib3dFramePresentation,
} from './pgzeroFramePresentation'
import { readPythonMultiplayerInitialization } from './protocol'
import {
  createPgzeroFrameOwner,
  createPygameFrameOwner,
  createRaylibFrameOwner,
  createTurtleFrameOwner,
} from './turtleFrameOwner'
import { readTurtleFramePresentation } from './turtleFramePresentation'

const capturePort = captureNativeBridgePortFactory(MessagePort.prototype)

/** The caller transfers both ports exactly once, after the Python Worker has finished booting. */
export interface TurtleWorkerBootstrap {
  readonly initialization: ReturnType<typeof readPythonMultiplayerInitialization>
  readonly identity: StudioExecutionIdentity
  readonly roomPort: MessagePort
  readonly nativePort: MessagePort
}

interface FrameSessionOptions {
  readonly initialization: unknown
  readonly presentation: unknown
  readonly identity: StudioExecutionIdentity
  readonly outerPort: MessagePort
  readonly signal: AbortSignal
  readonly onError: (error: unknown) => void
  /** Revoke in the Worker before resolving a source-ending graphics reply. No authority grant. */
  readonly onExecutionEnded: () => void
}
/** The owner pieces of one engine, built from the already-validated rules and presentation. */
interface FrameSessionParts {
  readonly owner: {
    readonly runtime: EngineRuntimeBridge<EngineId> & {
      validateState(state: ParticipantState): void
      stop(): void
      resume(): void
      dispose(): void
    }
    handle: ReturnType<typeof createTurtleFrameOwner>['handle']
    endExecution(): void
    hasLiveBinding(): boolean
  }
  readonly movement: MovementLayout | null
}
interface FrameSessionEngine {
  readonly engineId:
    | 'python-turtle'
    | 'python-pgzero'
    | 'python-pygame'
    | 'python-raylib-2d'
    | 'python-raylib-3d'
  readonly protocol: PythonNativeProtocol
  readonly descriptor: AdapterPresentationDescriptor
  build(
    initialization: ReturnType<typeof readPythonMultiplayerInitialization>,
    presentation: unknown,
    fail: (error: unknown) => void,
  ): FrameSessionParts
  /** Turtle only: a replaced child screen ends the binding (`graphicsSettled`). */
  readonly sourceEpoch?: () => number
  readonly onSourceEnding?: (listener: () => void) => () => void
}

export function prepareTurtleFrameSession(
  options: FrameSessionOptions & { readonly renderer: TurtleRenderer },
) {
  const renderer = options.renderer
  return prepareNativeFrameSession(options, {
    engineId: 'python-turtle',
    protocol: TURTLE_NATIVE,
    descriptor: PYTHON_TURTLE_PRESENTATION,
    sourceEpoch: () => renderer.native.epoch(),
    onSourceEnding: (listener) => renderer.native.onSourceEnding(listener),
    build(initialization, raw, fail) {
      const presentation = readTurtleFramePresentation(raw, initialization.rules)
      const base = createPythonTurtleRuntimeBridge({
        target: renderer.presentation,
        definitions: initialization.rules.entities.map((entity) => entity.id),
        appearance: presentation.appearance,
        palette: presentation.palette,
        drawingBudget: presentation.drawingBudget,
        descriptor: PYTHON_TURTLE_PRESENTATION,
        controls: {
          dimension: '2d',
          movement: presentation.controls.movement,
          buttons: presentation.controls.buttons,
          choiceLabel: simulatorControls(initialization.rules).choiceLabel,
        },
        buttons: presentation.controls.keys,
        authoringControls: true,
        systemHud: false,
        onError: fail,
      })
      const owner = createTurtleFrameOwner({
        base,
        native: renderer.native,
        playerSlot: initialization.context.playerSlot,
        seatEpoch: initialization.context.seatEpoch,
      })
      return { owner, movement: presentation.controls.movement }
    },
  })
}

/**
 * Pygame Zero: the same protected composition as the Turtle, with the MP-40 layer of the Pygame
 * Zero renderer and the child's real Actor adopted by its own layer actor.
 */
export function preparePgzeroFrameSession(
  options: FrameSessionOptions & { readonly renderer: PgzeroRenderer },
) {
  const layer = options.renderer.presentation
  if (!layer) throw new Error('A camada da partida não está disponível neste jogo.')
  return prepareNativeFrameSession(options, {
    engineId: 'python-pgzero',
    protocol: PGZERO_NATIVE,
    descriptor: PYTHON_PGZERO_PRESENTATION,
    build(initialization, raw, fail) {
      const presentation = readPgzeroFramePresentation(raw, initialization.rules)
      const base = createPythonPgzeroRuntimeBridge({
        target: layer,
        definitions: initialization.rules.entities.map((entity) => entity.id),
        appearance: presentation.appearance,
        shapes: pythonPgzeroShapes(initialization.rules),
        palette: presentation.palette,
        descriptor: PYTHON_PGZERO_PRESENTATION,
        controls: {
          dimension: '2d',
          movement: presentation.controls.movement,
          buttons: presentation.controls.buttons,
          choiceLabel: simulatorControls(initialization.rules).choiceLabel,
        },
        buttons: presentation.controls.keys,
        authoringControls: true,
        systemHud: false,
        onError: fail,
      })
      const owner = createPgzeroFrameOwner({
        base,
        presentation: layer,
        playerSlot: initialization.context.playerSlot,
        seatEpoch: initialization.context.seatEpoch,
      })
      return { owner, movement: presentation.controls.movement }
    },
  })
}

/**
 * pygame-ce: the same protected composition, with the MP-40 layer of the shared renderer (the
 * pygame-ce screen arrives as pixels) and the child's real Sprite adopted by its own layer actor:
 * the game keeps drawing it at the confirmed pose, the layer stops painting that actor's body.
 */
export function preparePygameFrameSession(
  options: FrameSessionOptions & { readonly renderer: PgzeroRenderer },
) {
  const layer = options.renderer.presentation
  if (!layer) throw new Error('A camada da partida não está disponível neste jogo.')
  return prepareNativeFrameSession(options, {
    engineId: 'python-pygame',
    protocol: PYGAME_NATIVE,
    descriptor: PYTHON_PYGAME_PRESENTATION,
    build(initialization, raw, fail) {
      const presentation = readPygameFramePresentation(raw, initialization.rules)
      const base = createPythonPygameRuntimeBridge({
        target: layer,
        definitions: initialization.rules.entities.map((entity) => entity.id),
        appearance: presentation.appearance,
        shapes: pythonPygameShapes(initialization.rules),
        palette: presentation.palette,
        descriptor: PYTHON_PYGAME_PRESENTATION,
        controls: {
          dimension: '2d',
          movement: presentation.controls.movement,
          buttons: presentation.controls.buttons,
          choiceLabel: simulatorControls(initialization.rules).choiceLabel,
        },
        buttons: presentation.controls.keys,
        authoringControls: true,
        systemHud: false,
        onError: fail,
      })
      const owner = createPygameFrameOwner({
        base,
        presentation: layer,
        playerSlot: initialization.context.playerSlot,
        seatEpoch: initialization.context.seatEpoch,
      })
      return { owner, movement: presentation.controls.movement }
    },
  })
}

/**
 * Raylib 2D and Raylib 3D: the same protected composition, with the MP-40 layer over the Raylib
 * WebGL screen (2D in the game's Camera2D, 3D projected with the game's camera) and the child's
 * real struct adopted by its own layer actor: the game keeps drawing it at the confirmed pose, the
 * layer stops painting that actor's body.
 */
export function prepareRaylibFrameSession(
  options: FrameSessionOptions & {
    readonly renderer: RaylibRenderer
    readonly engineId: 'python-raylib-2d' | 'python-raylib-3d'
  },
) {
  const layer = options.renderer.presentation
  if (!layer) throw new Error('A camada da partida não está disponível neste jogo.')
  const world = options.engineId === 'python-raylib-3d'
  const descriptor = world ? PYTHON_RAYLIB3D_PRESENTATION : PYTHON_RAYLIB2D_PRESENTATION
  return prepareNativeFrameSession(options, {
    engineId: options.engineId,
    protocol: world ? RAYLIB3D_NATIVE : RAYLIB2D_NATIVE,
    descriptor,
    build(initialization, raw, fail) {
      const presentation = (world ? readRaylib3dFramePresentation : readRaylib2dFramePresentation)(
        raw,
        initialization.rules,
      )
      const bridgeOptions = {
        target: layer,
        definitions: initialization.rules.entities.map((entity) => entity.id),
        appearance: presentation.appearance,
        shapes: pythonRaylibShapes(initialization.rules),
        palette: presentation.palette,
        descriptor,
        controls: {
          dimension: world ? ('3d' as const) : ('2d' as const),
          movement: presentation.controls.movement,
          buttons: presentation.controls.buttons,
          choiceLabel: simulatorControls(initialization.rules).choiceLabel,
        },
        buttons: presentation.controls.keys,
        authoringControls: true,
        systemHud: false,
        onError: fail,
      }
      const base = world
        ? createPythonRaylib3dRuntimeBridge(bridgeOptions)
        : createPythonRaylib2dRuntimeBridge(bridgeOptions)
      const owner = createRaylibFrameOwner({
        base,
        presentation: layer,
        playerSlot: initialization.context.playerSlot,
        seatEpoch: initialization.context.seatEpoch,
        tokenPrefix: world ? 'raylib3d' : 'raylib2d',
      })
      return { owner, movement: presentation.controls.movement }
    },
  })
}

function prepareNativeFrameSession(options: FrameSessionOptions, engine: FrameSessionEngine) {
  const physical = capturePort(options.outerPort)
  const frame = new AbortController(),
    execution = new AbortController()
  let ended = false,
    executionEnded = false,
    taken = false
  let outer: SandboxBridge | null = null,
    inner: HostBridge | null = null
  let stopState: (() => void) | null = null
  let stopSource: (() => void) | null = null
  let receiver: ReturnType<typeof createTurtleNativeReceiver> | null = null
  let owner: FrameSessionParts['owner'] | null = null
  let adapter: ReturnType<typeof createReplicaAdapter> | null = null
  let view: ReturnType<typeof prepareConfirmedAuthoringView> | null = null
  let held: MessagePort[] = []
  let resolvePeer: () => void = () => {},
    rejectPeer: (error: unknown) => void = () => {}
  const peer = new Promise<void>((resolve, reject) => {
    resolvePeer = resolve
    rejectPeer = reject
  })
  void observeBridgePromise(peer, null, () => {})
  let deadline: ReturnType<typeof setTimeout> | undefined
  function report(error: unknown) {
    try {
      options.onError(error)
    } catch (failure) {
      console.error('[multiplayer] não foi possível informar a falha da apresentação', failure)
    }
  }
  function cleanup(action: () => unknown) {
    try {
      action()
    } catch (error) {
      report(error)
    }
  }
  function dispose() {
    if (ended) return
    ended = true
    if (deadline !== undefined) clearTimeout(deadline)
    deadline = undefined
    rejectPeer(new Error('Esta execução da partida foi encerrada.'))
    options.signal.removeEventListener('abort', dispose)
    cleanup(endExecution)
    cleanup(() => frame.abort())
    cleanup(() => stopState?.())
    cleanup(() => stopSource?.())
    stopSource = null
    stopState = null
    cleanup(() => view?.dispose())
    cleanup(() => adapter?.detach())
    cleanup(() => owner?.runtime.dispose())
    cleanup(() => outer?.dispose())
    cleanup(physical.close)
  }
  function fail(error: unknown) {
    if (ended) return
    dispose()
    report(error)
  }
  function endExecution() {
    if (executionEnded) return
    executionEnded = true
    cleanup(() => owner?.endExecution())
    // One final release of held movement, then no continuing execution input.
    if (!ended) cleanup(() => flushInput())
    cleanup(() => execution.abort())
    cleanup(() => receiver?.dispose())
    receiver = null
    for (const port of held) cleanup(() => port.close())
    held = []
    if (inner) void observeBridgePromise(inner.close(), null, report)
    cleanup(options.onExecutionEnded)
  }
  let latest: ConfirmedSnapshot | null = null
  let movementAction: string | null = null
  function flushInput() {
    if (!outer || !adapter || !latest) return
    for (const input of adapter.collectInput(latest.publicState.tick + 1)) {
      // Revocation keeps only neutral movement releases. Never forward a queued action
      // or a held direction after the Python execution has ended.
      if (
        executionEnded &&
        (input.action !== movementAction || input.values.some((value) => value !== 0))
      )
        continue
      const action = initialization.rules.actions.find((action) => action.id === input.action)
      if (!action) throw new Error('O controle não corresponde às regras desta partida.')
      const intent = { action: input.action, values: input.values }
      if (multiplayerActionChannel(action) === 'command')
        void observeBridgePromise(outer.bridge.sendAction(intent), null, fail)
      else outer.bridge.sendInput(intent)
    }
  }
  let initialization: ReturnType<typeof readPythonMultiplayerInitialization>
  try {
    initialization = readPythonMultiplayerInitialization(options.initialization, {
      identity: options.identity,
      engineId: engine.engineId,
    })
    const parts = engine.build(initialization, options.presentation, fail)
    owner = parts.owner
    const movement = parts.movement
    movementAction = movement?.action ?? null
    if (engine.onSourceEnding)
      stopSource = engine.onSourceEnding(() => {
        if (owner?.hasLiveBinding()) endExecution()
      })
    adapter = createReplicaAdapter(owner.runtime, engine.descriptor, () => movement)
    adapter.prepare({ playerSlot: initialization.context.playerSlot, rules: initialization.rules })
    view = prepareConfirmedAuthoringView({
      rules: initialization.rules,
      context: initialization.context,
      initial: initialization.initial,
      signal: frame.signal,
      onError: fail,
      onConfirmed(snapshot) {
        adapter?.applyParticipant(snapshot, snapshot.effects)
        latest = snapshot
        if (inner && !executionEnded && !inner.pushState(snapshot))
          throw new Error('A confirmação do interpretador foi recusada.')
        if (view) {
          // Excludes the SDK's synchronous initial metadata capture.
          resolvePeer()
          if (deadline !== undefined) clearTimeout(deadline)
          deadline = undefined
        }
        flushInput()
      },
    })
    const connection = createSandboxBridge({
      port: physical,
      context: initialization.context,
      rules: initialization.rules,
      signal: frame.signal,
    })
    const connected = observeBridgePromise(connection, (bridge) => {
      if (ended) {
        bridge.dispose()
        throw new Error('Esta execução da partida foi encerrada.')
      }
      outer = bridge
      stopState = bridge.bridge.subscribeState((snapshot) => {
        try {
          view?.accept(snapshot)
        } catch (error) {
          fail(error)
        }
      })
      void observeBridgePromise(bridge.closed, dispose, fail)
      view?.start()
    })
    const ready = observeBridgePromise(connected, () => peer)
    void observeBridgePromise(ready, null, fail)
    deadline = setTimeout(
      () => fail(new Error('A sala não confirmou esta execução.')),
      BRIDGE_DEADLINE_MS,
    )
    options.signal.addEventListener('abort', dispose, { once: true })
    if (options.signal.aborted) dispose()
    const readEpoch = engine.sourceEpoch
    let sourceEpoch = readEpoch ? readEpoch() : 0
    return Object.freeze({
      ready,
      /** Checked after each graphics exchange, before its reply can resume Python. */
      graphicsSettled() {
        if (ended || !owner || !latest || !readEpoch) return
        const next = readEpoch()
        if (next !== sourceEpoch) {
          sourceEpoch = next
          if (owner.hasLiveBinding()) endExecution()
          owner.runtime.validateState(latest)
        }
      },
      async takeWorkerBootstrap(): Promise<TurtleWorkerBootstrap> {
        if (taken || executionEnded || ended)
          throw new Error('A capacidade desta execução já foi utilizada.')
        taken = true
        try {
          await ready
          if (executionEnded || ended || !outer || !latest)
            throw new Error('Esta execução da partida foi encerrada.')
          const roomPorts = new MessageChannel(),
            nativePorts = new MessageChannel()
          held = [roomPorts.port1, roomPorts.port2, nativePorts.port1, nativePorts.port2]
          receiver = createTurtleNativeReceiver({
            port: nativePorts.port1,
            identity: initialization.identity,
            signal: execution.signal,
            protocol: engine.protocol,
            onFailure: endExecution,
            handle: (command, signal) => {
              if (!owner) throw new Error('As referências desta execução foram encerradas.')
              return owner.handle(command, signal)
            },
          })
          const host = await createHostBridge({
            port: capturePort(roomPorts.port1),
            context: initialization.context,
            rules: initialization.rules,
            signal: execution.signal,
            sink: {
              sendInput(intent) {
                if (executionEnded || !outer) throw new Error('A execução foi encerrada.')
                outer.bridge.sendInput(intent)
              },
              sendAction(intent) {
                if (executionEnded || !outer) throw new Error('A execução foi encerrada.')
                return outer.bridge.sendAction(intent)
              },
              async leave() {
                endExecution()
              },
            },
          })
          if (executionEnded || ended || !latest) {
            await host.close()
            throw new Error('Esta execução da partida foi encerrada.')
          }
          inner = host
          const initial = latest
          if (!host.pushState(initial)) {
            endExecution()
            throw new Error('A sala não confirmou o início do interpretador.')
          }
          return Object.freeze({
            initialization: { ...initialization, initial },
            identity: initialization.identity,
            roomPort: roomPorts.port2,
            nativePort: nativePorts.port2,
          })
        } catch (error) {
          fail(error)
          throw error
        }
      },
      endExecution,
      pause(paused: boolean) {
        if (!ended) paused ? owner?.runtime.stop() : owner?.runtime.resume()
      },
      dispose,
    })
  } catch (error) {
    dispose()
    throw error
  }
}
