import type { PythonEvaluationResult } from '../interpreter'

const scheduleTask = setTimeout
const cancelTask = clearTimeout

/** Owner-only scheduling. A queued SDK event can wake idle Python, never reenter active Python. */
export function createPythonMultiplayerIdleDispatcher(options: {
  canRun(): boolean
  flush(): Promise<PythonEvaluationResult>
  onFailure(result: PythonEvaluationResult | Error): void
}) {
  const { canRun, flush, onFailure } = options
  let pending = false
  let running = false
  let closed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  function dispose() {
    if (closed) return
    closed = true
    pending = false
    if (timer !== undefined) cancelTask(timer)
    timer = undefined
  }
  function fail(result: PythonEvaluationResult | Error) {
    if (closed) return
    dispose()
    try {
      onFailure(result)
    } catch {
      // A reporting failure cannot revive this execution or leave a task queued.
    }
  }
  function idle() {
    if (closed) return false
    try {
      return canRun()
    } catch {
      fail(new Error('Não foi possível acompanhar os eventos desta execução.'))
      return false
    }
  }
  function schedule() {
    if (closed || running || timer !== undefined || !pending || !idle()) return
    // A new task, not a direct call from a bridge listener or a Python FFI invocation.
    timer = scheduleTask(() => {
      void drain()
    }, 0)
  }
  async function drain() {
    timer = undefined
    if (closed || running || !pending || !idle()) return
    pending = false
    running = true
    try {
      const result = await flush()
      if (!closed && !result.ok) fail(result)
    } catch {
      fail(new Error('Não foi possível acompanhar os eventos desta execução.'))
    } finally {
      running = false
      schedule()
    }
  }
  return Object.freeze({
    notify() {
      if (closed) return
      pending = true
      schedule()
    },
    /** The worker calls this after a phase/input/pause transition; it does not create work. */
    wake: schedule,
    dispose,
  })
}
