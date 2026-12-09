import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import {
  canonicalRulesBytes,
  MULTIPLAYER_LIMITS_V1 as limits,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createRoomConfirmations, type RoomConfirmationSubscription } from './roomConfirmations'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_SETUP_DEADLINE_MS,
  ROOM_TRANSPORT_DEADLINE_MS,
  type RoomKernelEvent,
  type RoomWorkerFailure,
} from './roomDeadlines'
import type { RoomRequest, RoomRequestBody, RoomResponse, RoomSnapshot } from './roomProtocol'
import { createSupervisedRoomWorker, ownDirectRoomWorker } from './roomWorkerOwner'
import type { ConfirmationCloseReason } from './types'
import {
  type LocalActionRequest,
  type LocalRoomConfig,
  LocalRoomError,
  type LocalRoomParticipation,
  type NetworkProfile,
} from './types'

/**
 * O lado da página da sala local. A sala roda num Worker (`room.worker.ts`); a página manda
 * pedidos e recebe só as estatísticas e as visões das vagas (`RoomSnapshot`).
 *
 * Um supervisor separado da interface encerra uma chamada travada ao kernel em 100 ms. Pintura e
 * coleta da página não fazem um passo já concluído parecer travado. A parada espera o
 * supervisor confirmar que encerrou seu filho, com as cinco instâncias do kernel.
 */

/** Prazo para abrir e começar: compilar o kernel cinco vezes leva mais que um tick. */
export { ROOM_CONTROL_DEADLINE_MS, ROOM_SETUP_DEADLINE_MS } from './roomDeadlines'

export interface LocalRoomClient {
  readonly snapshot: RoomSnapshot | null
  /** Encerrada por prazo, erro ou `dispose()`. */
  readonly closed: boolean
  subscribe(listener: (snapshot: RoomSnapshot | null) => void): () => void
  /** Complete recipient confirmations for an execution owner; never expose this to author code. */
  subscribeConfirmations(
    slot: number,
    listener: (snapshot: ConfirmedSnapshot) => void,
    onClose: (reason: ConfirmationCloseReason) => void,
    signal?: AbortSignal,
  ): Promise<RoomConfirmationSubscription>
  join(slot: number): Promise<void>
  leave(slot: number, participation?: LocalRoomParticipation): Promise<void>
  start(): Promise<void>
  step(ticks?: number): Promise<void>
  pause(): Promise<void>
  resume(): Promise<void>
  reset(): Promise<void>
  dispose(): Promise<void>
  injectNetwork(profile: NetworkProfile, slot?: number): Promise<void>
  sendInput(
    slot: number,
    input: { action: string; values?: readonly number[] },
    participation?: LocalRoomParticipation,
  ): Promise<void>
  sendAction(
    slot: number,
    request: LocalActionRequest,
    participation?: LocalRoomParticipation,
  ): Promise<string>
}

export type OpenLocalRoomOptions =
  | { createWorker?: undefined; faultInjectionPageDeadlines?: undefined }
  | {
      /** Só para teste: troca o supervisor e o Worker real por outro objeto com a mesma interface. */
      createWorker: () => Worker
      /**
       * Só para os equipamentos de injeção de falhas que provam o prazo da própria página. Com
       * `true`, cada pedido ao Worker direto tem um prazo de PAREDE na página (`kernelDeadlineMs`
       * no passo, o de controle ou o de preparação nos outros) e a sala fecha com
       * `RUNTIME_BUDGET_EXCEEDED` quando ele passa. Esse relógio mede a velocidade da máquina, não
       * o kernel: sem a opção, o Worker direto segue a regra de produção e a parede só pega o
       * transporte perdido (`ROOM_TRANSPORT_DEADLINE_MS`, `SERVICE_UNAVAILABLE`).
       * Ver docs/qa/multiplayer/PRAZO-DO-WORKER-DIRETO-20261208.md.
       */
      faultInjectionPageDeadlines?: boolean
    }

export async function openLocalRoom(
  config: LocalRoomConfig,
  options: OpenLocalRoomOptions = {},
): Promise<LocalRoomClient> {
  // Capture all host inputs before the first await; caller mutations cannot retarget an execution.
  const captured = structuredClone(config)
  captured.simulationId ??= crypto.randomUUID()
  const checked = validateRules(captured.rules)
  if (!checked.ok) throw new LocalRoomError('INVALID_INPUT', 'As regras da sala não conferem.')
  const rulesDigest = crypto.subtle.digest(
    'SHA-256',
    new Uint8Array(canonicalRulesBytes(checked.value)),
  )
  const supervised = options.createWorker === undefined
  const pageDeadlines = !supervised && options.faultInjectionPageDeadlines === true
  const ownedWorker = options.createWorker
    ? ownDirectRoomWorker(options.createWorker())
    : createSupervisedRoomWorker()
  const worker = ownedWorker.worker
  let physicallyStopped: Promise<void> | null = null
  let nextId = 1
  let closed = false
  let resetting = 0
  let disposing = false
  let confirmations: ReturnType<typeof createRoomConfirmations> | null = null
  let snapshot: RoomSnapshot | null = null
  let stepEpoch = Symbol()
  let stepChain: Promise<void> = Promise.resolve()
  const listeners = new Set<(snapshot: RoomSnapshot | null) => void>()
  const waiting = new Map<
    number,
    {
      resolve: (value: string | undefined) => void
      reject: (error: Error) => void
      timer: ReturnType<typeof setTimeout>
    }
  >()

  function publish() {
    for (const listener of [...listeners]) {
      try {
        listener(snapshot)
      } catch (error) {
        console.error('[multiplayer-simulator] uma assinatura da sala parou', error)
      }
    }
  }

  /** Encerra o Worker inteiro: as instâncias do kernel e o que estiver na fila somem juntos. */
  function close(reason: string, failed: boolean) {
    if (closed) return
    closed = true
    confirmations?.closeAll(failed ? 'failed' : 'disposed')
    physicallyStopped = ownedWorker.stop()
    void physicallyStopped.catch((error) => {
      console.error('[multiplayer-simulator] o encerramento físico não foi confirmado', error)
    })
    if (failed && snapshot)
      snapshot = {
        stats: { ...snapshot.stats, status: 'failed', failure: reason, liveKernelInstances: 0 },
        views: snapshot.views,
      }
    for (const [, entry] of waiting) {
      clearTimeout(entry.timer)
      entry.reject(new LocalRoomError(failed ? 'FAILED' : 'DISPOSED', reason))
    }
    waiting.clear()
    publish()
  }

  worker.onmessage = (event: MessageEvent<RoomResponse | RoomWorkerFailure | RoomKernelEvent>) => {
    const response = event.data
    if ('type' in response) {
      if (response.type === 'room-worker-failed') {
        // Diagnóstico do prazo vencido (limite, operação e durações medidas); não muda a decisão.
        if (response.diagnostic)
          console.error(
            '[multiplayer-simulator] prazo da sala local',
            JSON.stringify({ reason: response.reason, ...response.diagnostic }),
          )
        close(response.reason, true)
      }
      return // Direct fault-injection workers also emit private ABI lifecycle events.
    }
    if (!('id' in response)) return
    const entry = waiting.get(response.id)
    if (!entry) return
    waiting.delete(response.id)
    clearTimeout(entry.timer)
    if (
      response.snapshot &&
      (!snapshot || response.snapshot.stats.generation >= snapshot.stats.generation)
    )
      snapshot = response.snapshot
    try {
      confirmations?.accept(response.confirmations)
    } catch (error) {
      entry.reject(error instanceof Error ? error : new Error(String(error)))
      close('A confirmação recebida do Worker não confere.', true)
      return
    }
    publish()
    if (response.ok) entry.resolve(response.value)
    else
      entry.reject(
        new LocalRoomError(response.error.code as LocalRoomError['code'], response.error.message),
      )
  }
  worker.onerror = (event) => {
    event.preventDefault?.()
    close('O Worker da sala de teste parou com um erro.', true)
  }

  function request(body: RoomRequestBody, deadlineMs: number): Promise<string | undefined> {
    if (closed)
      return Promise.reject(new LocalRoomError('DISPOSED', 'A sala de teste foi encerrada.'))
    const id = nextId++
    return new Promise((resolve, reject) => {
      // Execution deadlines live in the supervisor (measured kernel work). This guard only
      // detects a lost transport; it must not measure page rendering or a slow machine as kernel
      // execution. Only a fault-injection rig that asks for it keeps page-owned wall deadlines.
      const timer = setTimeout(
        () => close(pageDeadlines ? 'RUNTIME_BUDGET_EXCEEDED' : 'SERVICE_UNAVAILABLE', true),
        pageDeadlines ? deadlineMs : ROOM_TRANSPORT_DEADLINE_MS,
      )
      waiting.set(id, { resolve, reject, timer })
      worker.postMessage({ ...body, id } satisfies RoomRequest)
    })
  }

  const control = (body: RoomRequestBody) =>
    request(body, ROOM_CONTROL_DEADLINE_MS).then(() => undefined)

  try {
    await request({ method: 'open', config: captured }, ROOM_SETUP_DEADLINE_MS)
    const rulesHash = Array.from(new Uint8Array(await rulesDigest), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    confirmations = createRoomConfirmations({
      rules: checked.value,
      identity: {
        simulationId: captured.simulationId,
        kernelHash: captured.kernel.hash,
        rulesHash,
      },
      generation: () => snapshot?.stats.generation ?? null,
      available: () => !closed && !disposing && resetting === 0,
      request: control,
    })
  } catch (error) {
    // Sala que não abriu não deixa Worker para trás.
    close('A sala de teste não abriu.', false)
    try {
      await physicallyStopped
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        'A sala não abriu e sua limpeza não foi confirmada.',
      )
    }
    throw error
  }

  return {
    get snapshot() {
      return snapshot
    },
    get closed() {
      return closed
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    subscribeConfirmations: (slot, listener, onClose, signal) =>
      confirmations!.subscribe(slot, listener, onClose, signal),
    join: (slot) => control({ method: 'join', slot }),
    leave: (slot, participation) =>
      control({ method: 'leave', slot, ...(participation === undefined ? {} : { participation }) }),
    start: () => request({ method: 'start' }, ROOM_SETUP_DEADLINE_MS).then(() => undefined),
    step(ticks = 1) {
      if (closed)
        return Promise.reject(new LocalRoomError('DISPOSED', 'A sala de teste foi encerrada.'))
      if (!Number.isInteger(ticks) || ticks < 1 || ticks > limits.authoritativeHz)
        return Promise.reject(
          new LocalRoomError('INVALID_INPUT', 'Avance de 1 a 30 ticks por vez.'),
        )
      const epoch = stepEpoch
      const run = stepChain.then(async () => {
        for (let index = 0; index < ticks; index++) {
          if (closed) throw new LocalRoomError('DISPOSED', 'A sala de teste foi encerrada.')
          if (epoch !== stepEpoch) return
          // A batch never enlarges the watchdog: acknowledge one tick before
          // sending the next, with the same absolute per-call budget.
          await request({ method: 'step', ticks: 1 }, limits.kernelDeadlineMs)
        }
      })
      stepChain = run.catch(() => undefined)
      return run
    },
    pause() {
      stepEpoch = Symbol()
      return control({ method: 'pause' })
    },
    resume: () => control({ method: 'resume' }),
    reset() {
      stepEpoch = Symbol()
      resetting++
      confirmations?.closeAll('replaced')
      return request({ method: 'reset' }, ROOM_SETUP_DEADLINE_MS)
        .then(() => undefined)
        .finally(() => {
          resetting--
        })
    },
    async dispose() {
      if (closed) {
        await physicallyStopped
        return
      }
      stepEpoch = Symbol()
      disposing = true
      confirmations?.closeAll('disposed')
      try {
        await control({ method: 'dispose' })
      } catch {
        // Encerrar é o objetivo: o Worker sai de qualquer jeito.
      }
      close('A sala de teste foi encerrada.', false)
      await physicallyStopped
    },
    injectNetwork: (profile, slot) =>
      control(
        slot === undefined ? { method: 'network', profile } : { method: 'network', profile, slot },
      ),
    sendInput: (slot, input, participation) =>
      control({
        method: 'input',
        slot,
        input,
        ...(participation === undefined ? {} : { participation }),
      }),
    sendAction: (slot, actionRequest, participation) =>
      request(
        {
          method: 'action',
          slot,
          request: actionRequest,
          ...(participation === undefined ? {} : { participation }),
        },
        ROOM_CONTROL_DEADLINE_MS,
      ).then((value) => value ?? ''),
  }
}
