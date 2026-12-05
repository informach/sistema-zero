import {
  type ConfirmedSnapshot,
  MULTIPLAYER_LIMITS_V1 as limits,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { coalesceConfirmedSnapshots } from './confirmed'
import { captureMethod, sealBridgeRecord } from './intrinsics'
import {
  type BridgeCloseReason,
  type BridgeCodec,
  type BridgeIntent,
  type BridgePacket,
  BridgeProtocolError,
  createBridgeCodec,
} from './protocol'

/** Only the execution owns this port. It is never exposed to the author's program. */
export interface BridgePort {
  postMessage(message: Uint8Array): void
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void
  addEventListener(type: 'messageerror', listener: () => void): void
  removeEventListener(type: 'message', listener: (event: { data: unknown }) => void): void
  removeEventListener(type: 'messageerror', listener: () => void): void
  start(): void
  close(): void
}

export const BRIDGE_DEADLINE_MS = 10_000
export const BRIDGE_MAX_SUBSCRIBERS = 16
type Payload<T> = T extends { sequence: number } ? Omit<T, 'sequence'> : never
type BridgePayload = Payload<BridgePacket>
type Fault = 'observer' | 'cleanup' | 'port'
interface Options {
  readonly port: BridgePort
  readonly context: unknown
  readonly rules: unknown
  readonly signal?: AbortSignal
  /** Host-controlled monotonic time; local simulation may use its own clock. */
  readonly clockMs?: () => number
  readonly onFault?: (code: Fault) => void
}

class Bucket {
  private tokens: number
  constructor(
    private readonly rate: number,
    private readonly burst: number,
    private time: number,
  ) {
    this.tokens = burst
  }
  take(now: number): boolean {
    this.tokens = Math.min(this.burst, this.tokens + ((now - this.time) * this.rate) / 1000)
    this.time = now
    if (this.tokens < 1) return false
    this.tokens--
    return true
  }
}

/** Sequence, listener and port ownership are identical on both ends. */
function channel(
  options: Options,
  codec: BridgeCodec,
  terminalMessage: 'closed' | 'release',
  receive: (packet: BridgePacket) => void,
  terminate: (reason: BridgeCloseReason) => void,
) {
  // Binding itself uses the intrinsic captured by the official bootstrap. A native port may
  // arrive after author scripts; the receiving window supplies its captured native facade.
  const post = captureMethod(options.port.postMessage, options.port)
  const remove = captureMethod(options.port.removeEventListener, options.port)
  const closePort = captureMethod(options.port.close, options.port)
  const clock = options.clockMs ?? (() => performance.now())
  let previousTime = clock()
  if (!Number.isFinite(previousTime)) {
    closePort()
    throw new BridgeProtocolError()
  }
  const incoming = new Bucket(64, 64, previousTime)
  let inputSequence = 0
  let outputSequence = 0
  let ended = false
  let resolveClosed: (reason: BridgeCloseReason) => void = () => {}
  const closed = new Promise<BridgeCloseReason>((resolve) => {
    resolveClosed = resolve
  })
  function now() {
    const value = clock()
    if (!Number.isFinite(value) || value < previousTime) throw new BridgeProtocolError()
    previousTime = value
    return value
  }
  function fault(code: Fault) {
    // Observability must not revive a revoked capability or leak an exception to the program.
    try {
      options.onFault?.(code)
    } catch (error) {
      console.error('Multiplayer bridge fault reporter failed', error)
    }
  }
  function finish(
    reason: BridgeCloseReason,
    notify: 'closed' | 'release' | null = terminalMessage,
  ) {
    if (ended) return
    ended = true
    options.signal?.removeEventListener('abort', abort)
    remove('message', message)
    remove('messageerror', messageError)
    if (notify && outputSequence < limits.maxUint32) {
      try {
        const releaseReason =
          reason === 'protocol' || reason === 'transport' || reason === 'runtime-budget'
            ? reason
            : 'disposed'
        const payload: BridgePayload =
          notify === 'closed'
            ? { type: 'closed', body: { reason } }
            : { type: 'release', body: { reason: releaseReason } }
        post(codec.encode({ ...payload, sequence: ++outputSequence }))
      } catch {
        fault('port')
      }
    }
    try {
      closePort()
    } catch {
      fault('port')
    }
    terminate(reason)
    resolveClosed(reason)
  }
  function send(payload: BridgePayload): number | null {
    if (ended) return null
    if (outputSequence === limits.maxUint32) {
      finish('protocol')
      return null
    }
    try {
      const sequence = ++outputSequence
      post(codec.encode({ ...payload, sequence }))
      return sequence
    } catch {
      finish('transport')
      return null
    }
  }
  function message(event: { data: unknown }) {
    if (ended) return
    try {
      if (!incoming.take(now())) throw new BridgeProtocolError()
      const packet = codec.decode(event.data)
      if (packet.sequence !== inputSequence + 1) throw new BridgeProtocolError()
      inputSequence = packet.sequence
      receive(packet)
    } catch (error) {
      finish(error instanceof BridgeProtocolError ? 'protocol' : 'transport')
    }
  }
  function messageError() {
    finish('protocol')
  }
  function abort() {
    finish('disposed')
  }
  options.port.addEventListener('message', message)
  options.port.addEventListener('messageerror', messageError)
  options.signal?.addEventListener('abort', abort, { once: true })
  options.port.start()
  // Activation happens after the owner has installed its cleanup closure.
  return {
    send,
    finish,
    fault,
    now,
    closed,
    get ended() {
      return ended
    },
  }
}

export interface BridgeHostSink {
  sendInput(intent: BridgeIntent, signal: AbortSignal): void
  /** A relay may return false for refused forwarding. Void preserves existing direct sinks.
   * This is never an authoritative game outcome acknowledgement. */
  // biome-ignore lint/suspicious/noConfusingVoidType: existing direct sinks return Promise<void>; relay sinks return the downstream boolean.
  sendAction(intent: BridgeIntent, signal: AbortSignal): Promise<void | boolean>
  leave(reason: BridgeCloseReason, signal: AbortSignal): Promise<void>
}
export interface HostBridge {
  pushState(snapshot: unknown): boolean
  close(reason?: BridgeCloseReason): Promise<void>
  readonly closed: Promise<BridgeCloseReason>
}

export async function createHostBridge(
  options: Options & { readonly sink: BridgeHostSink },
): Promise<HostBridge> {
  let codec: BridgeCodec
  let rules: RulesArtifact
  try {
    const checked = validateRules(options.rules)
    if (!checked.ok) throw new BridgeProtocolError()
    rules = checked.value
    codec = await createBridgeCodec(options.context, rules, 'host')
  } catch (error) {
    options.port.close()
    throw error
  }
  const operations = new AbortController()
  let cleanup = Promise.resolve()
  let pending = 0
  let inflight: number | null = null
  let stateDeadline: ReturnType<typeof setTimeout> | undefined
  let latest: ConfirmedSnapshot | undefined
  let highestTick = -1
  let highestRevision = -1
  const initialTime = (options.clockMs ?? (() => performance.now()))()
  const movements = new Bucket(limits.inputsPerPlayerPerSecond, limits.inputBurst, initialTime)
  const actions = new Bucket(limits.controlActionsPerSecond, limits.controlActionBurst, initialTime)
  const link = channel(options, codec, 'closed', receive, (reason) => {
    operations.abort()
    latest = undefined
    if (stateDeadline !== undefined) clearTimeout(stateDeadline)
    inflight = null
    // Cleanup is bounded even if a transport ignores its cancellation signal.
    cleanup = new Promise<void>((resolve) => {
      const cancel = new AbortController()
      const deadline = setTimeout(() => {
        cancel.abort()
        link.fault('cleanup')
        resolve()
      }, BRIDGE_DEADLINE_MS)
      Promise.resolve()
        .then(() => options.sink.leave(reason, cancel.signal))
        .catch(() => link.fault('cleanup'))
        .finally(() => {
          clearTimeout(deadline)
          resolve()
        })
    })
  })
  function publish(snapshot: ConfirmedSnapshot) {
    const sequence = link.send({ type: 'state', body: snapshot })
    if (sequence === null) return
    inflight = sequence
    stateDeadline = setTimeout(() => link.finish('transport', 'closed'), BRIDGE_DEADLINE_MS)
  }
  function receive(packet: BridgePacket) {
    switch (packet.type) {
      case 'leave':
        link.finish('left', 'closed')
        return
      case 'release':
        link.finish(packet.body.reason, 'closed')
        return
      case 'state-ack': {
        if (packet.body.stateSequence !== inflight) throw new BridgeProtocolError()
        if (stateDeadline !== undefined) clearTimeout(stateDeadline)
        stateDeadline = undefined
        inflight = null
        if (latest) {
          const snapshot = latest
          latest = undefined
          publish(snapshot)
        }
        return
      }
      case 'input':
        if (codec.matchesIntent('input', packet.body) && movements.take(link.now()))
          options.sink.sendInput(packet.body, operations.signal)
        return
      case 'action': {
        const sequence = packet.sequence
        if (
          !codec.matchesIntent('action', packet.body) ||
          !actions.take(link.now()) ||
          pending >= limits.maxPendingCommandsPerRoom
        ) {
          link.send({ type: 'ack', body: { requestSequence: sequence, forwarded: false } })
          return
        }
        pending++
        Promise.resolve()
          .then(() => {
            if (operations.signal.aborted) throw new BridgeProtocolError()
            return options.sink.sendAction(packet.body, operations.signal)
          })
          .then(
            (forwarded) => {
              if (link.ended) return
              if (forwarded !== undefined && typeof forwarded !== 'boolean') {
                link.finish('protocol', 'closed')
                return
              }
              link.send({
                type: 'ack',
                body: { requestSequence: sequence, forwarded: forwarded !== false },
              })
            },
            () => {
              if (!link.ended) link.finish('transport', 'closed')
            },
          )
          .finally(() => pending--)
        return
      }
      default:
        throw new BridgeProtocolError()
    }
  }
  if (options.signal?.aborted) link.finish('disposed', 'closed')
  return {
    closed: link.closed,
    async close(reason = 'disposed') {
      link.finish(reason, 'closed')
      await cleanup
    },
    pushState(raw) {
      if (link.ended) return false
      let snapshot: ConfirmedSnapshot
      try {
        snapshot = codec.captureState(raw)
      } catch {
        link.finish('protocol', 'closed')
        return false
      }
      const { tick, revision } = snapshot.publicState
      if (tick < highestTick || revision < highestRevision) return false
      highestTick = tick
      highestRevision = revision
      if (inflight !== null) {
        try {
          latest = latest
            ? codec.captureState(coalesceConfirmedSnapshots(latest, snapshot, rules))
            : snapshot
        } catch {
          // The bounded recipient snapshot cannot hold this backlog. Require resynchronization;
          // silently dropping irreversible outcomes to keep a prettier preview would be wrong.
          link.finish('runtime-budget', 'closed')
          return false
        }
      } else publish(snapshot)
      return !link.ended
    },
  }
}

export interface MultiplayerExecutionBridge {
  sendInput(intent: BridgeIntent): boolean
  sendAction(intent: BridgeIntent): Promise<boolean>
  subscribeState(listener: (snapshot: ConfirmedSnapshot) => void): () => void
  leave(): Promise<void>
}
export interface SandboxBridge {
  readonly bridge: MultiplayerExecutionBridge
  readonly closed: Promise<BridgeCloseReason>
  dispose(): void
}

export async function createSandboxBridge(options: Options): Promise<SandboxBridge> {
  let codec: BridgeCodec
  try {
    codec = await createBridgeCodec(options.context, options.rules, 'sandbox')
  } catch (error) {
    options.port.close()
    throw error
  }
  const listeners = new Map<number, (snapshot: ConfirmedSnapshot) => void>()
  const pending = new Map<
    number,
    {
      resolve: (forwarded: boolean) => void
      reject: (error: Error) => void
      timer: ReturnType<typeof setTimeout>
    }
  >()
  let subscriberId = 0
  let leaving = false
  let leaveDeadline: ReturnType<typeof setTimeout> | undefined
  let highestTick = -1
  let highestRevision = -1
  const link = channel(options, codec, 'release', receive, () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(new BridgeProtocolError())
    }
    pending.clear()
    listeners.clear()
    if (leaveDeadline !== undefined) clearTimeout(leaveDeadline)
  })
  function receive(packet: BridgePacket) {
    switch (packet.type) {
      case 'closed':
        link.finish(packet.body.reason, null)
        return
      case 'ack': {
        const request = pending.get(packet.body.requestSequence)
        if (!request) throw new BridgeProtocolError()
        pending.delete(packet.body.requestSequence)
        clearTimeout(request.timer)
        request.resolve(packet.body.forwarded)
        return
      }
      case 'state': {
        const { tick, revision } = packet.body.publicState
        if (tick >= highestTick && revision >= highestRevision) {
          highestTick = tick
          highestRevision = revision
          for (const [id, listener] of Array.from(listeners)) {
            if (link.ended) break
            if (!listeners.has(id)) continue
            try {
              listener(structuredClone(packet.body))
            } catch {
              link.fault('observer')
            }
          }
        }
        link.send({ type: 'state-ack', body: { stateSequence: packet.sequence } })
        return
      }
      default:
        throw new BridgeProtocolError()
    }
  }
  if (options.signal?.aborted) link.finish('disposed', 'release')
  const initialTime = link.now()
  const movements = new Bucket(limits.inputsPerPlayerPerSecond, limits.inputBurst, initialTime)
  const actions = new Bucket(limits.controlActionsPerSecond, limits.controlActionBurst, initialTime)
  const bridge: MultiplayerExecutionBridge = Object.freeze({
    sendInput(intent: BridgeIntent) {
      if (
        link.ended ||
        leaving ||
        !codec.matchesIntent('input', intent) ||
        !movements.take(link.now())
      )
        return false
      return link.send({ type: 'input', body: intent }) !== null
    },
    sendAction(intent: BridgeIntent) {
      if (link.ended || leaving) return Promise.reject(new BridgeProtocolError())
      if (
        !codec.matchesIntent('action', intent) ||
        !actions.take(link.now()) ||
        pending.size >= limits.maxPendingCommandsPerRoom
      )
        return Promise.resolve(false)
      const sequence = link.send({ type: 'action', body: intent })
      if (sequence === null) return Promise.reject(new BridgeProtocolError())
      return new Promise<boolean>((resolve, reject) => {
        const timer = setTimeout(() => link.finish('transport', 'release'), BRIDGE_DEADLINE_MS)
        pending.set(sequence, { resolve, reject, timer })
      })
    },
    subscribeState(listener: (snapshot: ConfirmedSnapshot) => void) {
      if (
        link.ended ||
        leaving ||
        typeof listener !== 'function' ||
        listeners.size >= BRIDGE_MAX_SUBSCRIBERS
      )
        throw new BridgeProtocolError()
      const id = ++subscriberId
      listeners.set(id, listener)
      return () => {
        listeners.delete(id)
      }
    },
    async leave() {
      if (!link.ended && !leaving) {
        leaving = true
        link.send({ type: 'leave', body: null })
        if (!link.ended)
          leaveDeadline = setTimeout(() => link.finish('left', null), BRIDGE_DEADLINE_MS)
      }
      await link.closed
    },
  })
  return sealBridgeRecord({
    bridge,
    closed: link.closed,
    dispose() {
      link.finish('disposed', 'release')
    },
  })
}
