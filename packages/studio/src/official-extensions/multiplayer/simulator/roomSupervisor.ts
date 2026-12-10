import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  createRoomStepJudge,
  isRoomKernelOperation,
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_KERNEL_SETUP_OPERATIONS,
  ROOM_SETUP_DEADLINE_MS,
  ROOM_STEP_CEILING_MS,
  type RoomBudgetDiagnostic,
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
  /** Wall clock for the failure diagnostic only; never decides a deadline. */
  now?(): number
}
const clock: RoomSupervisorClock = {
  after(milliseconds, callback) {
    const timer = setTimeout(callback, milliseconds)
    return () => clearTimeout(timer)
  },
  now: () => performance.now(),
}

/**
 * Two clocks per kernel call, independent of room projection, transport and page rendering:
 * - the WORK measured by the calculator around the call (`durationMs`): game steps go to the step
 *   judge (`createRoomStepJudge`: repeated overruns of `kernelDeadlineMs` in a short count window,
 *   or one step above `ROOM_STEP_CEILING_MS`, end the room; decision of 10/12/2026, a single
 *   pause of the device does not); a setup operation has the preparation deadline;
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
  const now = scheduler.now ?? (() => performance.now())
  let active: { request: RoomRequest; startedAt: number; cancel(): void } | null = null
  const steps = createRoomStepJudge()
  let kernel: {
    callId: number
    operation: string
    setup: boolean
    startedAt: number
    cancel(): void
  } | null = null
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
  /** Snapshot of the clocks at the moment a deadline ends the room, before disposal clears them. */
  function budgetDiagnostic(
    clock: RoomBudgetDiagnostic['clock'],
    limitMs: number,
    workMs: number | null = null,
    overruns: number | null = null,
  ): RoomBudgetDiagnostic {
    const at = now()
    return {
      clock,
      method: active?.request.method ?? null,
      operation: kernel?.operation ?? null,
      callId: kernel?.callId ?? null,
      limitMs,
      workMs,
      wallMs: at - (kernel?.startedAt ?? active?.startedAt ?? at),
      requestWallMs: active ? at - active.startedAt : null,
      overruns,
    }
  }
  function fail(reason: RoomWorkerFailure['reason'], diagnostic?: RoomBudgetDiagnostic) {
    if (ended) return
    dispose()
    emit(
      diagnostic
        ? { type: 'room-worker-failed', reason, diagnostic }
        : { type: 'room-worker-failed', reason },
    )
  }
  function dispatch() {
    if (ended || active) return
    const request = pending.shift()
    if (!request) return
    const duration = ['open', 'start', 'reset'].includes(request.method)
      ? ROOM_SETUP_DEADLINE_MS
      : ROOM_CONTROL_DEADLINE_MS
    const entry = { request, startedAt: now(), cancel() {} }
    active = entry
    entry.cancel = scheduler.after(duration, () => {
      if (active !== entry) return
      if (kernel) fail('RUNTIME_BUDGET_EXCEEDED', budgetDiagnostic('request-wall', duration))
      else fail('SERVICE_UNAVAILABLE')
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
        const wallLimitMs = setup ? ROOM_SETUP_DEADLINE_MS : ROOM_CONTROL_DEADLINE_MS
        const entry = {
          callId: message.callId,
          operation: message.operation,
          setup,
          startedAt: now(),
          cancel() {},
        }
        kernel = entry
        entry.cancel = scheduler.after(wallLimitMs, () => {
          if (kernel === entry)
            fail('RUNTIME_BUDGET_EXCEEDED', budgetDiagnostic('kernel-wall', wallLimitMs))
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
        if (kernel.setup) {
          if (message.durationMs > ROOM_SETUP_DEADLINE_MS) {
            fail(
              'RUNTIME_BUDGET_EXCEEDED',
              budgetDiagnostic('kernel-work', ROOM_SETUP_DEADLINE_MS, message.durationMs),
            )
            return
          }
        } else {
          const verdict = steps.judge(message.durationMs)
          if (verdict === 'ceiling' || verdict === 'repeated') {
            fail(
              'RUNTIME_BUDGET_EXCEEDED',
              budgetDiagnostic(
                'kernel-work',
                verdict === 'ceiling'
                  ? ROOM_STEP_CEILING_MS
                  : MULTIPLAYER_LIMITS_V1.kernelDeadlineMs,
                message.durationMs,
                steps.overruns,
              ),
            )
            return
          }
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
