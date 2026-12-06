import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  isRoomKernelOperation,
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_KERNEL_SETUP_OPERATIONS,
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

/**
 * Two clocks per kernel call, independent of room projection, transport and page rendering:
 * - the WORK measured by the calculator around the call (`durationMs`): a game step above
 *   `kernelDeadlineMs` ends the room; a setup operation has the preparation deadline;
 * - a wall-clock timer that only catches a call that never returns (the control deadline, or the
 *   preparation deadline for setup). A browser that pauses the thread is not a slow kernel: on
 *   06/12/2026 a 2 ms step took 1 234 ms of wall time in WebKit and the old 100 ms timer ended
 *   correct rooms. The deterministic per-tick operation budget inside the kernel is unchanged.
 */
export function createRoomSupervisor(
  worker: RoomKernelWorker,
  emit: (message: RoomResponse | RoomWorkerFailure) => void,
  scheduler: RoomSupervisorClock = clock,
) {
  const pending: RoomRequest[] = []
  let active: { request: RoomRequest; cancel(): void } | null = null
  let kernel: { callId: number; limitMs: number; cancel(): void } | null = null
  const diag = { calls: 0, maxStep: 0, maxSetup: 0, maxWall: 0, wallOver100: 0 }
  let kernelStartedAt = 0
  let kernelOperation = ''
  const diagLog = (label: string, extra: Record<string, unknown> = {}) =>
    console.log(`${label} ${JSON.stringify({ ...diag, ...extra })}`)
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
      if (active === entry) fail(kernel ? 'RUNTIME_BUDGET_EXCEEDED' : 'SERVICE_UNAVAILABLE')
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
          message.callId !== lastKernelId + 1 ||
          !isRoomKernelOperation(message.operation)
        ) {
          fail('SERVICE_UNAVAILABLE')
          return
        }
        lastKernelId = message.callId
        const setup = ROOM_KERNEL_SETUP_OPERATIONS.has(message.operation)
        kernelStartedAt = performance.now()
        kernelOperation = message.operation
        const entry = {
          callId: message.callId,
          limitMs: setup ? ROOM_SETUP_DEADLINE_MS : MULTIPLAYER_LIMITS_V1.kernelDeadlineMs,
          cancel() {},
        }
        kernel = entry
        entry.cancel = scheduler.after(
          setup ? ROOM_SETUP_DEADLINE_MS : ROOM_CONTROL_DEADLINE_MS,
          () => {
            if (kernel === entry) fail('RUNTIME_BUDGET_EXCEEDED')
          },
        )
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
        const isSetup = ROOM_KERNEL_SETUP_OPERATIONS.has(kernelOperation)
        diag.calls++
        if (isSetup) diag.maxSetup = Math.max(diag.maxSetup, message.durationMs)
        else diag.maxStep = Math.max(diag.maxStep, message.durationMs)
        diag.maxWall = Math.max(diag.maxWall, wall)
        if (wall > 100) diag.wallOver100++
        if (message.durationMs > 25 || wall > 50)
          diagLog('KERNEL_DIAG_SLOW', { operation: kernelOperation, duration: message.durationMs, wall })
        if (diag.calls % 4000 === 0) diagLog('KERNEL_DIAG_STATS')
        if (message.durationMs > kernel.limitMs)
          diagLog('KERNEL_DIAG_OVER', { operation: kernelOperation, duration: message.durationMs })
        if (message.durationMs > kernel.limitMs) {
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
