/** Protected Worker composition. The interpreter receives primitive JSON facades only. */
import {
  type ConfirmedSnapshot,
  type EntityStateView,
  MULTIPLAYER_LIMITS_V1,
  type PlayerSlot,
} from '@sistemazero/core/multiplayer'
import {
  type AuthoringPresentation,
  AuthoringStateError,
} from '@sistemazero/multiplayer-client/authoring'
import {
  BRIDGE_DEADLINE_MS,
  captureMethod,
  captureNativeBridgePortFactory,
  createSandboxBridge,
  observeBridgePromise,
} from '@sistemazero/multiplayer-client/bridge'
import { pgzeroNativePose } from '../../../official-extensions/multiplayer/adapters/pythonPgzeroPose'
import { pygameNativePose } from '../../../official-extensions/multiplayer/adapters/pythonPygamePose'
import {
  raylib2dNativePose,
  raylib3dNativePose,
} from '../../../official-extensions/multiplayer/adapters/pythonRaylibPose'
import { turtleNativePose } from '../../../official-extensions/multiplayer/adapters/pythonTurtlePose'
import type { StudioExecutionIdentity } from '../../types'
import { preparePythonAuthoringSession } from './backend'
import type { PythonNativeFrameEngine } from './frameBootstrap'
import { createTurtleNativeRequester } from './nativeChannel'
import {
  PGZERO_NATIVE,
  PYGAME_NATIVE,
  type PythonNativeProtocol,
  RAYLIB2D_NATIVE,
  RAYLIB3D_NATIVE,
  readTurtleNativeRequest,
  TURTLE_NATIVE,
  type TurtleNativeCommand,
  type TurtleNativeResult,
  writeTurtleNativeRequest,
} from './nativeProtocol'
import { readPythonMultiplayerInitialization } from './protocol'

const stringify = JSON.stringify
const NativePromise = Promise
const rejectPromise = captureMethod(NativePromise.reject, NativePromise)
const schedule = captureMethod(setTimeout, globalThis)
const cancelTimer = captureMethod(clearTimeout, globalThis)
const freeze = Object.freeze
const setPrototype = Object.setPrototypeOf
const capturePort = captureNativeBridgePortFactory(MessagePort.prototype)
const invalid = stringify({ ok: false, reason: 'invalid' })
const unavailable = stringify({ ok: false, reason: 'unavailable' })
function seal<T extends object>(value: T): Readonly<T> {
  setPrototype(value, null)
  return freeze(value)
}
/**
 * The protected engine: its id, native protocol and confirmed-pose convention. The 2D engines send
 * x/y and the z/w rotation; Raylib 3D sends x/y/z and the whole quaternion (its controller reads
 * exactly those fields).
 */
export interface PythonNativeWorkerEngine {
  readonly engineId: PythonNativeFrameEngine
  readonly protocol: PythonNativeProtocol
  readonly pose: (entity: EntityStateView) =>
    | {
        readonly x: number
        readonly y: number
        readonly qz: number
        readonly qw: number
      }
    | {
        readonly x: number
        readonly y: number
        readonly z: number
        readonly qx: number
        readonly qy: number
        readonly qz: number
        readonly qw: number
      }
}
export const TURTLE_WORKER_ENGINE: PythonNativeWorkerEngine = Object.freeze({
  engineId: 'python-turtle',
  protocol: TURTLE_NATIVE,
  pose: turtleNativePose,
})
export const PGZERO_WORKER_ENGINE: PythonNativeWorkerEngine = Object.freeze({
  engineId: 'python-pgzero',
  protocol: PGZERO_NATIVE,
  pose: pgzeroNativePose,
})
export const PYGAME_WORKER_ENGINE: PythonNativeWorkerEngine = Object.freeze({
  engineId: 'python-pygame',
  protocol: PYGAME_NATIVE,
  pose: pygameNativePose,
})
export const RAYLIB2D_WORKER_ENGINE: PythonNativeWorkerEngine = Object.freeze({
  engineId: 'python-raylib-2d',
  protocol: RAYLIB2D_NATIVE,
  pose: raylib2dNativePose,
})
export const RAYLIB3D_WORKER_ENGINE: PythonNativeWorkerEngine = Object.freeze({
  engineId: 'python-raylib-3d',
  protocol: RAYLIB3D_NATIVE,
  pose: raylib3dNativePose,
})
interface Reference {
  readonly token: string
  binding: { entityId: number; generation: number; definitionId: string; player: PlayerSlot } | null
}

/**
 * Both physical ports must come from the admitted Frame bootstrap, before any author code.
 * Room admission and native readiness are independent handshakes. Document metadata alone
 * never makes status.live true. Closing this owner ends this execution, not the outer room.
 */
export function prepareTurtleWorkerOwner(options: PythonNativeWorkerOwnerOptions) {
  return preparePythonNativeWorkerOwner(TURTLE_WORKER_ENGINE, options)
}
export type PythonNativeWorkerOwner = ReturnType<typeof preparePythonNativeWorkerOwner>
export interface PythonNativeWorkerOwnerOptions {
  readonly initialization: unknown
  readonly identity: StudioExecutionIdentity
  readonly roomPort: MessagePort
  readonly nativePort: MessagePort
  readonly signal: AbortSignal
  readonly onError: (error: unknown) => void
  readonly onEventsPending: () => void
  /** Trusted Worker lifecycle event to end Frame inputs while keeping its room presentation. */
  readonly onClosed: () => void
}
export function preparePythonNativeWorkerOwner(
  engine: PythonNativeWorkerEngine,
  options: PythonNativeWorkerOwnerOptions,
) {
  const { engineId, protocol, pose } = engine
  const roomPort = capturePort(options.roomPort)
  const closeNativePort = capturePort(options.nativePort).close
  const controller = new AbortController()
  const abort = captureMethod(controller.abort, controller)
  const removeAbort = captureMethod(options.signal.removeEventListener, options.signal)
  const report = options.onError,
    notifyClosed = options.onClosed
  const references = new Map<string, Reference>()
  const get = captureMethod(references.get, references),
    put = captureMethod(references.set, references)
  const drop = captureMethod(references.delete, references),
    each = captureMethod(references.forEach, references)
  const clear = captureMethod(references.clear, references)
  let confirmRoom: () => void = () => {}
  let rejectRoom: (error: unknown) => void = () => {}
  const roomConfirmed = new NativePromise<void>((resolve, reject) => {
    confirmRoom = resolve
    rejectRoom = reject
  })
  void observeBridgePromise(roomConfirmed, null, () => {})
  let admissionTimer: ReturnType<typeof setTimeout> | undefined
  let pendingCaptures = 0
  let count = 0
  let closed = false,
    admitted = false
  let current: ConfirmedSnapshot | null = null
  let session: ReturnType<typeof preparePythonAuthoringSession<string>> | null = null
  let requester: ReturnType<typeof createTurtleNativeRequester> | null = null
  function dispose() {
    if (closed) return
    closed = true
    admitted = false
    removeAbort('abort', dispose)
    if (admissionTimer !== undefined) cancelTimer(admissionTimer)
    admissionTimer = undefined
    rejectRoom(new AuthoringStateError())
    // Every independent capability is revoked even if one cleanup or observer fails.
    cleanup(roomPort.close)
    cleanup(closeNativePort)
    cleanup(abort)
    cleanup(() => session?.dispose())
    cleanup(() => requester?.dispose())
    clear()
    count = 0
    current = null
    cleanup(notifyClosed)
  }
  function cleanup(action: () => unknown) {
    try {
      action()
    } catch (error) {
      try {
        report(error)
      } catch {
        // All remaining capabilities are still revoked by the caller.
      }
    }
  }
  function fail(error: unknown) {
    if (closed) return
    try {
      dispose()
    } finally {
      try {
        report(error)
      } catch {
        /* A reporter cannot reopen an execution. */
      }
    }
  }
  function live() {
    if (closed || !admitted) throw new AuthoringStateError()
  }
  function entityFor(player: PlayerSlot) {
    let found: EntityStateView | null = null
    for (let index = 0; current && index < current.publicState.entities.length; index++) {
      const entity = current.publicState.entities[index]
      if (!entity?.playerBinding || entity.ownerSlot !== player) continue
      if (found) throw new AuthoringStateError('Há mais de um personagem para este jogador.')
      found = entity
    }
    if (!found)
      throw new AuthoringStateError('A partida ainda não tem um personagem para este jogador.')
    return found
  }
  function boundEntity(reference: Reference) {
    const bound = reference.binding
    if (!bound || !current) return null
    for (let index = 0; index < current.publicState.entities.length; index++) {
      const entity = current.publicState.entities[index]
      if (
        entity?.entityId === bound.entityId &&
        entity.generation === bound.generation &&
        entity.definitionId === bound.definitionId &&
        entity.ownerSlot === bound.player &&
        entity.playerBinding
      )
        return entity
    }
    return null
  }
  function resolve(token: string) {
    live()
    const reference = get(token)
    if (!reference || (reference.binding && !boundEntity(reference)))
      throw new AuthoringStateError()
    return reference
  }
  function update(next: ConfirmedSnapshot) {
    current = next
    // The SDK synchronously captures initialization during construction. Only a later
    // validated transport delivery can prove the peer is present; metadata cannot.
    if (session) confirmRoom()
  }

  function send(command: TurtleNativeCommand) {
    if (closed || !requester) return rejectPromise(new AuthoringStateError())
    return requester.request(stringify(seal(command)))
  }
  const presentation: AuthoringPresentation<string> = {
    async bindPlayer(token, player) {
      const reference = resolve(token)
      if (reference.binding)
        throw new AuthoringStateError('Este personagem já está ligado à partida.')
      const entity = entityFor(player)
      const result = await send({
        op: 'bind-player',
        token,
        player,
        entityId: entity.entityId,
        generation: entity.generation,
        definitionId: entity.definitionId,
      })
      live()
      if (!result.ok || get(token) !== reference) throw new AuthoringStateError()
      const next = entityFor(player)
      if (
        next.entityId !== entity.entityId ||
        next.generation !== entity.generation ||
        next.definitionId !== entity.definitionId
      )
        throw new AuthoringStateError()
      reference.binding = {
        entityId: entity.entityId,
        generation: entity.generation,
        definitionId: entity.definitionId,
        player,
      }
    },
    async usePlayerControls(token) {
      const reference = resolve(token)
      if (!reference.binding || reference.binding.player !== current?.privateState.playerSlot)
        throw new AuthoringStateError()
      const result = await send({ op: 'use-controls', token })
      live()
      if (!result.ok || !boundEntity(reference)) throw new AuthoringStateError()
    },
    async followPlayer(token) {
      const reference = resolve(token)
      if (!reference.binding || reference.binding.player !== current?.privateState.playerSlot)
        throw new AuthoringStateError()
      const result = await send({ op: 'follow-player', token })
      live()
      if (!result.ok || !boundEntity(reference)) throw new AuthoringStateError()
    },
    dispose,
  }
  try {
    requester = createTurtleNativeRequester({
      port: options.nativePort,
      identity: options.identity,
      signal: controller.signal,
      onFailure: () => fail(new AuthoringStateError()),
      protocol,
    })
    const initialization = readPythonMultiplayerInitialization(options.initialization, {
      identity: options.identity,
      engineId,
    })
    const connection = createSandboxBridge({
      port: roomPort,
      context: initialization.context,
      rules: initialization.rules,
      signal: controller.signal,
    })
    session = preparePythonAuthoringSession({
      ...initialization,
      connection,
      presentation,
      signal: controller.signal,
      onError: fail,
      onEventsPending: options.onEventsPending,
      onConfirmed: update,
      resolveHandle: (token) => {
        resolve(token)
        return token
      },
    })
    const prepared = session
    admissionTimer = schedule(() => fail(new AuthoringStateError()), BRIDGE_DEADLINE_MS)
    const ready = observeBridgePromise(prepared.ready, () =>
      observeBridgePromise(roomConfirmed, async () => {
        const response = await send({ op: 'prepare' })
        if (closed || !response.ok) throw new AuthoringStateError()
        admitted = true
        if (admissionTimer !== undefined) cancelTimer(admissionTimer)
        admissionTimer = undefined
      }),
    )
    void observeBridgePromise(ready, null, fail)
    options.signal.addEventListener('abort', dispose, { once: true })
    if (options.signal.aborted) dispose()
    const native = seal({
      async request(raw: string): Promise<string> {
        if (closed || !admitted) return unavailable
        let command: TurtleNativeCommand
        try {
          command = readTurtleNativeRequest(
            writeTurtleNativeRequest(raw, initialization.identity, 1, protocol),
            initialization.identity,
            protocol,
          ).command
        } catch {
          return invalid
        }
        if (command.op !== 'capture' && command.op !== 'refresh' && command.op !== 'release')
          return invalid
        const reference = command.op === 'capture' ? null : get(command.token)
        if (
          command.op === 'capture'
            ? count + pendingCaptures >= MULTIPLAYER_LIMITS_V1.maxEntities
            : !reference
        )
          return invalid
        if (command.op === 'release' && reference?.binding) {
          if (boundEntity(reference)) return invalid
          drop(reference.token)
          count--
          return stringify(seal({ ok: true, token: null }))
        }
        if (command.op === 'capture') pendingCaptures++
        let result: TurtleNativeResult
        try {
          result = await send(command)
        } finally {
          if (command.op === 'capture') pendingCaptures--
        }
        live()
        if (result.ok && command.op === 'capture') {
          if (!result.token || get(result.token)) throw new AuthoringStateError()
          put(result.token, { token: result.token, binding: null })
          count++
        } else if (
          command.op === 'release' &&
          reference &&
          (result.ok || result.reason === 'invalid')
        ) {
          // This execution owns the unbound token. An invalid Frame release means its
          // source was already retired, so forgetting it is the same terminal cleanup.
          drop(reference.token)
          count--
          return stringify(seal({ ok: true, token: null }))
        }
        return stringify(result)
      },
      /**
       * Whether the room changed what the program reads (or delivered events to it) since the
       * last call. The Pygame Zero loop draws again with it; the other engines draw every frame.
       */
      changed(): boolean {
        if (closed || !admitted) return false
        return prepared.takeChange()
      },
      status(): string {
        const bindings: object[] = []
        setPrototype(bindings, null)
        if (admitted && !closed)
          each((reference) => {
            const entity = boundEntity(reference)
            bindings[bindings.length] = entity
              ? seal({
                  token: reference.token,
                  status: 'bound',
                  entityId: entity.entityId,
                  generation: entity.generation,
                  definitionId: entity.definitionId,
                  ...pose(entity),
                })
              : seal({
                  token: reference.token,
                  status: reference.binding ? 'revoked' : 'captured',
                })
          })
        return stringify(
          seal({ version: 1, live: admitted && !closed, bindings: freeze(bindings) }),
        )
      },
    })
    return seal({
      backend: prepared.backend,
      limits: prepared.limits,
      native,
      ready,
      start() {
        live()
        prepared.start()
      },
      setEventDispatchPaused: prepared.setEventDispatchPaused,
      dispose,
    })
  } catch (error) {
    dispose()
    throw error
  }
}
