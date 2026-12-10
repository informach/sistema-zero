import { afterAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { createHostBridge } from '@sistemazero/multiplayer-client/bridge'
import { authoringFixture } from '../../../multiplayer-client/tests/support/authoring-fixture'
import { prepareTurtleFrameSession } from '../../src/runtime/python/multiplayer/turtleFrameSession'
import { prepareTurtleWorkerOwner } from '../../src/runtime/python/multiplayer/turtleWorkerOwner'
import { installRecordingCanvas } from '../../src/runtime/python/turtle/__fixtures__/recordingCanvas'
import { createTurtleRenderer } from '../../src/runtime/python/turtle/renderer'

// The canvas is an explicit recording surface; the protocol uses real matching native ports.
const native = new Map(
  ['MessageChannel', 'MessagePort', 'AbortController', 'AbortSignal'].map((key) => [
    key,
    Object.getOwnPropertyDescriptor(globalThis, key),
  ]),
)
GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
for (const [key, descriptor] of native) {
  if (!descriptor) throw new Error(`Missing native ${key}`)
  Object.defineProperty(globalThis, key, descriptor)
}
const recording = installRecordingCanvas()
afterAll(() => recording.restore())
const identity = {
  projectId: 'turtle_frame',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const source = JSON.stringify({
  actorId: 100,
  items: [7],
  visible: true,
  parts: [
    {
      kind: 'polygon',
      itemId: 7,
      points: [
        [0, 0],
        [10, 0],
        [0, -10],
      ],
      fill: '#ab1234',
      outline: '',
      width: 1,
    },
  ],
})
async function fixture() {
  const data = await authoringFixture(),
    ports = new MessageChannel(),
    abort = new AbortController()
  const errors: unknown[] = [],
    inputs: unknown[] = [],
    actions: unknown[] = []
  let closed = 0,
    left = 0
  const host = await createHostBridge({
    port: ports.port1,
    rules: data.rules,
    context: data.context,
    sink: {
      sendInput(input) {
        inputs.push(input)
      },
      async sendAction(input) {
        actions.push(input)
      },
      async leave() {
        left++
      },
    },
  })
  const container = document.createElement('div'),
    renderer = createTurtleRenderer(container, { activityPresentation: true })
  const initialization = {
    version: 1,
    identity,
    engineId: 'python-turtle',
    rules: data.rules,
    declarationRules: data.rules,
    context: data.context,
    initial: data.initial,
  }
  const presentation = JSON.stringify({
    version: 1,
    appearance: data.rules.entities.map((entity) =>
      entity.id === 'hero'
        ? { role: 'turtle', size: 10, colorField: null }
        : { role: 'marker', shape: 'circle', size: 5, color: '#010203' },
    ),
    palette: ['#ff0000', '#00ff00', '#0000ff', '#ffff00'],
    drawingBudget: 0,
    controls: { movement: { action: 'move', arity: 2, axes: 2 }, buttons: [], keys: {} },
  })
  const frame = prepareTurtleFrameSession({
    initialization,
    presentation,
    identity,
    outerPort: ports.port2,
    renderer,
    signal: abort.signal,
    onError(error) {
      errors.push(error)
    },
    onExecutionEnded() {
      closed++
    },
  })
  let producer: ReturnType<typeof setInterval> | undefined
  let owner: ReturnType<typeof prepareTurtleWorkerOwner> | undefined
  async function connect() {
    // A producer repeatedly delivers actual kernel checkpoints until both native handshakes finish.
    producer = setInterval(() => host.pushState(data.initial), 5)
    await frame.ready
    const bootstrap = await frame.takeWorkerBootstrap()
    owner = prepareTurtleWorkerOwner({
      ...bootstrap,
      signal: abort.signal,
      onError(error) {
        errors.push(error)
      },
      onEventsPending() {},
      onClosed() {
        frame.endExecution()
      },
    })
    await owner.ready
    clearInterval(producer)
    producer = undefined
    owner.start()
    return owner
  }
  async function graphics(operations: unknown[]) {
    const result = await renderer.exchange(
      JSON.stringify({ version: 1, operations, query: { type: 'present' } }),
      [],
    )
    frame.graphicsSettled()
    return result
  }
  return {
    ...data,
    abort,
    frame,
    renderer,
    container,
    errors,
    inputs,
    actions,
    connect,
    graphics,
    closed: () => closed,
    left: () => left,
    async close() {
      if (producer !== undefined) clearInterval(producer)
      owner?.dispose()
      frame.dispose()
      renderer.dispose()
      await host.close()
      data.dispose()
    },
  }
}
async function bind(
  f: Awaited<ReturnType<typeof fixture>>,
  owner: ReturnType<typeof prepareTurtleWorkerOwner>,
) {
  await f.graphics([
    { op: 'open' },
    { op: 'create', id: 7, kind: 'polygon' },
    {
      op: 'patch',
      id: 7,
      points: [
        [0, 0],
        [10, 0],
        [0, -10],
      ],
      fill: '#ab1234',
      outline: '',
      width: 1,
    },
    { op: 'actor', id: 100, items: [7], x: 0, y: 0, visible: true },
  ])
  const captured = JSON.parse(await owner.native.request(JSON.stringify({ op: 'capture', source })))
  expect(captured.ok).toBe(true)
  const response = JSON.parse(
    await owner.backend.request('bind_player', JSON.stringify([captured.token, 1])),
  )
  expect(response).toEqual({ ok: true, value: null })
  return captured.token
}

test('Frame metadata never grants admission, and abort rejects a pending physical bootstrap', async () => {
  const f = await fixture()
  try {
    let resolved = false
    const bootstrap = f.frame.takeWorkerBootstrap().then((value) => {
      resolved = true
      return value
    })
    const failed = bootstrap.then(
      () => null,
      (error) => error,
    )
    await Promise.resolve()
    expect(resolved).toBe(false)
    f.abort.abort()
    expect(await failed).toBeInstanceOf(Error)
    expect(f.closed()).toBe(1)
  } finally {
    await f.close()
  }
})

test('real outer confirmation, inner SDK and actual native renderer adopt the source once', async () => {
  const f = await fixture()
  try {
    const owner = await f.connect()
    const token = await bind(f, owner)
    expect(JSON.parse(owner.native.status()).bindings[0]).toMatchObject({ token, status: 'bound' })
    expect(f.renderer.missionPose(100)).toBeNull()
    expect(f.container.querySelectorAll('canvas').length).toBe(1)
    await expect(f.frame.takeWorkerBootstrap()).rejects.toThrow()
    expect(f.errors).toEqual([])
  } finally {
    await f.close()
  }
})

test('ending Python keeps the outer room and native model, but no live author capability', async () => {
  const f = await fixture()
  try {
    const owner = await f.connect()
    await bind(f, owner)
    f.frame.endExecution()
    owner.dispose() // The Worker receives end before its graphics reply; no cross-port race.
    expect(JSON.parse(owner.native.status()).live).toBe(false)
    expect(f.renderer.missionPose(100)).toBeNull()
    expect(f.left()).toBe(0)
    expect(f.closed()).toBe(1)
    await f.graphics([{ op: 'close' }])
    expect(f.left()).toBe(0)
    expect(f.errors).toEqual([])
  } finally {
    await f.close()
  }
})

test('ending or replacing the child screen retains the native room model until its entity ends', async () => {
  const f = await fixture()
  try {
    const owner = await f.connect()
    await bind(f, owner)
    await f.graphics([{ op: 'open' }])
    // The host must revoke before the graphics reply resumes Python. This callback models FIFO.
    expect(f.closed()).toBe(1)
    owner.dispose()
    expect(JSON.parse(owner.native.status()).live).toBe(false)
    recording.frames()
    const painted = recording.lastPaint(f.container.querySelector('canvas'))
    expect(
      painted.filter((call) => call.name === 'fill' && call.fillStyle === '#ab1234').length,
    ).toBe(1)
    expect(f.left()).toBe(0)
    expect(f.errors).toEqual([])
  } finally {
    await f.close()
  }
})
