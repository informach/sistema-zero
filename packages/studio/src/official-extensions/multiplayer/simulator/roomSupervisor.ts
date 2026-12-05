import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_SETUP_DEADLINE_MS,
  type RoomWorkerFailure,
} from './roomDeadlines'
import type { RoomRequest, RoomResponse } from './roomProtocol'

export const ROOM_SUPERVISOR_QUEUE_LIMIT = 256

/** Trusted calculation worker, not a port supplied by authored code. */
export interface RoomKernelWorker {
  onmessage: ((event: MessageEvent<RoomResponse>) => void) | null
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
  let active: { request: RoomRequest; cancel(): void } | null = null
  let diagnosticTimeout=false
  const diagnosticHistory: unknown[]=[]
  let diagnosticCurrent: unknown=null
  let ended = false
  let lastId = 0

  function dispose() {
    if (ended) return
    ended = true
    active?.cancel()
    active = null
    pending.length = 0
    if(!diagnosticTimeout) worker.onmessage = null
    worker.onerror = null
    if(diagnosticTimeout)setTimeout(()=>{worker.onmessage=null;worker.terminate()},500);else worker.terminate()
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
    const duration =
      request.method === 'step'
        ? MULTIPLAYER_LIMITS_V1.kernelDeadlineMs
        : ['open', 'start', 'reset'].includes(request.method)
          ? ROOM_SETUP_DEADLINE_MS
          : ROOM_CONTROL_DEADLINE_MS
    const entry = { request, sentWall:Date.now(), cancel() {} }
    diagnosticCurrent={id:request.id,method:request.method,sentWall:entry.sentWall}
    active = entry
    entry.cancel = scheduler.after(duration, () => {
      if (active === entry) {diagnosticTimeout=true;console.error('[room-supervised-timeout]',JSON.stringify({request:diagnosticCurrent,timeoutWall:Date.now(),history:diagnosticHistory}));fail('RUNTIME_BUDGET_EXCEEDED')}
    })
    try {
      worker.postMessage(request)
    } catch {
      fail('SERVICE_UNAVAILABLE')
    }
  }
  worker.onmessage = (event) => {
    const timing=Reflect.get(event.data,'__qaTiming');
    if(ended){console.error('[room-supervised-late]',JSON.stringify({request:diagnosticCurrent,timing,receivedWall:Date.now()}));return}
    diagnosticHistory.push({request:diagnosticCurrent,timing,receivedWall:Date.now()});if(diagnosticHistory.length>32)diagnosticHistory.shift()
    const current = active
    if (!current || event.data.id !== current.request.id) {
      fail('SERVICE_UNAVAILABLE')
      return
    }
    current.cancel()
    active = null
    try {
      emit(event.data)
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
