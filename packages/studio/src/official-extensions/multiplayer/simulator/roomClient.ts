import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import type { RoomRequest, RoomRequestBody, RoomResponse, RoomSnapshot } from './roomProtocol'
import {
  type LocalActionRequest,
  type LocalRoomConfig,
  LocalRoomError,
  type NetworkProfile,
} from './types'

/**
 * O lado da página da sala local. A sala roda num Worker (`room.worker.ts`); a página manda
 * pedidos e recebe só as estatísticas e as visões das vagas (`RoomSnapshot`).
 *
 * Supervisão (contrato: `kernelDeadlineMs`): cada passo tem prazo de 100 ms por tick. Passou do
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
  join(slot: number): Promise<void>
  leave(slot: number): Promise<void>
  start(): Promise<void>
  step(ticks?: number): Promise<void>
  pause(): Promise<void>
  resume(): Promise<void>
  reset(): Promise<void>
  dispose(): Promise<void>
  injectNetwork(profile: NetworkProfile, slot?: number): Promise<void>
  sendInput(slot: number, input: { action: string; values?: readonly number[] }): Promise<void>
  sendAction(slot: number, request: LocalActionRequest): Promise<string>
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
  const worker = (options.createWorker ?? defaultWorker)()
  let nextId = 1
  let closed = false
  let snapshot: RoomSnapshot | null = null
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
    for (const listener of [...listeners]) listener(snapshot)
  }

  /** Encerra o Worker inteiro: as instâncias do kernel e o que estiver na fila somem juntos. */
  function close(reason: string, failed: boolean) {
    if (closed) return
    closed = true
    worker.terminate()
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
    if (response.snapshot) snapshot = response.snapshot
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
      const timer = setTimeout(() => close('RUNTIME_BUDGET_EXCEEDED', true), deadlineMs)
      waiting.set(id, { resolve, reject, timer })
      worker.postMessage({ ...body, id } satisfies RoomRequest)
    })
  }

  const control = (body: RoomRequestBody) =>
    request(body, ROOM_CONTROL_DEADLINE_MS).then(() => undefined)

  try {
    await request({ method: 'open', config }, ROOM_SETUP_DEADLINE_MS)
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
    join: (slot) => control({ method: 'join', slot }),
    leave: (slot) => control({ method: 'leave', slot }),
    start: () => request({ method: 'start' }, ROOM_SETUP_DEADLINE_MS).then(() => undefined),
    step: (ticks = 1) =>
      request(
        { method: 'step', ticks },
        // Prazo do contrato por tick do kernel; a mensagem e a cópia das visões cabem na folga.
        ticks * limits.kernelDeadlineMs + limits.kernelDeadlineMs,
      ).then(() => undefined),
    pause: () => control({ method: 'pause' }),
    resume: () => control({ method: 'resume' }),
    reset: () => request({ method: 'reset' }, ROOM_SETUP_DEADLINE_MS).then(() => undefined),
    async dispose() {
      if (closed) return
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
    sendInput: (slot, input) => control({ method: 'input', slot, input }),
    sendAction: (slot, actionRequest) =>
      request({ method: 'action', slot, request: actionRequest }, ROOM_CONTROL_DEADLINE_MS).then(
        (value) => value ?? '',
      ),
  }
}
