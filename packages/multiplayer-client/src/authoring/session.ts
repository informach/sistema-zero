import type { ConfirmedSnapshot, PlayerSlot } from '@sistemazero/core/multiplayer'
import { validateRules } from '@sistemazero/core/multiplayer'
import {
  type BridgeIntent,
  captureBridgeCodec,
  captureBridgeContext,
  type SandboxBridge,
} from '../bridge'
import { captureMethod, observeBridgePromise, sealBridgeRecord } from '../bridge/intrinsics'
import { createAuthoringRules, withAuthoringAliases } from './rules'
import type { MultiplayerSdk } from './sdk-contract'
import { AuthoringStateError, prepareConfirmedAuthoringView } from './state'

/** The engine validates its own local references, generation and native-authority constraints. */
export interface AuthoringPresentation<Handle> {
  bindPlayer(handle: Handle, player: PlayerSlot): void | Promise<void>
  usePlayerControls(handle: Handle): void | Promise<void>
  followPlayer(handle: Handle): void | Promise<void>
  /** Release only this execution's bindings, controls and camera. */
  dispose(): void
}

interface AuthoringOptions<Handle> {
  readonly rules: unknown
  /** Captured before engine-owned terrain augmentation. No network authority. */
  readonly declarationRules: unknown
  readonly context: unknown
  readonly initial: unknown
  readonly presentation: AuthoringPresentation<Handle>
  readonly signal: AbortSignal
  readonly onError: (error: unknown) => void
  /** Owner-only presentation admission, before author callbacks; never added to api. */
  readonly onConfirmed?: (state: ConfirmedSnapshot) => void
}
export interface AuthoringSessionOptions<Handle> extends AuthoringOptions<Handle> {
  readonly connection: SandboxBridge
}
export interface PreparedAuthoringSessionOptions<Handle> extends AuthoringOptions<Handle> {
  /** Only the official execution owner receives this promise of the real bridge. */
  readonly connection: Promise<SandboxBridge>
}

function captureConnection(connection: SandboxBridge) {
  const sendAction = captureMethod(connection.bridge.sendAction, connection.bridge)
  const sendInput = captureMethod(connection.bridge.sendInput, connection.bridge)
  const subscribe = captureMethod(connection.bridge.subscribeState, connection.bridge)
  const release = captureMethod(connection.dispose, connection)
  const closed = connection.closed
  let released = false
  return sealBridgeRecord({
    sendAction,
    sendInput,
    subscribe,
    closed,
    dispose() {
      if (released) return
      released = true
      release()
    },
  })
}

type Connection = ReturnType<typeof captureConnection>
type ConfirmedView = ReturnType<typeof prepareConfirmedAuthoringView>

/** Existing async entry: capture capabilities before yielding to any author callback. */
export async function createAuthoringSession<Handle>(options: AuthoringSessionOptions<Handle>) {
  const connection = captureConnection(options.connection)
  const session = prepareSession(options, { current: connection })
  await session.ready
  session.ensureReady()
  return sealBridgeRecord({
    api: session.api,
    start: session.start,
    dispose: session.dispose,
    sendInput: session.sendInput,
  })
}

/** Owner only. Publish api synchronously, register handlers, await ready, then start(). */
export function prepareAuthoringSession<Handle>(options: PreparedAuthoringSessionOptions<Handle>) {
  const session = prepareSession(options, {
    pending: observeBridgePromise(options.connection, captureConnection),
  })
  return sealBridgeRecord({
    api: session.api,
    ready: session.ready,
    start: session.start,
    dispose: session.dispose,
    sendInput: session.sendInput,
  })
}

function prepareSession<Handle>(
  options: AuthoringOptions<Handle>,
  opening: { current: Connection } | { pending: Promise<Connection> },
) {
  const { signal, onError } = options
  const controller = new AbortController()
  let ended = false
  let connected = false
  let connection: Connection | null = 'current' in opening ? opening.current : null
  let view: ConfirmedView | null = null
  let unsubscribe: (() => void) | null = null
  let presentation: AuthoringPresentation<Handle> | null = null
  let resolveReady: () => void = () => {},
    rejectReady: (error: unknown) => void = () => {}
  const ready = new Promise<void>((resolve, reject) => {
    resolveReady = resolve
    rejectReady = reject
  })
  // An owner may register author code before awaiting readiness. A failed opening is still
  // observable through ready, but cannot become an unhandled rejection during that interval.
  void ready.catch(() => {})
  const report = (error: unknown) => {
    try {
      onError(error)
    } catch (reportError) {
      console.error('[multiplayer] não foi possível informar o erro da execução', reportError)
    }
  }
  function live() {
    if (ended || signal.aborted) throw new AuthoringStateError()
  }
  function ensureReady() {
    live()
    if (!connected) throw new AuthoringStateError('Aguarde a partida ficar pronta para começar.')
  }
  function release(captured: Connection) {
    try {
      captured.dispose()
    } catch (error) {
      report(error)
    }
  }
  function dispose() {
    if (ended) return
    ended = true
    connected = false
    rejectReady(new AuthoringStateError())
    signal.removeEventListener('abort', dispose)
    controller.abort()
    const stop = unsubscribe
    unsubscribe = null
    try {
      stop?.()
    } catch (error) {
      report(error)
    }
    view?.dispose()
    try {
      presentation?.dispose()
    } catch (error) {
      report(error)
    } finally {
      if (connection) release(connection)
    }
  }
  function receive(state: ConfirmedSnapshot) {
    if (ended) return
    try {
      view?.accept(state)
    } catch (error) {
      report(error)
      dispose()
    }
  }
  function bindConnection(captured: Connection) {
    if (ended) {
      release(captured)
      return
    }
    connection = captured
    try {
      live()
      void observeBridgePromise(captured.closed, dispose, (error) => {
        report(error)
        dispose()
      })
      const stop = captured.subscribe(receive)
      if (ended) {
        stop()
        return
      }
      unsubscribe = stop
      live()
      connected = true
      resolveReady()
    } catch (error) {
      rejectReady(error)
      if (!ended) report(error)
      dispose()
    }
  }
  // Always retain ownership of a physically opening bridge, even when validation/abort ends
  // this document first. There is no queued author action to replay when it eventually opens.
  if ('pending' in opening)
    void opening.pending
      .then(bindConnection, (error: unknown) => {
        rejectReady(error)
        if (!ended) report(error)
        dispose()
      })
      .catch((error) => {
        rejectReady(error)
        if (!ended) report(error)
        dispose()
      })
  try {
    presentation = {
      bindPlayer: captureMethod(options.presentation.bindPlayer, options.presentation),
      usePlayerControls: captureMethod(
        options.presentation.usePlayerControls,
        options.presentation,
      ),
      followPlayer: captureMethod(options.presentation.followPlayer, options.presentation),
      dispose: captureMethod(options.presentation.dispose, options.presentation),
    }
    const checked = validateRules(options.rules)
    const declarations = validateRules(options.declarationRules)
    const context = captureBridgeContext(options.context)
    if (!checked.ok || !declarations.ok || signal.aborted || typeof onError !== 'function')
      throw new AuthoringStateError()
    const rules = checked.value
    const codec = captureBridgeCodec(context, rules, 'sandbox')
    view = prepareConfirmedAuthoringView({
      rules,
      context,
      initial: options.initial,
      onError: report,
      signal: controller.signal,
      onConfirmed: options.onConfirmed,
    })
    const openedView = view
    signal.addEventListener('abort', dispose, { once: true })
    // Existing connected callers subscribe before returning or yielding, as before.
    if ('current' in opening) bindConnection(opening.current)
    live()
    const confirmed = view.api
    const requestAction = (action: string, values: readonly number[] = []) => {
      live()
      const intent = { action, values }
      if (!connected || !connection || !codec.matchesIntent('action', intent))
        return Promise.resolve(false)
      return connection.sendAction(intent)
    }
    const preparedPresentation = presentation
    const api = withAuthoringAliases({
      rules: createAuthoringRules(declarations.value, live),
      myPlayer: () => {
        live()
        return confirmed.myPlayer()
      },
      playerCount: () => {
        live()
        return confirmed.playerCount()
      },
      isConnected: (player: number) => {
        live()
        return confirmed.isConnected(player)
      },
      currentPlayer: () => {
        live()
        return confirmed.currentPlayer()
      },
      isMyTurn: () => {
        live()
        return confirmed.isMyTurn()
      },
      sharedValue: (field: string) => {
        live()
        return confirmed.sharedValue(field)
      },
      teamScore: (team: string) => {
        live()
        return confirmed.teamScore(team)
      },
      roundResult: () => {
        live()
        return confirmed.roundResult()
      },
      whenStarted: (handler: () => void) => {
        live()
        return confirmed.subscribe('started', handler)
      },
      whenPlayerJoined: (handler: () => void) => {
        live()
        return confirmed.subscribe('player-joined', handler)
      },
      whenPlayerLeft: (handler: () => void) => {
        live()
        return confirmed.subscribe('player-left', handler)
      },
      whenSharedChanged: (field: string, handler: () => void) => {
        live()
        return confirmed.subscribe('shared-value', handler, field)
      },
      whenObjectiveCompleted: (objective: string, handler: () => void) => {
        live()
        return confirmed.subscribe('objective', handler, objective)
      },
      forEachPlayer: (handler: (player: PlayerSlot) => void) => {
        live()
        if (typeof handler !== 'function') throw new AuthoringStateError()
        for (const player of confirmed.players()) {
          if (ended) break
          handler(player)
        }
      },
      requestAction,
      submitTurn: requestAction,
      bindPlayer: (handle: Handle, player: number) => {
        live()
        if (player !== 1 && player !== 2 && player !== 3 && player !== 4)
          throw new AuthoringStateError()
        return preparedPresentation.bindPlayer(handle, player)
      },
      usePlayerControls: (handle: Handle) => {
        live()
        return preparedPresentation.usePlayerControls(handle)
      },
      followPlayer: (handle: Handle) => {
        live()
        return preparedPresentation.followPlayer(handle)
      },
    } satisfies MultiplayerSdk<Handle>)
    return sealBridgeRecord({
      api,
      ready,
      ensureReady,
      sendInput(intent: BridgeIntent) {
        if (
          ended ||
          signal.aborted ||
          !connected ||
          !connection ||
          !codec.matchesIntent('input', intent)
        )
          return false
        return connection.sendInput(intent)
      },
      start() {
        ensureReady()
        openedView.start()
      },
      dispose,
    })
  } catch (error) {
    rejectReady(error)
    dispose()
    throw error
  }
}
