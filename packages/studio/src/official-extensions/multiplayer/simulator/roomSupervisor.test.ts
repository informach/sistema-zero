import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_SETUP_DEADLINE_MS,
  ROOM_STEP_CEILING_MS,
  ROOM_STEP_OVERRUN_LIMIT,
  ROOM_STEP_OVERRUN_WINDOW,
  type RoomBudgetDiagnostic,
  type RoomKernelEvent,
  type RoomWorkerFailure,
} from './roomDeadlines'
import type { RoomRequest, RoomResponse } from './roomProtocol'
import {
  createRoomSupervisor,
  ROOM_SUPERVISOR_QUEUE_LIMIT,
  type RoomKernelWorker,
} from './roomSupervisor'

function rig() {
  const sent: RoomRequest[] = []
  const emitted: (RoomResponse | RoomWorkerFailure)[] = []
  const deadlines = new Map<number, { milliseconds: number; callback(): void }>()
  let token = 0,
    terminations = 0
  const worker: RoomKernelWorker = {
    onmessage: null,
    onerror: null,
    postMessage: (request) => {
      sent.push(request)
    },
    terminate: () => {
      terminations++
    },
  }
  const supervisor = createRoomSupervisor(
    worker,
    (message) => {
      if ('type' in message) expect(terminations).toBe(1)
      emitted.push(message)
    },
    {
      after(milliseconds, callback) {
        const id = ++token
        deadlines.set(id, { milliseconds, callback })
        return () => {
          deadlines.delete(id)
        }
      },
    },
  )
  const emit = (data: RoomResponse | RoomKernelEvent) =>
    worker.onmessage?.(new MessageEvent('message', { data }))
  return {
    supervisor,
    worker,
    sent,
    emitted,
    deadlines,
    begin: (callId: number, operation = 'sz_step') =>
      emit({ type: 'room-kernel-started', callId, operation }),
    end: (callId: number, durationMs = 1) =>
      emit({ type: 'room-kernel-finished', callId, durationMs }),
    complete: (id: number) => emit({ id, ok: true, snapshot: null }),
    expire(milliseconds: number) {
      const timer = [...deadlines.values()].find((timer) => timer.milliseconds === milliseconds)
      if (!timer) throw Error('No deadline')
      timer.callback()
    },
    durations: () =>
      [...deadlines.values()].map((timer) => timer.milliseconds).sort((a, b) => a - b),
    terminations: () => terminations,
  }
}
const budget = MULTIPLAYER_LIMITS_V1.kernelDeadlineMs
/** The failure names the clock, the request, the kernel operation and the measured durations. */
const budgetDiagnostic = (
  clock: RoomBudgetDiagnostic['clock'],
  method: string,
  operation: string,
  callId: number,
  limitMs: number,
  workMs: number | null,
  overruns: number | null = null,
) => ({
  clock,
  method,
  operation,
  callId,
  limitMs,
  workMs,
  wallMs: expect.any(Number),
  requestWallMs: expect.any(Number),
  overruns,
})

test('one bounded room operation can contain several individually supervised kernel calls', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.supervisor.submit({ id: 2, method: 'pause' })
  expect(r.sent.map((r) => r.id)).toEqual([1])
  expect(r.durations()).toEqual([ROOM_CONTROL_DEADLINE_MS])
  for (const callId of [1, 2, 3, 4, 5]) {
    r.begin(callId)
    expect(r.durations()).toEqual([ROOM_CONTROL_DEADLINE_MS, ROOM_CONTROL_DEADLINE_MS])
    r.end(callId, 38)
  }
  expect(r.terminations()).toBe(0)
  r.complete(1)
  expect(r.sent.map((r) => r.id)).toEqual([1, 2])
  r.complete(2)
  expect(r.deadlines.size).toBe(0)
  r.supervisor.dispose()
  r.supervisor.dispose()
  expect(r.terminations()).toBe(1)
})
test('a hung kernel is physically stopped before notifying failure and late results cannot revive it', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.supervisor.submit({ id: 2, method: 'pause' })
  r.begin(1)
  const late = r.worker.onmessage
  r.expire(ROOM_CONTROL_DEADLINE_MS)
  expect(r.emitted).toEqual([
    {
      type: 'room-worker-failed',
      reason: 'RUNTIME_BUDGET_EXCEEDED',
      diagnostic: budgetDiagnostic(
        'request-wall',
        'step',
        'sz_step',
        1,
        ROOM_CONTROL_DEADLINE_MS,
        null,
      ),
    },
  ])
  expect(r.deadlines.size).toBe(0)
  late?.(
    new MessageEvent('message', {
      data: { type: 'room-kernel-finished', callId: 1, durationMs: 1 },
    }),
  )
  r.complete(1)
  expect(r.sent).toHaveLength(1)
  expect(r.emitted).toHaveLength(1)
})
test('a step above the ceiling is rejected at once, even if the external timer has not yet run', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.end(1, ROOM_STEP_CEILING_MS + 1)
  expect(r.emitted).toEqual([
    {
      type: 'room-worker-failed',
      reason: 'RUNTIME_BUDGET_EXCEEDED',
      diagnostic: budgetDiagnostic(
        'kernel-work',
        'step',
        'sz_step',
        1,
        ROOM_STEP_CEILING_MS,
        ROOM_STEP_CEILING_MS + 1,
        0,
      ),
    },
  ])
  expect(r.terminations()).toBe(1)
})
test('one isolated 400 ms pause of the device does not end the room (QA 48363656675)', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.end(1, 30)
  r.begin(2, 'sz_prediction_accept')
  r.end(2, 400)
  r.begin(3, 'sz_prediction_accept')
  r.end(3, 40)
  r.complete(1)
  expect(r.terminations()).toBe(0)
  expect(r.emitted).toEqual([{ id: 1, ok: true, snapshot: null }])
  expect(r.deadlines.size).toBe(0)
})
test('repeated overruns of the step limit end the room, wherever the cheap calls fall', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  let callId = 0
  // Heavy steps interleaved with cheap calls: the count window does not reset on a cheap call.
  for (let overrun = 1; overrun < ROOM_STEP_OVERRUN_LIMIT; overrun++) {
    r.begin(++callId)
    r.end(callId, budget + 1)
    r.begin(++callId, 'sz_prediction_accept')
    r.end(callId, 5)
  }
  expect(r.terminations()).toBe(0)
  r.begin(++callId)
  r.end(callId, budget + 1)
  expect(r.emitted).toEqual([
    {
      type: 'room-worker-failed',
      reason: 'RUNTIME_BUDGET_EXCEEDED',
      diagnostic: budgetDiagnostic(
        'kernel-work',
        'step',
        'sz_step',
        callId,
        budget,
        budget + 1,
        ROOM_STEP_OVERRUN_LIMIT,
      ),
    },
  ])
  expect(r.terminations()).toBe(1)
})
test('overruns spread beyond the count window do not add up', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  let callId = 0
  for (let round = 0; round < 10; round++) {
    r.begin(++callId)
    r.end(callId, 400)
    // One overrun every window: never more than one inside the last measurements.
    for (let quiet = 1; quiet < ROOM_STEP_OVERRUN_WINDOW; quiet++) {
      r.begin(++callId)
      r.end(callId, 20)
    }
  }
  r.complete(1)
  expect(r.terminations()).toBe(0)
})
test('validation and recipient projection do not spend the single-call kernel deadline', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.end(1, 1)
  expect(r.durations()).toEqual([ROOM_CONTROL_DEADLINE_MS])
  r.complete(1)
  expect(r.emitted).toEqual([{ id: 1, ok: true, snapshot: null }])
  expect(r.deadlines.size).toBe(0)
  r.supervisor.dispose()
})
test('a bounded controller operation cannot hang forever outside the kernel', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.expire(ROOM_CONTROL_DEADLINE_MS)
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  expect(r.deadlines.size).toBe(0)
})
test('an old RPC response cannot satisfy a new request', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'pause' })
  r.complete(1)
  r.supervisor.submit({ id: 2, method: 'step', ticks: 1 })
  r.complete(1)
  expect(r.emitted).toEqual([
    { id: 1, ok: true, snapshot: null },
    { type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' },
  ])
  expect(r.terminations()).toBe(1)
})
test('overlapping kernel calls and stale completion receipts fail closed', () => {
  for (const kind of ['overlap', 'stale'] as const) {
    const r = rig()
    r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
    r.begin(1)
    if (kind === 'overlap') r.begin(2)
    else r.end(2)
    expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
    expect(r.deadlines.size).toBe(0)
  }
})
test('an RPC cannot complete while its kernel call is still active', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.complete(1)
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
})
test.each([
  -1,
  Number.NaN,
  Number.POSITIVE_INFINITY,
])('invalid duration %s is never accepted', (duration) => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.end(1, duration)
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
})
test('kernel receipts remain monotonic across successive controller requests', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.end(1, budget)
  r.complete(1)
  expect(r.terminations()).toBe(0)
  r.supervisor.submit({ id: 2, method: 'step', ticks: 1 })
  r.begin(1)
  expect(r.emitted.at(-1)).toEqual({ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' })
})
test('a finite queue cannot grow without bound behind a stalled calculation', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  for (let id = 2; id <= ROOM_SUPERVISOR_QUEUE_LIMIT + 2; id++)
    r.supervisor.submit({ id, method: 'pause' })
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  expect(r.sent).toHaveLength(1)
  expect(r.deadlines.size).toBe(0)
})
test('errors and explicit stop cancel both clocks and terminate the child once', () => {
  for (const error of [true, false]) {
    const r = rig()
    r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
    r.begin(1)
    if (error) r.worker.onerror?.(new ErrorEvent('error', { cancelable: true }))
    else r.supervisor.dispose()
    r.supervisor.dispose()
    expect(r.terminations()).toBe(1)
    expect(r.deadlines.size).toBe(0)
  }
})
test('setup retains its own bound and multi-tick packets cannot enlarge a kernel deadline', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'start' })
  expect(r.durations()).toEqual([ROOM_SETUP_DEADLINE_MS])
  r.complete(1)
  r.supervisor.submit({ id: 2, method: 'step', ticks: 2 })
  expect(r.sent).toHaveLength(1)
  expect(r.emitted.at(-1)).toEqual({ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' })
})

test('a browser pause is not a slow kernel: only the measured work ends a game step', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  // No 100 ms wall timer: the call waits on the control deadline only (a call that never returns).
  expect(r.durations()).not.toContain(budget)
  r.end(1, 2)
  r.complete(1)
  expect(r.emitted).toEqual([{ id: 1, ok: true, snapshot: null }])
  r.supervisor.submit({ id: 2, method: 'step', ticks: 1 })
  r.begin(2)
  r.end(2, ROOM_STEP_CEILING_MS + 1)
  expect(r.emitted.at(-1)).toEqual({
    type: 'room-worker-failed',
    reason: 'RUNTIME_BUDGET_EXCEEDED',
    diagnostic: budgetDiagnostic(
      'kernel-work',
      'step',
      'sz_step',
      2,
      ROOM_STEP_CEILING_MS,
      ROOM_STEP_CEILING_MS + 1,
      0,
    ),
  })
})
test('setup operations of the kernel have the preparation deadline, not the game step limit', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'start' })
  r.begin(1, 'sz_init')
  expect(r.durations()).toEqual([ROOM_SETUP_DEADLINE_MS, ROOM_SETUP_DEADLINE_MS])
  r.end(1, budget + 3)
  r.begin(2, 'sz_prediction_init')
  r.end(2, 55)
  expect(r.terminations()).toBe(0)
  r.begin(3, 'sz_restore')
  r.end(3, ROOM_SETUP_DEADLINE_MS + 1)
  expect(r.emitted).toEqual([
    {
      type: 'room-worker-failed',
      reason: 'RUNTIME_BUDGET_EXCEEDED',
      diagnostic: budgetDiagnostic(
        'kernel-work',
        'start',
        'sz_restore',
        3,
        ROOM_SETUP_DEADLINE_MS,
        ROOM_SETUP_DEADLINE_MS + 1,
      ),
    },
  ])
})
test('an unknown kernel operation is a game step; a malformed name fails closed', () => {
  const unknown = rig()
  unknown.supervisor.submit({ id: 1, method: 'start' })
  unknown.begin(1, 'sz_future_call')
  unknown.end(1, ROOM_STEP_CEILING_MS + 1)
  expect(unknown.emitted).toEqual([
    {
      type: 'room-worker-failed',
      reason: 'RUNTIME_BUDGET_EXCEEDED',
      diagnostic: budgetDiagnostic(
        'kernel-work',
        'start',
        'sz_future_call',
        1,
        ROOM_STEP_CEILING_MS,
        ROOM_STEP_CEILING_MS + 1,
        0,
      ),
    },
  ])
  for (const operation of ['', 'step', 'sz_INIT', `sz_${'a'.repeat(41)}`]) {
    const r = rig()
    r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
    r.begin(1, operation)
    expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  }
})
test('a kernel call that never returns names its own wall clock, not the request', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'start' })
  r.begin(1, 'sz_step')
  r.expire(ROOM_CONTROL_DEADLINE_MS)
  expect(r.emitted).toEqual([
    {
      type: 'room-worker-failed',
      reason: 'RUNTIME_BUDGET_EXCEEDED',
      diagnostic: budgetDiagnostic(
        'kernel-wall',
        'start',
        'sz_step',
        1,
        ROOM_CONTROL_DEADLINE_MS,
        null,
      ),
    },
  ])
})

test('a slow checkpoint is preparation, not a game step: it never counts as an overrun', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'start' })
  // Three checkpoints above the step ceiling: as game steps, the first would end the room at once.
  for (let call = 1; call <= 3; call++) {
    r.begin(call, 'sz_checkpoint')
    expect(r.durations()).toContain(ROOM_SETUP_DEADLINE_MS)
    r.end(call, ROOM_STEP_CEILING_MS + 500)
  }
  expect(r.terminations()).toBe(0)
  expect(r.emitted.some((event) => 'type' in event && event.type === 'room-worker-failed')).toBe(
    false,
  )
})
