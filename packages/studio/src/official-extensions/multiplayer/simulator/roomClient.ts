import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import {
  canonicalRulesBytes,
  MULTIPLAYER_LIMITS_V1 as limits,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createRoomConfirmations, type RoomConfirmationSubscription } from './roomConfirmations'
import type { RoomRequest, RoomRequestBody, RoomResponse, RoomSnapshot } from './roomProtocol'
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
 * Supervisão (contrato: `kernelDeadlineMs`): cada tick tem prazo externo de 100 ms. Passou do
 * prazo, o Worker é encerrado inteiro (com as cinco instâncias do kernel) e a sala fica em
 * `failed`, em vez de travar a página. `dispose()` também encerra o Worker.
 */

/** Prazo para abrir e começar: compilar o kernel cinco vezes leva mais que um tick. */
export const ROOM_SETUP_DEADLINE_MS = 20_000
/** Prazo das operações sem kernel (entrar, pausar, mandar controle). */
export const ROOM_CONTROL_DEADLINE_MS = 2_000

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

export interface OpenLocalRoomOptions {
  /** Só para teste: troca o Worker real por outro objeto com a mesma interface. */
  createWorker?: () => Worker
}

function defaultWorker(): Worker {
  return new Worker(new URL('./room.worker.ts', import.meta.url), { type: 'module' })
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
  const worker = (options.createWorker ?? defaultWorker)()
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
    if(reason==='RUNTIME_BUDGET_EXCEEDED')setTimeout(()=>worker.terminate(),500);else worker.terminate()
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

  worker.onmessage = (event: MessageEvent<RoomResponse>) => {
    const response = event.data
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
      const sentAt = performance.now(), sentWall=Date.now()
      const timer = setTimeout(() => {console.error('[room-deadline]', JSON.stringify({id, method:body.method, sentWall, timeoutWall:Date.now(), elapsed:performance.now()-sentAt, deadline:deadlineMs}));worker.postMessage({id:-1,method:'diagnostic-elapsed'});close('RUNTIME_BUDGET_EXCEEDED', true)}, deadlineMs)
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
      if (closed) return
      stepEpoch = Symbol()
      disposing = true
      confirmations?.closeAll('disposed')
      try {
        await control({ method: 'dispose' })
      } catch {
        // Encerrar é o objetivo: o Worker sai de qualquer jeito.
      }
      close('A sala de teste foi encerrada.', false)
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
