import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_SETUP_DEADLINE_MS,
  type RoomWorkerFailure,
  type RoomWorkerStarted,
} from './roomDeadlines'
import type { RoomRequest, RoomResponse } from './roomProtocol'

export const ROOM_SUPERVISOR_QUEUE_LIMIT = 256

/** Trusted calculation worker, not a port supplied by authored code. */
export interface RoomKernelWorker {
  onmessage: ((event: MessageEvent<RoomResponse | RoomWorkerStarted>) => void) | null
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

/** Lives in a separate Worker: neither calculation nor page rendering can block this clock. */
export function createRoomSupervisor(
  worker: RoomKernelWorker,
  emit: (message: RoomResponse | RoomWorkerFailure) => void,
  scheduler: RoomSupervisorClock = clock,
) {
  const pending: RoomRequest[] = []
  type Active = {
    request: RoomRequest
    phase: 'delivery' | 'calculation' | 'operation'
    cancel(): void
  }
  let active: Active | null = null
  let ended = false
  let lastId = 0

  function dispose() {
    if (ended) return
    ended = true
    active?.cancel()
    active = null
    pending.length = 0
    worker.onmessage = null
    worker.onerror = null
    worker.terminate()
  }
  function fail(reason: RoomWorkerFailure['reason']) {
    if (ended) return
    dispose() // Physical termination precedes notification to a possibly busy page.
    emit({ type: 'room-worker-failed', reason })
  }
  function dispatch() {
    if (ended || active) return
    const request = pending.shift()
    if (!request) return
    const duration = ['open', 'start', 'reset'].includes(request.method)
      ? ROOM_SETUP_DEADLINE_MS
      : ROOM_CONTROL_DEADLINE_MS
    const entry: Active = {
      request,
      phase: request.method === 'step' ? 'delivery' : 'operation',
      cancel() {},
    }
    active = entry
    entry.cancel = scheduler.after(duration, () => {
      if (active === entry)
        fail(entry.phase === 'delivery' ? 'SERVICE_UNAVAILABLE' : 'RUNTIME_BUDGET_EXCEEDED')
    })
    try {
      worker.postMessage(request)
    } catch {
      fail('SERVICE_UNAVAILABLE')
    }
  }
  worker.onmessage = (event) => {
    if (ended) return
    const current = active
    if (!current || event.data.id !== current.request.id) {
      fail('SERVICE_UNAVAILABLE')
      return
    }
    if ('type' in event.data) {
      if (event.data.type !== 'room-worker-started' || current.phase !== 'delivery') {
        fail('SERVICE_UNAVAILABLE')
        return
      }
      current.cancel()
      current.phase = 'calculation'
      current.cancel = scheduler.after(MULTIPLAYER_LIMITS_V1.kernelDeadlineMs, () => {
        if (active === current) fail('RUNTIME_BUDGET_EXCEEDED')
      })
      return
    }
    const { calculationMs, ...response } = event.data
    if (current.request.method === 'step') {
      if (
        current.phase !== 'calculation' ||
        typeof calculationMs !== 'number' ||
        !Number.isFinite(calculationMs) ||
        calculationMs < 0
      ) {
        fail('SERVICE_UNAVAILABLE')
        return
      }
      // Receipt latency cannot turn a slow calculation into an accepted result.
      if (calculationMs > MULTIPLAYER_LIMITS_V1.kernelDeadlineMs) {
        fail('RUNTIME_BUDGET_EXCEEDED')
        return
      }
    }
    current.cancel()
    active = null
    try {
      emit(response)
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
