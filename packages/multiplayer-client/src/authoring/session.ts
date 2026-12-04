import type { ConfirmedSnapshot, PlayerSlot } from '@sistemazero/core/multiplayer'
import { validateRules } from '@sistemazero/core/multiplayer'
import {
  captureBridgeContext,
  coalesceConfirmedSnapshots,
  createBridgeCodec,
  type SandboxBridge,
} from '../bridge'
import { createAuthoringRules, withAuthoringAliases } from './rules'
import { AuthoringStateError, createConfirmedAuthoringView } from './state'

/** The engine validates its own local references, generation and native-authority constraints. */
export interface AuthoringPresentation<Handle> {
  bindPlayer(handle: Handle, player: PlayerSlot): void
  usePlayerControls(handle: Handle): void
  followPlayer(handle: Handle): void
  /** Release only this execution's bindings, controls and camera. */
  dispose(): void
}

type ConfirmedView = Awaited<ReturnType<typeof createConfirmedAuthoringView>>

/** Owner only: publish `api`, register author handlers, then call start(). No import-time I/O. */
export async function createAuthoringSession<Handle>(options: {
  readonly connection: SandboxBridge
  readonly rules: unknown
  /** Captured by the approved compiler before engine-owned terrain augmentation. No network authority. */
  readonly declarationRules: unknown
  readonly context: unknown
  readonly initial: unknown
  readonly presentation: AuthoringPresentation<Handle>
  readonly signal: AbortSignal
  readonly onError: (error: unknown) => void
}) {
  const { connection, signal, onError } = options
  // Capture executor capabilities before any author callback can run or mutate a supplied object.
  const sendAction = connection.bridge.sendAction.bind(connection.bridge)
  const subscribe = connection.bridge.subscribeState.bind(connection.bridge)
  const releaseConnection = connection.dispose.bind(connection)
  const connectionClosed = connection.closed
  const presentation = {
    bindPlayer: options.presentation.bindPlayer.bind(options.presentation),
    usePlayerControls: options.presentation.usePlayerControls.bind(options.presentation),
    followPlayer: options.presentation.followPlayer.bind(options.presentation),
    dispose: options.presentation.dispose.bind(options.presentation),
  }
  const controller = new AbortController()
  let ended = false
  let opening: Promise<ConfirmedView> | null = null
  let view: ConfirmedView | null = null
  let pending: ConfirmedSnapshot | null = null
  let unsubscribe: (() => void) | null = null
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
  function dispose() {
    if (ended) return
    ended = true
    pending = null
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
      presentation.dispose()
    } catch (error) {
      report(error)
    } finally {
      releaseConnection()
    }
  }
  try {
    const checked = validateRules(options.rules)
    const declarations = validateRules(options.declarationRules)
    const context = captureBridgeContext(options.context)
    if (!checked.ok || !declarations.ok || signal.aborted || typeof onError !== 'function')
      throw new AuthoringStateError()
    const rules = checked.value
    function receive(state: ConfirmedSnapshot) {
      if (ended) return
      try {
        if (view) view.accept(state)
        else pending = coalesceConfirmedSnapshots(pending, state, rules)
      } catch (error) {
        // A malformed recipient or an overflowing backlog is terminal, not an author event.
        report(error)
        dispose()
      }
    }
    signal.addEventListener('abort', dispose, { once: true })
    // The view captures the initial projection synchronously, before hashing its rules.
    opening = createConfirmedAuthoringView({
      rules,
      context,
      initial: options.initial,
      onError: report,
      signal: controller.signal,
    })
    // Do not lose states between receiving the initial confirmation and completing the digest.
    unsubscribe = subscribe(receive)
    void connectionClosed.then(dispose).catch((error) => {
      report(error)
      dispose()
    })
    const [openedView, codec] = await Promise.all([
      opening,
      createBridgeCodec(context, rules, 'sandbox'),
    ])
    view = openedView
    live()
    if (pending) {
      const state = pending
      pending = null
      view.accept(state)
    }
    const confirmed = view.api
    const requestAction = (action: string, values: readonly number[] = []) => {
      live()
      const intent = { action, values }
      if (!codec.matchesIntent('action', intent)) return Promise.resolve(false)
      return sendAction(intent)
    }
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
        presentation.bindPlayer(handle, player)
      },
      usePlayerControls: (handle: Handle) => {
        live()
        presentation.usePlayerControls(handle)
      },
      followPlayer: (handle: Handle) => {
        live()
        presentation.followPlayer(handle)
      },
    })
    return Object.freeze({
      api,
      start() {
        live()
        openedView.start()
      },
      dispose,
    })
  } catch (error) {
    // `opening` may still own validation work when subscribing or the other digest fails.
    controller.abort()
    if (opening) {
      const failedOpening = await Promise.allSettled([opening])
      const result = failedOpening[0]
      if (result?.status === 'fulfilled') result.value.dispose()
    }
    dispose()
    throw error
  }
}
