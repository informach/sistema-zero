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
  let kernel: { callId: number; cancel(): void } | null = null
  let ended = false,
    lastId = 0,
    lastKernelId = 0
  // QA: durações dos passos do kernel.
  const diag = { calls: 0, max: 0, maxWall: 0, over25: 0, over50: 0, over100: 0, wallOver100: 0 }
  let kernelStartedAt = 0
  const diagLog = (label: string, extra: Record<string, unknown> = {}) =>
    console.log(`${label} ${JSON.stringify({ ...diag, ...extra })}`)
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
  function fail(reason: RoomWorkerFailure['reason']) {
    if (ended) return
    dispose()
    emit({ type: 'room-worker-failed', reason })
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
      if (active === entry) {
        diagLog('KERNEL_DIAG_CONTROL_DEADLINE', {
          method: request.method,
          kernelRunning: Boolean(kernel),
          sinceKernelStart: kernel ? performance.now() - kernelStartedAt : null,
        })
        fail(kernel ? 'RUNTIME_BUDGET_EXCEEDED' : 'SERVICE_UNAVAILABLE')
      }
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
        const entry = { callId: message.callId, cancel() {} }
        kernel = entry
        kernelStartedAt = performance.now()
        entry.cancel = scheduler.after(MULTIPLAYER_LIMITS_V1.kernelDeadlineMs, () => {
          if (kernel === entry) {
            diagLog('KERNEL_DIAG_WALL_TIMER', { elapsed: performance.now() - kernelStartedAt })
            fail('RUNTIME_BUDGET_EXCEEDED')
          }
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
        const wall = performance.now() - kernelStartedAt
        diag.calls++
        diag.max = Math.max(diag.max, message.durationMs)
        diag.maxWall = Math.max(diag.maxWall, wall)
        if (message.durationMs > 25) diag.over25++
        if (message.durationMs > 50) diag.over50++
        if (message.durationMs > 100) diag.over100++
        if (wall > 100) diag.wallOver100++
        if (message.durationMs > 25 || wall > 50)
          diagLog('KERNEL_DIAG_SLOW', { duration: message.durationMs, wall })
        if (diag.calls % 2000 === 0) diagLog('KERNEL_DIAG_STATS')
        if (message.durationMs > MULTIPLAYER_LIMITS_V1.kernelDeadlineMs) {
          diagLog('KERNEL_DIAG_DURATION_OVER', { duration: message.durationMs, wall })
          fail('RUNTIME_BUDGET_EXCEEDED')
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
