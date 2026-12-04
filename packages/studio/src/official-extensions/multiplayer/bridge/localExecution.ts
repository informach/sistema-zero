import {
  type ConfirmedSnapshot,
  type PlayerSlot,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  type BridgeCloseReason,
  type BridgeContext,
  type BridgeHostSink,
  BridgeProtocolError,
  captureBridgeContext,
  coalesceConfirmedSnapshots,
  createBridgeCodec,
  type HostBridge,
} from '@sistemazero/multiplayer-client/bridge'
import type { LocalRoomClient } from '../simulator/roomClient'
import type { RoomConfirmationSubscription } from '../simulator/roomConfirmations'
import {
  type ConfirmationCloseReason,
  LocalRoomError,
  type LocalRoomParticipation,
} from '../simulator/types'

/** Owner only. The sandbox receives rules/context, its own initial recipient and narrow bridge. */
export interface LocalMultiplayerExecution {
  readonly context: BridgeContext
  readonly rules: RulesArtifact
  /** Actual initial confirmation of this participation; a fresh copy, never the room's state. */
  readonly initial: ConfirmedSnapshot
  readonly sink: BridgeHostSink
  readonly signal: AbortSignal
  /** Logical revocation, before asynchronous transport cleanup. */
  readonly closed: Promise<BridgeCloseReason>
  /** One native, validated window/port binding per execution. */
  attach(host: HostBridge): void
  /** Revokes synchronously; the returned promise also waits for cleanup. */
  close(reason?: BridgeCloseReason): Promise<void>
}

const CLOSE_REASON: Readonly<Record<ConfirmationCloseReason, BridgeCloseReason>> = {
  left: 'left',
  replaced: 'replaced',
  disposed: 'disposed',
  failed: 'transport',
  observer: 'protocol',
  'runtime-budget': 'runtime-budget',
}

/** A real local simulation participant, not admission to an online room or an execution licence. */
export async function createLocalMultiplayerExecution(options: {
  readonly room: LocalRoomClient
  readonly slot: PlayerSlot
  readonly rules: unknown
  readonly signal: AbortSignal
  readonly onError?: (error: unknown) => void
}): Promise<LocalMultiplayerExecution> {
  const { room, slot, signal, onError } = options
  const checked = validateRules(options.rules)
  const generation = room.snapshot?.stats.generation
  if (
    !checked.ok ||
    signal.aborted ||
    generation === undefined ||
    room.closed ||
    (slot !== 1 && slot !== 2 && slot !== 3 && slot !== 4)
  )
    throw new BridgeProtocolError()
  const rules = checked.value
  const nonceBytes = crypto.getRandomValues(new Uint8Array(16))
  const nonce = Array.from(nonceBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  const controller = new AbortController()
  let host: HostBridge | null = null
  let attached = false
  let participation: LocalRoomParticipation | null = null
  let ended = false
  let pending: ConfirmedSnapshot | null = null
  let cleanup: Promise<void> | null = null
  let resolveClosed: (reason: BridgeCloseReason) => void = () => {}
  const closed = new Promise<BridgeCloseReason>((resolve) => {
    resolveClosed = resolve
  })
  let settleSubscription: (subscription: RoomConfirmationSubscription | null) => void = () => {}
  const subscriptionReady = new Promise<RoomConfirmationSubscription | null>((resolve) => {
    settleSubscription = resolve
  })

  function report(error: unknown) {
    try {
      if (onError) onError(error)
      else console.error('[multiplayer] falha ao encerrar a execução local', error)
    } catch (observerError) {
      console.error('[multiplayer] observador de falha não respondeu', observerError)
    }
  }
  function current() {
    if (ended || signal.aborted || room.closed || room.snapshot?.stats.generation !== generation)
      throw new BridgeProtocolError()
  }
  function revoke(reason: BridgeCloseReason, leaveParticipation: boolean) {
    if (cleanup) return cleanup
    // Reserve before callbacks: close/abort/stream retirement may reenter this function.
    let finish: () => void = () => {},
      fail: (error: unknown) => void = () => {}
    cleanup = new Promise<void>((resolve, reject) => {
      finish = resolve
      fail = reject
    })
    ended = true
    pending = null
    signal.removeEventListener('abort', abort)
    resolveClosed(reason)
    controller.abort()
    void (async () => {
      const subscription = await subscriptionReady
      const errors: unknown[] = []
      try {
        await subscription?.close()
      } catch (error) {
        errors.push(error)
      }
      // Presentation restart keeps the seat; only an explicit leave removes it. Never let an
      // old execution's cleanup leave a newly reset room or repeat a native participant exit.
      if (leaveParticipation && !room.closed && room.snapshot?.stats.generation === generation) {
        try {
          if (!participation) throw new BridgeProtocolError()
          await room.leave(slot, participation)
        } catch (error) {
          // A fenced rejection proves this old cleanup no longer owns a seat to remove.
          if (
            !(error instanceof LocalRoomError) ||
            !['STALE_VIEW', 'NOT_JOINED', 'DISPOSED'].includes(error.code)
          )
            errors.push(error)
        }
      }
      if (errors.length)
        throw new AggregateError(errors, 'A execução foi revogada, mas sua limpeza falhou.')
    })().then(finish, fail)
    return cleanup
  }
  async function close(
    reason: BridgeCloseReason = 'disposed',
    leaveParticipation = reason === 'left',
  ) {
    const releasing = revoke(reason, leaveParticipation)
    // The sink awaits only revoke(), never this host.close() which itself awaits the sink.
    const results = await Promise.allSettled([releasing, host?.close(reason)])
    const failures = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    )
    if (failures.length)
      throw new AggregateError(
        failures.map((result) => result.reason),
        'Falha ao encerrar a execução local.',
      )
  }
  function abort() {
    void close('disposed').catch(report)
  }
  function receive(snapshot: ConfirmedSnapshot) {
    if (ended) return
    try {
      current()
      if (host) {
        if (!host.pushState(snapshot)) void close('protocol').catch(report)
      } else pending = coalesceConfirmedSnapshots(pending, snapshot, rules)
    } catch (error) {
      report(error)
      void close('runtime-budget').catch(report)
    }
  }
  signal.addEventListener('abort', abort, { once: true })
  try {
    // Keep ownership of setup even on abort: subscriptionReady allows cleanup to wait for its
    // actual handle, instead of abandoning a still-opening physical subscription.
    const subscription = await room.subscribeConfirmations(slot, receive, (reason) => {
      void close(CLOSE_REASON[reason], false).catch(report)
    })
    settleSubscription(subscription)
    current()
    const initial = subscription.initial
    const boundParticipation = Object.freeze({
      generation,
      seatEpoch: initial.privateState.seatEpoch,
    })
    participation = boundParticipation
    const context = captureBridgeContext({
      nonce,
      simulationId: initial.simulationId,
      processGeneration: initial.processGeneration,
      playerSlot: initial.privateState.playerSlot,
      seatEpoch: initial.privateState.seatEpoch,
      rulesHash: initial.rulesHash,
      kernelHash: initial.kernelHash,
    })
    // This also proves the supplied, captured rule artifact has the initial recipient's digest.
    const codec = await createBridgeCodec(context, rules, 'host')
    current()
    const sink = Object.freeze<BridgeHostSink>({
      sendInput(intent, operationSignal) {
        current()
        if (operationSignal.aborted || !codec.matchesIntent('input', intent))
          throw new BridgeProtocolError()
        void room
          .sendInput(
            slot,
            { action: intent.action, values: [...intent.values] },
            boundParticipation,
          )
          .catch((error) => {
            if (ended) return
            report(error)
            void close('transport').catch(report)
          })
      },
      async sendAction(intent, operationSignal) {
        current()
        if (operationSignal.aborted || !codec.matchesIntent('action', intent))
          throw new BridgeProtocolError()
        try {
          await room.sendAction(
            slot,
            { action: intent.action, values: [...intent.values] },
            boundParticipation,
          )
          current()
          if (operationSignal.aborted) throw new BridgeProtocolError()
        } catch (error) {
          if (!ended) {
            report(error)
            void close('transport').catch(report)
          }
          throw error
        }
      },
      leave: (reason) => revoke(reason, reason === 'left'),
    })
    return Object.freeze({
      context,
      get rules() {
        return structuredClone(rules)
      },
      get initial() {
        current()
        return structuredClone(initial)
      },
      sink,
      signal: controller.signal,
      closed,
      attach(bridge: HostBridge) {
        current()
        if (attached) throw new BridgeProtocolError()
        attached = true
        host = bridge
        void bridge.closed.then((reason) => revoke(reason, reason === 'left')).catch(report)
        if (pending) {
          const snapshot = pending
          pending = null
          if (!bridge.pushState(snapshot)) {
            void close('protocol').catch(report)
            throw new BridgeProtocolError()
          }
        }
      },
      close: (reason?: BridgeCloseReason) => close(reason),
    })
  } catch (error) {
    settleSubscription(null)
    try {
      await close('disposed')
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        'Não foi possível preparar e limpar a execução local.',
      )
    }
    throw error
  }
}
