import { expect, test } from 'bun:test'
import type { PythonEvaluationResult } from '../interpreter'
import { createPythonMultiplayerIdleDispatcher } from './idleDispatcher'

const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
const ok = { ok: true, text: '' } as const
function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

test('an active program retains one wakeup and is never reentered; an idle program runs on a later task', async () => {
  let active = true,
    calls = 0
  const errors: unknown[] = []
  const owner = createPythonMultiplayerIdleDispatcher({
    canRun: () => !active,
    async flush() {
      calls++
      return ok
    },
    onFailure: (error) => errors.push(error),
  })
  try {
    owner.notify()
    owner.notify()
    owner.wake()
    await nextTask()
    expect(calls).toBe(0)
    active = false
    owner.wake()
    owner.wake()
    expect(calls).toBe(0)
    await nextTask()
    expect(calls).toBe(1)
    owner.wake()
    await nextTask()
    expect(calls).toBe(1)
    expect(errors).toEqual([])
  } finally {
    owner.dispose()
  }
})

test('notifications during a suspended callback become one later flush, with concurrency at most one', async () => {
  const gate = deferred<PythonEvaluationResult>()
  let calls = 0,
    live = 0,
    peak = 0
  const owner = createPythonMultiplayerIdleDispatcher({
    canRun: () => true,
    async flush() {
      calls++
      live++
      peak = Math.max(peak, live)
      try {
        return calls === 1 ? await gate.promise : ok
      } finally {
        live--
      }
    },
    onFailure() {
      throw new Error('Unexpected failure')
    },
  })
  try {
    owner.notify()
    await nextTask()
    expect(calls).toBe(1)
    owner.notify()
    owner.notify()
    owner.wake()
    await nextTask()
    expect(calls).toBe(1)
    gate.resolve(ok)
    await nextTask()
    await nextTask()
    expect(calls).toBe(2)
    expect(peak).toBe(1)
  } finally {
    gate.resolve(ok)
    owner.dispose()
  }
})

test('a phase change between scheduling and execution keeps the event until the next safe point', async () => {
  let idle = true,
    calls = 0
  const owner = createPythonMultiplayerIdleDispatcher({
    canRun: () => idle,
    async flush() {
      calls++
      return ok
    },
    onFailure() {},
  })
  try {
    owner.notify()
    idle = false
    await nextTask()
    expect(calls).toBe(0)
    idle = true
    owner.wake()
    await nextTask()
    expect(calls).toBe(1)
  } finally {
    owner.dispose()
  }
})

test('discard cancels a queued task and ignores a failure from an old suspended execution', async () => {
  for (const alreadyRunning of [false, true]) {
    let calls = 0
    const gate = deferred<PythonEvaluationResult>(),
      errors: unknown[] = []
    const owner = createPythonMultiplayerIdleDispatcher({
      canRun: () => true,
      async flush() {
        calls++
        return gate.promise
      },
      onFailure: (error) => errors.push(error),
    })
    owner.notify()
    if (alreadyRunning) await nextTask()
    owner.dispose()
    owner.notify()
    owner.wake()
    gate.resolve({ ok: false, text: 'Old author error', traceback: 'old.py:7' })
    await nextTask()
    expect(calls).toBe(alreadyRunning ? 1 : 0)
    expect(errors).toEqual([])
  }
})

test('an author failure preserves file/line and closes delivery once, even if reporting throws', async () => {
  const result = { ok: false, text: 'Erro na função', traceback: 'jogo_da_familia.py, line 7' }
  let calls = 0
  const errors: unknown[] = []
  const owner = createPythonMultiplayerIdleDispatcher({
    canRun: () => true,
    async flush() {
      calls++
      return result
    },
    onFailure(error) {
      errors.push(error)
      throw new Error('Report')
    },
  })
  owner.notify()
  await nextTask()
  owner.notify()
  owner.wake()
  await nextTask()
  expect(calls).toBe(1)
  expect(errors).toEqual([result])
  owner.dispose()
})

test('an owner state or flush failure cannot start more callbacks or escape as an unhandled rejection', async () => {
  for (const failure of ['phase', 'flush']) {
    let calls = 0
    const errors: unknown[] = []
    const owner = createPythonMultiplayerIdleDispatcher({
      canRun() {
        if (failure === 'phase') throw new Error('Private internal detail')
        return true
      },
      async flush() {
        calls++
        throw new Error('Private internal detail')
      },
      onFailure: (error) => errors.push(error),
    })
    owner.notify()
    await nextTask()
    owner.notify()
    owner.wake()
    await nextTask()
    expect(calls).toBe(failure === 'phase' ? 0 : 1)
    expect(errors).toHaveLength(1)
    expect(String(errors[0])).not.toContain('Private internal detail')
    owner.dispose()
  }
})
