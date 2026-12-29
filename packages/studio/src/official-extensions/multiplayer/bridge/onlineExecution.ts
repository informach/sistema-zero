import { type ConfirmedSnapshot, validateRules } from '@sistemazero/core/multiplayer'
import {
  type BridgeCloseReason,
  type BridgeHostSink,
  BridgeProtocolError,
  captureBridgeContext,
  coalesceConfirmedSnapshots,
  createBridgeCodec,
  type HostBridge,
} from '@sistemazero/multiplayer-client/bridge'
import type { HostCloseReason, HostSession } from '@sistemazero/multiplayer-client/host'
import type { LocalMultiplayerExecution } from './localExecution'

/** O fim da sessão online no motivo que a ponte entende. */
const CLOSE_REASON: Readonly<Record<HostCloseReason, BridgeCloseReason>> = {
  left: 'left',
  ended: 'disposed',
  replaced: 'replaced',
  'access-ended': 'access-ended',
  protocol: 'protocol',
  transport: 'transport',
  failed: 'runtime-budget',
}

/**
 * A participação numa sala ONLINE com a mesma interface da sala local
 * (`createLocalMultiplayerExecution`): a prévia, a ponte e o motor não sabem de onde vem o estado.
 * O contexto (vaga, época, rodada, regras e kernel) vem do estado confirmado que a sala mandou; as
 * regras são as que o servidor compilou, conferidas pelo hash no codec antes de qualquer envio.
 *
 * - Um estado de outra rodada ou de outra ocupação revoga a execução sem sair da sala (a
 *   apresentação é remontada com a execução nova).
 * - Só a saída da partida (`left`) sai da sala; o fim da sessão revoga com o motivo dela.
 * - Nenhum bilhete, endereço ou conta passa por aqui: a sessão guarda a capacidade.
 */
export async function createOnlineMultiplayerExecution(options: {
  readonly session: HostSession
  readonly rules: unknown
  readonly signal: AbortSignal
  readonly onError?: (error: unknown) => void
}): Promise<LocalMultiplayerExecution> {
  const { session, signal, onError } = options
  const checked = validateRules(options.rules)
  const initial = session.latest
  if (!checked.ok || !initial || signal.aborted || session.status === 'closed')
    throw new BridgeProtocolError()
  const rules = checked.value
  const nonceBytes = crypto.getRandomValues(new Uint8Array(16))
  const nonce = Array.from(nonceBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  const context = captureBridgeContext({
    nonce,
    simulationId: initial.simulationId,
    processGeneration: initial.processGeneration,
    playerSlot: initial.privateState.playerSlot,
    seatEpoch: initial.privateState.seatEpoch,
    rulesHash: initial.rulesHash,
    kernelHash: initial.kernelHash,
  })
  // Prova que as regras recebidas são as da sala (o hash do estado) antes de abrir a capacidade.
  const codec = await createBridgeCodec(context, rules, 'host')
  if (signal.aborted) throw new BridgeProtocolError()
  const controller = new AbortController()
  let host: HostBridge | null = null
  let ended = false
  let pending: ConfirmedSnapshot | null = null
  let cleanup: Promise<void> | null = null
  let resolveClosed: (reason: BridgeCloseReason) => void = () => {}
  const closed = new Promise<BridgeCloseReason>((resolve) => {
    resolveClosed = resolve
  })

  function report(error: unknown) {
    try {
      if (onError) onError(error)
      else console.error('[multiplayer] falha na execução online', error)
    } catch (observerError) {
      console.error('[multiplayer] observador de falha não respondeu', observerError)
    }
  }
  const sameParticipation = (snapshot: ConfirmedSnapshot) =>
    snapshot.simulationId === context.simulationId &&
    snapshot.processGeneration === context.processGeneration &&
    snapshot.privateState.playerSlot === context.playerSlot &&
    snapshot.privateState.seatEpoch === context.seatEpoch &&
    snapshot.rulesHash === context.rulesHash &&
    snapshot.kernelHash === context.kernelHash
  function current() {
    if (ended || signal.aborted || session.status === 'closed') throw new BridgeProtocolError()
  }

  function revoke(reason: BridgeCloseReason, leaveRoom: boolean): Promise<void> {
    if (cleanup) return cleanup
    ended = true
    pending = null
    stopState()
    signal.removeEventListener('abort', abort)
    resolveClosed(reason)
    controller.abort()
    cleanup = leaveRoom ? session.bridge.leave() : Promise.resolve()
    return cleanup
  }
  async function close(reason: BridgeCloseReason = 'disposed') {
    const releasing = revoke(reason, reason === 'left')
    const results = await Promise.allSettled([releasing, host?.close(reason)])
    const failures = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    )
    if (failures.length)
      throw new AggregateError(
        failures.map((result) => result.reason),
        'Falha ao encerrar a execução online.',
      )
  }
  function abort() {
    void close('disposed').catch(report)
  }
  function receive(snapshot: ConfirmedSnapshot) {
    if (ended) return
    if (!sameParticipation(snapshot)) {
      void close('replaced').catch(report)
      return
    }
    try {
      if (host) {
        if (!host.pushState(snapshot)) void close('protocol').catch(report)
      } else pending = coalesceConfirmedSnapshots(pending, snapshot, rules)
    } catch (error) {
      report(error)
      void close('runtime-budget').catch(report)
    }
  }

  const stopState = session.bridge.subscribeState(receive)
  signal.addEventListener('abort', abort, { once: true })
  void session.closed.then((reason) => {
    void close(CLOSE_REASON[reason]).catch(report)
  })

  const sink = Object.freeze<BridgeHostSink>({
    sendInput(intent, operationSignal) {
      current()
      if (operationSignal.aborted || !codec.matchesIntent('input', intent))
        throw new BridgeProtocolError()
      // Movimento é "o último vale": um pedido que não saiu (sala voltando) não é erro.
      session.bridge.sendInput(intent)
    },
    async sendAction(intent, operationSignal) {
      current()
      if (operationSignal.aborted || !codec.matchesIntent('action', intent))
        throw new BridgeProtocolError()
      return session.bridge.sendAction(intent)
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
      if (host) throw new BridgeProtocolError()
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
}
