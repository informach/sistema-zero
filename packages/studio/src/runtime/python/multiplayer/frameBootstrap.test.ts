import { expect, test } from 'bun:test'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer'
import { authoringFixture } from '../../../../../multiplayer-client/tests/support/authoring-fixture'
import { documentFixture } from '../../../state/fixtures/projectDocuments'
import { preparePythonProExecutionSnapshot } from '../snapshot'
import { TURTLE_EXTENSION } from '../turtle/contract'
import { readPythonTurtleFrameData } from './frameBootstrap'

async function fixture() {
  const kernel = await authoringFixture(),
    project = documentFixture('python', 'pro')
  project.assets = []
  const snapshot = await preparePythonProExecutionSnapshot(project)
  snapshot.configuration.extensions = [
    TURTLE_EXTENSION,
    { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
  ]
  const identity = {
    projectId: snapshot.projectId,
    revision: snapshot.revision,
    runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
    instanceId: 'frame_1',
    runId: 'run_1',
    writerEpoch: null,
  }
  const initialization = {
    version: 1,
    identity,
    engineId: 'python-turtle',
    rules: kernel.rules,
    declarationRules: kernel.rules,
    context: kernel.context,
    initial: kernel.initial,
  }
  const presentation = JSON.stringify({
    version: 1,
    appearance: kernel.rules.entities.map((entity) =>
      entity.id === 'hero'
        ? { role: 'turtle', size: 10, colorField: null }
        : { role: 'marker', shape: 'circle', size: 4, color: '#010203' },
    ),
    palette: ['#010203'],
    drawingBudget: 0,
    controls: { movement: null, buttons: [], keys: {} },
  })
  return { ...kernel, snapshot, identity, data: { initialization, presentation } }
}

test('the Frame keeps solo initialization at two ports and validates transient Turtle data only with a third port', async () => {
  const f = await fixture()
  try {
    expect(readPythonTurtleFrameData(undefined, 2, f.identity, f.snapshot)).toBeUndefined()
    const result = readPythonTurtleFrameData(f.data, 3, f.identity, f.snapshot)
    expect(result?.initialization.identity).toEqual(f.identity)
    expect(JSON.parse(result?.presentation ?? '{}')).toMatchObject({ version: 1, drawingBudget: 0 })
    expect(Object.isFrozen(result)).toBe(true)
    expect(Object.keys(result ?? {}).sort()).toEqual(['initialization', 'presentation'])
    for (const count of [0, 1, 2, 4])
      expect(() => readPythonTurtleFrameData(f.data, count, f.identity, f.snapshot)).toThrow()
    expect(() => readPythonTurtleFrameData(undefined, 3, f.identity, f.snapshot)).toThrow()
  } finally {
    f.dispose()
  }
})

test('metadata cannot substitute a different engine, companion version, identity or presentation contract', async () => {
  const f = await fixture()
  try {
    for (const data of [
      { ...f.data, ready: true },
      { ...f.data, port: {} },
      { ...f.data, presentation: '{}' },
      { ...f.data, initialization: { ...f.data.initialization, engineId: 'python-pgzero' } },
      {
        ...f.data,
        initialization: { ...f.data.initialization, identity: { ...f.identity, runId: 'other' } },
      },
    ])
      expect(() => readPythonTurtleFrameData(data, 3, f.identity, f.snapshot)).toThrow()
    for (const extensions of [
      [],
      [TURTLE_EXTENSION],
      [
        { id: 'python-pgzero', version: '1.0.0' },
        { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
      ],
      [TURTLE_EXTENSION, { id: 'multiplayer', version: 'future' }],
    ]) {
      expect(() =>
        readPythonTurtleFrameData(f.data, 3, f.identity, {
          ...f.snapshot,
          configuration: { ...f.snapshot.configuration, extensions },
        }),
      ).toThrow()
    }
  } finally {
    f.dispose()
  }
})

test('the Frame never evaluates accessors while reading a capability envelope', async () => {
  const f = await fixture()
  let calls = 0
  try {
    for (const data of [
      {
        get initialization() {
          calls++
          return f.data.initialization
        },
        presentation: f.data.presentation,
      },
      {
        initialization: f.data.initialization,
        get presentation() {
          calls++
          return f.data.presentation
        },
      },
    ])
      expect(() => readPythonTurtleFrameData(data, 3, f.identity, f.snapshot)).toThrow()
    expect(calls).toBe(0)
  } finally {
    f.dispose()
  }
})
