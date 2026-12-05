import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_SETUP_DEADLINE_MS,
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
    postMessage(request) {
      sent.push(request)
    },
    terminate() {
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
  const begun = new Set<number>()
  function begin(id: number) {
    begun.add(id)
    worker.onmessage?.(new MessageEvent('message', { data: { type: 'room-worker-started', id } }))
  }
  function complete(id: number, calculationMs = 1) {
    const step = sent.find((request) => request.id === id)?.method === 'step'
    if (step && !begun.has(id)) begin(id)
    worker.onmessage?.(
      new MessageEvent('message', {
        data: { id, ok: true, snapshot: null, ...(step ? { calculationMs } : {}) },
      }),
    )
  }
  function expire() {
    const next = deadlines.values().next().value
    if (!next) throw new Error('No owned deadline')
    next.callback()
  }
  return {
    supervisor,
    worker,
    sent,
    emitted,
    deadlines,
    complete,
    begin,
    expire,
    terminations: () => terminations,
  }
}

test('supervisor serializes requests and keeps each calculation deadline separate from waiting in the queue', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.supervisor.submit({ id: 2, method: 'pause' })
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    ROOM_CONTROL_DEADLINE_MS,
  ])
  r.begin(1)
  expect(r.sent.map((request) => request.id)).toEqual([1])
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    MULTIPLAYER_LIMITS_V1.kernelDeadlineMs,
  ])
  r.complete(1)
  expect(r.sent.map((request) => request.id)).toEqual([1, 2])
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    ROOM_CONTROL_DEADLINE_MS,
  ])
  r.complete(2)
  expect(r.deadlines.size).toBe(0)
  r.supervisor.dispose()
  r.supervisor.dispose()
  expect(r.terminations()).toBe(1)
})

test('a hung calculation is physically terminated before a fatal notification and cannot replay a late result', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.supervisor.submit({ id: 2, method: 'pause' })
  r.begin(1)
  const late = r.worker.onmessage
  r.expire()
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'RUNTIME_BUDGET_EXCEEDED' }])
  expect(r.deadlines.size).toBe(0)
  late?.(new MessageEvent('message', { data: { id: 1, ok: true, snapshot: null } }))
  r.supervisor.submit({ id: 3, method: 'resume' })
  expect(r.sent).toHaveLength(1)
  expect(r.emitted).toHaveLength(1)
})

test('page delivery may be delayed after the calculation completes without leaving an execution deadline armed', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.complete(1)
  // The outgoing response is still in the page's transport queue. No page acknowledgment
  // is needed to prove that the calculator has already finished within its own deadline.
  expect(r.emitted).toEqual([{ id: 1, ok: true, snapshot: null }])
  expect(r.deadlines.size).toBe(0)
  expect(r.terminations()).toBe(0)
  r.supervisor.submit({ id: 2, method: 'step', ticks: 1 })
  expect(r.sent).toHaveLength(2)
  r.supervisor.dispose()
})

test('an old response cannot satisfy another request', () => {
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

test('a bounded pending queue cannot retain unlimited requests behind a stalled calculator', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  for (let id = 2; id <= ROOM_SUPERVISOR_QUEUE_LIMIT + 2; id++)
    r.supervisor.submit({ id, method: 'pause' })
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  expect(r.sent).toHaveLength(1)
  expect(r.deadlines.size).toBe(0)
})

test('child errors and an explicit stop both release the active deadline and the child once', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.worker.onerror?.(new ErrorEvent('error', { cancelable: true }))
  r.supervisor.dispose()
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  expect(r.deadlines.size).toBe(0)
  expect(r.terminations()).toBe(1)
})

test('stopping during calculation discards the queue and never presents a late response', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.supervisor.submit({ id: 2, method: 'pause' })
  const late = r.worker.onmessage
  r.supervisor.dispose()
  late?.(new MessageEvent('message', { data: { id: 1, ok: true, snapshot: null } }))
  expect(r.terminations()).toBe(1)
  expect(r.emitted).toEqual([])
  expect(r.deadlines.size).toBe(0)
  expect(r.sent).toHaveLength(1)
})

test('preparation has its own deadline, and a multi-tick packet cannot enlarge a running tick deadline', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'start' })
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    ROOM_SETUP_DEADLINE_MS,
  ])
  r.complete(1)
  r.supervisor.submit({ id: 2, method: 'step', ticks: 2 })
  expect(r.sent).toHaveLength(1)
  expect(r.emitted).toEqual([
    { id: 1, ok: true, snapshot: null },
    { type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' },
  ])
})

test('a dispatched tick has a bounded delivery phase before its actual 100 ms calculation deadline', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    ROOM_CONTROL_DEADLINE_MS,
  ])
  r.begin(1)
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    MULTIPLAYER_LIMITS_V1.kernelDeadlineMs,
  ])
  r.complete(1, 38)
  expect(r.terminations()).toBe(0)
  expect(r.emitted).toEqual([{ id: 1, ok: true, snapshot: null }])
  r.supervisor.dispose()
})

test('a result exceeding the calculation budget is rejected even before the external timer fires', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.complete(1, 116)
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'RUNTIME_BUDGET_EXCEEDED' }])
  expect(r.terminations()).toBe(1)
})

test('a calculator that never starts is terminated at the separate bounded delivery deadline', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  expect([...r.deadlines.values()].map((timer) => timer.milliseconds)).toEqual([
    ROOM_CONTROL_DEADLINE_MS,
  ])
  r.expire()
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  expect(r.terminations()).toBe(1)
})

test('a second start acknowledgment cannot extend an active calculation deadline', () => {
  const r = rig()
  r.supervisor.submit({ id: 1, method: 'step', ticks: 1 })
  r.begin(1)
  r.begin(1)
  expect(r.emitted).toEqual([{ type: 'room-worker-failed', reason: 'SERVICE_UNAVAILABLE' }])
  expect(r.terminations()).toBe(1)
})
