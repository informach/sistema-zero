/** Trusted execution adapter. The Python program receives only the six JSON methods. */
import {
  type ConfirmedSnapshot,
  copyRuleWireJson,
  MULTIPLAYER_LIMITS_V1 as limits,
} from '@sistemazero/core/multiplayer'
import {
  AUTHORING_HANDLER_LIMIT,
  type PreparedAuthoringSessionOptions,
  prepareAuthoringSession,
} from '@sistemazero/multiplayer-client/authoring'
import { observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'

const parse = JSON.parse
const stringify = JSON.stringify
const own = Object.hasOwn
const isArray = Array.isArray
const integer = Number.isSafeInteger
const maxWireChars = limits.maxRulesBytes * 6

export const PYTHON_MULTIPLAYER_LIMITS = Object.freeze({
  json_nodes: limits.maxRulesJsonNodes,
  text_chars: limits.maxRulesBytes,
  depth: limits.maxRulesJsonDepth,
  handlers: AUTHORING_HANDLER_LIMIT,
  events: limits.maxEffectsPerTick,
  wire_chars: maxWireChars,
  players: limits.playersPerRoom,
})

export interface PythonAuthoringSessionOptions<Handle>
  extends PreparedAuthoringSessionOptions<Handle> {
  /** Engine-owned registry: only a live handle of this execution and generation is returned. */
  readonly resolveHandle: (token: string) => Handle
  /** Owner schedules an idle safe point. It must never reenter active Python here. */
  readonly onEventsPending?: () => void
}

type Subscription = { readonly operation: string; readonly stop: () => void }
const ruleOperations = new Set([
  'configure',
  'action',
  'define_action_rule',
  'define_shared',
  'define_objective',
  'my_player',
  'player_count',
  'current_player',
  'is_my_turn',
  'is_connected',
  'shared_value',
  'team_score',
  'for_each_player',
  'bind_player',
  'spawn_shared',
  'set_shared',
  'set_team',
  'set_team_score',
  'confirm_point',
  'use_player_controls',
  'start_round',
  'end_round',
  'pass_turn',
  'declare_winner',
])
const invalid = stringify({ ok: false, error: 'invalid' })
const unavailable = stringify({ ok: false, error: 'unavailable' })
const tokenPattern = /^[A-Za-z0-9_-]{1,128}$/

/**
 * What the Python queries read from a confirmed snapshot (`sz.shared_value`, `team_score`,
 * `current_player`, `is_my_turn`, `player_count`, `for_each_player`, `is_connected`,
 * `round_result`). The tick, the revision and the bodies' poses are not here: the poses reach the
 * engine through its own native owner, and a tick alone changes nothing the program reads.
 */
function readableState({ publicState: state }: ConfirmedSnapshot) {
  return stringify([
    state.players,
    state.currentPlayer,
    state.finished,
    state.globals,
    state.teams,
    state.round,
    state.winner,
    state.winnerSeatEpoch,
  ])
}

/** Owns the same SDK as JavaScript. There is no Python copy of the game's domain. */
export function preparePythonAuthoringSession<Handle>(
  options: PythonAuthoringSessionOptions<Handle>,
) {
  const controller = new AbortController()
  const report = options.onError
  const notifyPending = options.onEventsPending
  let resolveHandle: ((token: string) => Handle) | null = options.resolveHandle
  let session: ReturnType<typeof prepareAuthoringSession<Handle>> | null = null
  let closed = false
  let started = false
  let eventDispatchPaused = false
  let pending: number[] = []
  // The room changed what the program reads, or delivered events to its callbacks: an engine that
  // draws only on a change (Pygame Zero) draws again, as it would for an input event. Owner only.
  let readable: string | null = null
  let changed = false
  const forwardConfirmed = options.onConfirmed
  const subscriptions = new Map<number, Subscription>()
  function dispose() {
    if (closed) return
    closed = true
    pending = []
    resolveHandle = null
    options.signal.removeEventListener('abort', dispose)
    controller.abort()
    for (const entry of subscriptions.values()) entry.stop()
    subscriptions.clear()
    session?.dispose()
    session = null
  }
  function fail(error: unknown) {
    if (closed) return
    dispose()
    try {
      report(error)
    } catch {
      // A reporting failure cannot keep a bridge or a pending Python call alive.
    }
  }
  options.signal.addEventListener('abort', dispose, { once: true })
  if (options.signal.aborted) controller.abort()
  try {
    session = prepareAuthoringSession({
      ...options,
      signal: controller.signal,
      onError: fail,
      onConfirmed(snapshot) {
        const next = readableState(snapshot)
        if (readable !== null && next !== readable) changed = true
        readable = next
        forwardConfirmed?.(snapshot)
      },
    })
  } catch (error) {
    dispose()
    throw error
  }
  if (
    typeof resolveHandle !== 'function' ||
    (notifyPending !== undefined && typeof notifyPending !== 'function')
  ) {
    dispose()
    throw new TypeError('O motor não forneceu as referências desta execução da partida.')
  }
  const prepared = session
  const controlPlayer = prepared.api.usePlayerControls
  // A normal port close also revokes Python, rather than leaving its last snapshot readable.
  void observeBridgePromise(
    options.connection,
    (connection) => {
      void observeBridgePromise(connection.closed, dispose, fail)
    },
    fail,
  )
  function success(value: unknown = null) {
    const copied = copyRuleWireJson(value === undefined ? null : value, limits.maxRulesBytes)
    if (!copied.ok) throw new Error('Os dados da partida passaram do limite de envio.')
    return stringify({ ok: true, value: copied.value })
  }
  function payload(raw: unknown) {
    if (typeof raw !== 'string' || raw.length > maxWireChars) throw new TypeError('invalid')
    const copied = copyRuleWireJson(parse(raw), limits.maxRulesBytes)
    if (!copied.ok) throw new TypeError('invalid')
    return copied.value
  }
  function argumentsFor(raw: unknown, count: number) {
    const value = payload(raw)
    if (!isArray(value) || value.length !== count) throw new TypeError('invalid')
    return value
  }
  function text(value: unknown): string {
    if (typeof value !== 'string') throw new TypeError('invalid')
    return value
  }
  function player(value: unknown): number {
    if (typeof value !== 'number' || !integer(value) || value < 1 || value > limits.playersPerRoom)
      throw new TypeError('invalid')
    return value
  }
  function handle(value: unknown): Handle {
    if (!resolveHandle || typeof value !== 'string' || !tokenPattern.test(value))
      throw new TypeError('invalid')
    return resolveHandle(value)
  }
  function query(operation: unknown, raw: unknown): string {
    if (closed) return unavailable
    try {
      switch (operation) {
        case 'my_player':
          argumentsFor(raw, 0)
          return success(prepared.api.myPlayer())
        case 'player_count':
          argumentsFor(raw, 0)
          return success(prepared.api.playerCount())
        case 'current_player':
          argumentsFor(raw, 0)
          return success(prepared.api.currentPlayer())
        case 'is_my_turn':
          argumentsFor(raw, 0)
          return success(prepared.api.isMyTurn())
        case 'round_result':
          argumentsFor(raw, 0)
          return success(prepared.api.roundResult())
        case 'is_connected':
          return success(prepared.api.isConnected(player(argumentsFor(raw, 1)[0])))
        case 'shared_value':
          return success(prepared.api.sharedValue(text(argumentsFor(raw, 1)[0])))
        case 'team_score':
          return success(prepared.api.teamScore(text(argumentsFor(raw, 1)[0])))
        case 'for_each_player': {
          argumentsFor(raw, 0)
          const players: number[] = []
          prepared.api.forEachPlayer((slot) => players.push(slot))
          return success(players)
        }
        default:
          return invalid
      }
    } catch {
      return closed ? unavailable : invalid
    }
  }
  function rule(operation: unknown, raw: unknown): string {
    if (closed) return unavailable
    try {
      if (typeof operation !== 'string' || !ruleOperations.has(operation)) return invalid
      const argument = payload(raw)
      if (!argument || typeof argument !== 'object' || isArray(argument)) return invalid
      const rules = prepared.api.rules
      if (!own(rules, operation)) return invalid
      // The allowlist and own-property check precede indexing. No author object is invoked.
      const method = rules[operation as keyof typeof rules] as (value: unknown) => unknown
      return success(method(argument))
    } catch {
      return closed ? unavailable : invalid
    }
  }
  async function request(operation: unknown, raw: unknown): Promise<string> {
    if (closed) return unavailable
    try {
      switch (operation) {
        case 'request_action':
        case 'submit_turn': {
          const [action, values] = argumentsFor(raw, 2)
          if (
            !isArray(values) ||
            values.some((value) => typeof value !== 'number' || !Number.isFinite(value))
          )
            return invalid
          const accepted = await prepared.api.requestAction(text(action), values as number[])
          if (closed) return unavailable
          // This is only forwarding, never the action's outcome. A refused bridge is an error.
          return accepted ? success() : invalid
        }
        case 'bind_player': {
          const [target, slot] = argumentsFor(raw, 2)
          await prepared.api.bindPlayer(handle(target), player(slot))
          break
        }
        case 'use_player_controls':
          await controlPlayer(handle(argumentsFor(raw, 1)[0]))
          break
        case 'follow_player':
          await prepared.api.followPlayer(handle(argumentsFor(raw, 1)[0]))
          break
        default:
          return invalid
      }
      return closed ? unavailable : success()
    } catch {
      return closed ? unavailable : invalid
    }
  }
  function enqueue(id: number) {
    if (closed) return
    if (pending.length >= limits.maxEffectsPerTick) {
      fail(new Error('A partida recebeu mais eventos do que este programa consegue acompanhar.'))
      return
    }
    const wasEmpty = pending.length === 0
    pending.push(id)
    if (wasEmpty && !eventDispatchPaused) notifyOwner()
  }
  function notifyOwner() {
    try {
      notifyPending?.()
    } catch (error) {
      fail(error)
    }
  }
  function subscribe(operation: unknown, subject: unknown, id: unknown): string {
    if (closed) return unavailable
    try {
      if (
        typeof id !== 'number' ||
        !integer(id) ||
        id < 1 ||
        subscriptions.has(id) ||
        subscriptions.size >= AUTHORING_HANDLER_LIMIT
      )
        return invalid
      const notify = () => enqueue(id)
      let stop: () => void
      switch (operation) {
        case 'when_started':
          if (subject != null) return invalid
          stop = () => {}
          break
        case 'when_player_joined':
          if (subject != null) return invalid
          stop = prepared.api.whenPlayerJoined(notify)
          break
        case 'when_player_left':
          if (subject != null) return invalid
          stop = prepared.api.whenPlayerLeft(notify)
          break
        case 'when_shared_changed':
          stop = prepared.api.whenSharedChanged(text(subject), notify)
          break
        case 'when_objective_completed':
          stop = prepared.api.whenObjectiveCompleted(text(subject), notify)
          break
        default:
          return invalid
      }
      subscriptions.set(id, { operation, stop })
      if (operation === 'when_started' && started) enqueue(id)
      return closed ? unavailable : success()
    } catch {
      return closed ? unavailable : invalid
    }
  }
  const backend = Object.freeze(
    Object.assign(Object.create(null), {
      query,
      rule,
      request,
      subscribe,
      poll() {
        if (closed) return unavailable
        // Investigate may hold Python while the room and its presentation stay current.
        // Retain bounded notifications until the owner resumes author callbacks.
        if (eventDispatchPaused) return success({ events: [], connected: true })
        const events = pending
        pending = []
        if (events.length > 0) changed = true
        return success({ events, connected: true })
      },
      failed(code: unknown) {
        // No author exception text is exported from Python to the execution host.
        fail(
          new Error(
            code === 'callback'
              ? 'O programa parou em um evento da partida.'
              : 'A ponte desta execução da partida foi encerrada.',
          ),
        )
      },
    }),
  ) as Readonly<{
    query: typeof query
    rule: typeof rule
    request: typeof request
    subscribe: typeof subscribe
    poll(): string
    failed(code: unknown): void
  }>
  return {
    backend,
    limits: PYTHON_MULTIPLAYER_LIMITS,
    ready: prepared.ready,
    start() {
      if (closed) throw new Error('A partida desta execução não está disponível.')
      prepared.start()
      if (started) return
      started = true
      for (const [id, entry] of subscriptions) if (entry.operation === 'when_started') enqueue(id)
    },
    /** Execution owner only, never added to the six-method Python backend. */
    /**
     * Execution owner only: whether the room changed what the program reads or delivered events
     * to it since the last call (the Pygame Zero loop then calls `draw()` once more).
     */
    takeChange() {
      const result = changed && !closed
      changed = false
      return result
    },
    setEventDispatchPaused(paused: boolean) {
      if (closed) throw new Error('A partida desta execução não está disponível.')
      if (typeof paused !== 'boolean') throw new TypeError('Estado de pausa da execução inválido.')
      if (eventDispatchPaused === paused) return
      eventDispatchPaused = paused
      if (!paused && pending.length > 0) notifyOwner()
    },
    sendInput: prepared.sendInput,
    dispose,
  }
}
