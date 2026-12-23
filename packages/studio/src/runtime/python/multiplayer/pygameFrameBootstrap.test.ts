import { expect, test } from 'bun:test'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer'
import { authoringFixture } from '../../../../../multiplayer-client/tests/support/authoring-fixture'
import { documentFixture } from '../../../state/fixtures/projectDocuments'
import { PGZERO_EXTENSION } from '../pgzero/contract'
import { PYGAME_EXTENSION } from '../pygame/contract'
import { preparePythonProExecutionSnapshot } from '../snapshot'
import { TURTLE_EXTENSION } from '../turtle/contract'
import { readPythonNativeFrameData, readPythonTurtleFrameData } from './frameBootstrap'

async function fixture() {
  const kernel = await authoringFixture(),
    project = documentFixture('python', 'pro')
  project.assets = []
  const snapshot = await preparePythonProExecutionSnapshot(project)
  snapshot.configuration.extensions = [
    PYGAME_EXTENSION,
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
    engineId: 'python-pygame',
    rules: kernel.rules,
    declarationRules: kernel.rules,
    context: kernel.context,
    initial: kernel.initial,
  }
  const presentation = JSON.stringify({
    version: 1,
    appearance: kernel.rules.entities.map((entity) =>
      entity.id === 'hero' ? { role: 'player' } : { role: 'item', color: '#010203' },
    ),
    palette: ['#010203'],
    controls: { movement: null, buttons: [], keys: {} },
  })
  const turtlePresentation = JSON.stringify({
    version: 1,
    appearance: kernel.rules.entities.map(() => ({
      role: 'marker',
      shape: 'circle',
      size: 4,
      color: '#010203',
    })),
    palette: ['#010203'],
    drawingBudget: 0,
    controls: { movement: null, buttons: [], keys: {} },
  })
  const imagePresentation = JSON.stringify({
    ...JSON.parse(presentation),
    appearance: kernel.rules.entities.map((entity) =>
      entity.id === 'hero'
        ? { role: 'player', image: 'images/nave.png' }
        : { role: 'item', color: '#010203' },
    ),
  })
  return {
    ...kernel,
    snapshot,
    identity,
    turtlePresentation,
    imagePresentation,
    data: { initialization, presentation },
  }
}

test('o quadro lê a partida do pygame-ce só pela extensão do snapshot e com a terceira porta', async () => {
  const f = await fixture()
  try {
    expect(readPythonNativeFrameData(undefined, 2, f.identity, f.snapshot)).toBeUndefined()
    const result = readPythonNativeFrameData(f.data, 3, f.identity, f.snapshot)
    expect(result?.engineId).toBe('python-pygame')
    expect(result?.initialization.engineId).toBe('python-pygame')
    expect(JSON.parse(result?.presentation ?? '{}')).toMatchObject({ version: 1 })
    expect(Object.isFrozen(result)).toBe(true)
    for (const count of [0, 1, 2, 4])
      expect(() => readPythonNativeFrameData(f.data, count, f.identity, f.snapshot)).toThrow()
    // A composição antiga continua só do Turtle.
    expect(() => readPythonTurtleFrameData(f.data, 3, f.identity, f.snapshot)).toThrow()
  } finally {
    f.dispose()
  }
})

test('metadado não troca o motor, a apresentação, a identidade nem a versão do Multiplayer', async () => {
  const f = await fixture()
  try {
    for (const data of [
      { ...f.data, presentation: f.turtlePresentation },
      { ...f.data, initialization: { ...f.data.initialization, engineId: 'python-turtle' } },
      { ...f.data, initialization: { ...f.data.initialization, engineId: 'python-pgzero' } },
      // A camada do pygame-ce nunca recebe imagens: a apresentação com imagem é recusada.
      { ...f.data, presentation: f.imagePresentation },
      {
        ...f.data,
        initialization: { ...f.data.initialization, identity: { ...f.identity, runId: 'other' } },
      },
      { ...f.data, ready: true },
    ])
      expect(() => readPythonNativeFrameData(data, 3, f.identity, f.snapshot)).toThrow()
    for (const extensions of [
      [],
      [PYGAME_EXTENSION],
      [PYGAME_EXTENSION, { id: 'multiplayer', version: 'future' }],
      [PGZERO_EXTENSION, { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION }],
      [TURTLE_EXTENSION, { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION }],
    ])
      expect(() =>
        readPythonNativeFrameData(f.data, 3, f.identity, {
          ...f.snapshot,
          configuration: { ...f.snapshot.configuration, extensions },
        }),
      ).toThrow()
  } finally {
    f.dispose()
  }
})
