import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_SETUP_DEADLINE_MS,
  type RoomKernelEvent,
  type RoomWorkerFailure,
} from './roomDeadlines'
import type { RoomRequest, RoomResponse } from './roomProtocol'

export const ROOM_SUPERVISOR_QUEUE_LIMIT = 256
/** Trusted calculator owned by this supervisor, never supplied by authored code. */
export interface RoomKernelWorker {
  onmessage: ((event: MessageEvent<RoomResponse | RoomKernelEvent>) => void) | null
  onerror: ((event: ErrorEvent) => void) | null
  postMessage(request: RoomRequest): void
  terminate(): void
}
export interface RoomSupervisorClock {
  after(milliseconds: number, callback: () => void): () => void
}
const clock: RoomSupervisorClock = {
  after(milliseconds, callback) {
    const timer = setTimeout(callback, milliseconds)
    return () => clearTimeout(timer)
  },
}

/** The kernel's 100 ms clock is independent of room projection, transport and page rendering. */
export function createRoomSupervisor(
  worker: RoomKernelWorker,
  emit: (message: RoomResponse | RoomWorkerFailure) => void,
  scheduler: RoomSupervisorClock = clock,
) {
  const pending: RoomRequest[] = []
  let active: { request: RoomRequest; cancel(): void } | null = null
  let kernel: {
    callId: number
    receivedAt: number
    operation: string | null
    cancel(): void
  } | null = null
  let lastDuration: number | null = null
  let ended = false,
    lastId = 0,
    lastKernelId = 0
  function dispose() {
    if (ended) return
    ended = true
    active?.cancel()
    active = null
    kernel?.cancel()
    kernel = null
    pending.length = 0
    worker.onmessage = null
    worker.onerror = null
    worker.terminate()
  }
  function fail(reason: RoomWorkerFailure['reason'], trigger = 'protocol') {
    if (ended) return
    const diagnostics = {
      trigger,
      method: active?.request.method ?? null,
      callId: kernel?.callId ?? null,
      operation: kernel?.operation ?? null,
      waitingMs: kernel ? performance.now() - kernel.receivedAt : null,
      durationMs: lastDuration,
      queued: pending.length,
    }
    dispose()
    emit({ type: 'room-worker-failed', reason, diagnostics })
  }
  function dispatch() {
    if (ended || active) return
    const request = pending.shift()
    if (!request) return
    const duration = ['open', 'start', 'reset'].includes(request.method)
      ? ROOM_SETUP_DEADLINE_MS
      : ROOM_CONTROL_DEADLINE_MS
    const entry = { request, cancel() {} }
    active = entry
    entry.cancel = scheduler.after(duration, () => {
      if (active === entry)
        fail(kernel ? 'RUNTIME_BUDGET_EXCEEDED' : 'SERVICE_UNAVAILABLE', 'request-deadline')
    })
    try {
      worker.postMessage(request)
    } catch {
      fail('SERVICE_UNAVAILABLE')
    }
  }
  worker.onmessage = (event) => {
    if (ended) return
    const message = event.data
    if ('type' in message) {
      if (message.type === 'room-kernel-started') {
        if (
          kernel ||
          !Number.isSafeInteger(message.callId) ||
          message.callId !== lastKernelId + 1
        ) {
          fail('SERVICE_UNAVAILABLE')
          return
        }
        lastKernelId = message.callId
        const entry = {
          callId: message.callId,
          receivedAt: performance.now(),
          operation: message.operation ?? null,
          cancel() {},
        }
        lastDuration = null
        kernel = entry
        entry.cancel = scheduler.after(MULTIPLAYER_LIMITS_V1.kernelDeadlineMs, () => {
          if (kernel === entry) fail('RUNTIME_BUDGET_EXCEEDED', 'abi-watchdog')
        })
      } else if (message.type === 'room-kernel-finished') {
        if (
          !kernel ||
          message.callId !== kernel.callId ||
          !Number.isFinite(message.durationMs) ||
          message.durationMs < 0
        ) {
          fail('SERVICE_UNAVAILABLE')
          return
        }
        lastDuration = message.durationMs
        if (message.durationMs > MULTIPLAYER_LIMITS_V1.kernelDeadlineMs) {
          fail('RUNTIME_BUDGET_EXCEEDED', 'abi-duration')
          return
        }
        kernel.cancel()
        kernel = null
      } else fail('SERVICE_UNAVAILABLE')
      return
    }
    const current = active
    if (!current || message.id !== current.request.id || kernel) {
      fail('SERVICE_UNAVAILABLE')
      return
    }
    current.cancel()
    active = null
    try {
      emit(message)
      dispatch()
    } catch {
      fail('SERVICE_UNAVAILABLE')
    }
  }
  worker.onerror = (event) => {
    event.preventDefault()
    fail('SERVICE_UNAVAILABLE')
  }
  return {
    submit(request: RoomRequest) {
      if (ended) return
      if (
        !Number.isSafeInteger(request.id) ||
        request.id <= lastId ||
        pending.length >= ROOM_SUPERVISOR_QUEUE_LIMIT ||
        (request.method === 'step' && request.ticks !== 1)
      ) {
        fail('SERVICE_UNAVAILABLE')
        return
      }
      lastId = request.id
      pending.push(request)
      dispatch()
    },
    fail: () => fail('SERVICE_UNAVAILABLE'),
    dispose,
  }
}
