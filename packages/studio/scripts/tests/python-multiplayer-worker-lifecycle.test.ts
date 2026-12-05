/** Protocol proof only: actual Worker module/SDK/kernel/ports, explicit interpreter double. */
import { expect, mock, test } from 'bun:test'
import { createHostBridge } from '@sistemazero/multiplayer-client/bridge'
import { authoringFixture } from '../../../multiplayer-client/tests/support/authoring-fixture'
import type { createPythonInterpreter } from '../../src/runtime/python/interpreter'
import { createTurtleNativeReceiver } from '../../src/runtime/python/multiplayer/nativeChannel'
import type { prepareTurtleWorkerOwner } from '../../src/runtime/python/multiplayer/turtleWorkerOwner'
import type { PythonWorkerCommand, PythonWorkerEvent } from '../../src/runtime/python/protocol'
import { preparePythonProExecutionSnapshot } from '../../src/runtime/python/snapshot'
import { documentFixture } from '../../src/state/fixtures/projectDocuments'

type Interpreter = Awaited<ReturnType<typeof createPythonInterpreter>>
let owner: ReturnType<typeof prepareTurtleWorkerOwner> | undefined
let graphics: Parameters<typeof createPythonInterpreter>[0]['graphics']
let polls = 0,
  active = false,
  overlaps = 0
let finishEvaluation: (() => void) | undefined
const interpreter: Interpreter = {
  async prepare(_snapshot, _activity, _mission, admitted) {
    if (!admitted) throw new Error('Expected an admitted native owner in this protocol fixture')
    owner = admitted
    await owner.ready
    expect(JSON.parse(owner.backend.subscribe('when_shared_changed', 'counter', 1)).ok).toBe(true)
    owner.start()
  },
  async run() {
    return { ok: true, text: '' }
  },
  async flushMultiplayer() {
    if (active) overlaps++
    active = true
    polls++
    try {
      expect(owner).toBeDefined()
      const events = JSON.parse(owner?.backend.poll() ?? '{}')
      expect(events.ok).toBe(true)
      if (!graphics) throw new Error('Missing graphics fixture')
      await graphics('{}', [])
      return { ok: true, text: '' }
    } finally {
      active = false
    }
  },
  async evaluate() {
    if (active) overlaps++
    active = true
    try {
      await new Promise<void>((resolve) => {
        finishEvaluation = resolve
      })
      return { ok: true, text: '1' }
    } finally {
      active = false
    }
  },
  setMultiplayerPaused(paused) {
    owner?.setEventDispatchPaused(paused)
  },
  async checkActivity() {},
  get hasPendingMission() {
    return false
  },
  requestMission() {},
  async flushMission() {},
  dispose() {
    owner?.dispose()
  },
}
mock.module('../../src/runtime/python/interpreter', () => ({
  PYTHON_VERSION: '3.14.2',
  PYODIDE_VERSION: '314.0.7',
  async createPythonInterpreter(options: Parameters<typeof createPythonInterpreter>[0]) {
    graphics = options.graphics
    return interpreter
  },
}))

test('actual Worker waits for parent turns, retains busy events, resumes after REPL and revokes before a graphics reply', async () => {
  const transport = new EventTarget(),
    events: PythonWorkerEvent[] = []
  const waiting = new Set<() => void>()
  const original = ['postMessage', 'addEventListener', 'removeEventListener'].map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
  )
  Object.defineProperty(globalThis, 'postMessage', {
    configurable: true,
    value(event: PythonWorkerEvent) {
      events.push(event)
      for (const notify of [...waiting]) notify()
    },
  })
  Object.defineProperty(globalThis, 'addEventListener', {
    configurable: true,
    value: transport.addEventListener.bind(transport),
  })
  Object.defineProperty(globalThis, 'removeEventListener', {
    configurable: true,
    value: transport.removeEventListener.bind(transport),
  })
  const data = await authoringFixture(),
    room = new MessageChannel(),
    native = new MessageChannel(),
    abort = new AbortController()
  const project = documentFixture('python', 'pro')
  project.assets = []
  const snapshot = await preparePythonProExecutionSnapshot(project)
  const identity = {
    projectId: snapshot.projectId,
    revision: snapshot.revision,
    runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
    instanceId: 'frame_1',
    runId: 'run_1',
    writerEpoch: null,
  }
  const host = await createHostBridge({
    port: room.port1,
    rules: data.rules,
    context: data.context,
    sink: { sendInput() {}, async sendAction() {}, async leave() {} },
  })
  const receiver = createTurtleNativeReceiver({
    port: native.port1,
    identity,
    signal: abort.signal,
    onFailure() {
      throw new Error('Native fixture failed')
    },
    async handle(command) {
      return command.op === 'prepare' ? { ok: true, token: null } : { ok: false, reason: 'invalid' }
    },
  })
  let producer: ReturnType<typeof setInterval> | undefined
  function send(command: PythonWorkerCommand, ports: MessagePort[] = []) {
    transport.dispatchEvent(new MessageEvent('message', { data: command, ports }))
  }
  function next<T extends PythonWorkerEvent['type']>(type: T, from: number) {
    return new Promise<Extract<PythonWorkerEvent, { type: T }>>((resolve) => {
      function notify() {
        const found = events
          .slice(from)
          .find((event): event is Extract<PythonWorkerEvent, { type: T }> => event.type === type)
        if (found) {
          waiting.delete(notify)
          resolve(found)
        }
      }
      waiting.add(notify)
      notify()
    })
  }
  try {
    const { startPythonWorker } = await import('../../src/runtime/python/worker')
    await startPythonWorker({ canvas: 'python-turtle' })
    expect(events[0]?.type).toBe('booted')
    const initialization = {
      version: 1 as const,
      identity,
      engineId: 'python-turtle' as const,
      rules: data.rules,
      declarationRules: data.rules,
      context: data.context,
      initial: data.initial,
    }
    const prepared = next('prepared', events.length)
    producer = setInterval(() => host.pushState(data.initial), 5)
    send({ type: 'prepare', snapshot, multiplayer: { identity, initialization } }, [
      room.port2,
      native.port2,
    ])
    await prepared
    clearInterval(producer)
    producer = undefined
    const started = next('result', events.length)
    send({ type: 'run', requestId: 'entrypoint' })
    await started
    const from = events.length,
      requested = next('multiplayer-idle-request', from)
    expect(host.pushState(data.command('update', [5, 0]))).toBe(true)
    const request = await requested
    expect(polls).toBe(0) // No interpreter entry until the parent excludes competing operations.
    send({ type: 'evaluate', requestId: 'repl', source: '1' })
    expect(active).toBe(true)
    send({ type: 'multiplayer-idle-grant', requestId: request.requestId, accepted: false })
    expect(polls).toBe(0)
    const repl = next('result', events.length),
      retry = next('multiplayer-idle-request', events.length)
    if (!finishEvaluation) throw new Error('REPL did not start')
    finishEvaluation()
    await repl
    const resumed = await retry,
      draw = next('graphics', events.length)
    send({ type: 'multiplayer-idle-grant', requestId: resumed.requestId, accepted: true })
    const frame = await draw
    expect(polls).toBe(1)
    expect(overlaps).toBe(0)
    const completed = next('result', events.length)
    send({ type: 'multiplayer-end' })
    expect(JSON.parse(owner?.native.status() ?? '{}').live).toBe(false)
    send({ type: 'graphics-response', requestId: frame.requestId, response: '{}' })
    await completed
    expect(overlaps).toBe(0)
    expect(events.filter((event) => event.type === 'failed')).toEqual([])
  } finally {
    clearInterval(producer)
    interpreter.dispose()
    abort.abort()
    receiver.dispose()
    await host.close()
    data.dispose()
    for (const port of [room.port1, room.port2, native.port1, native.port2]) port.close()
    for (const [key, descriptor] of original) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
}, 15000)
