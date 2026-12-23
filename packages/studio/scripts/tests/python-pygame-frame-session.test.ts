import { expect, test } from 'bun:test'
import { createHostBridge } from '@sistemazero/multiplayer-client/bridge'
import { authoringFixture } from '../../../multiplayer-client/tests/support/authoring-fixture'
import { preparePygameFrameSession } from '../../src/runtime/python/multiplayer/turtleFrameSession'
import {
  PYGAME_WORKER_ENGINE,
  type PythonNativeWorkerOwner,
  preparePythonNativeWorkerOwner,
} from '../../src/runtime/python/multiplayer/turtleWorkerOwner'
import { createPgzeroHostPresentation } from '../../src/runtime/python/pgzero/hostPresentation'
import type { PgzeroRenderer } from '../../src/runtime/python/pgzero/renderer'

/**
 * The protected pygame-ce composition over real matching ports, the real SDK and the qualified
 * kernel. The match layer is the renderer's real host presentation (no canvas needed: it keeps
 * the actors and adoptions in memory); the pixels are proved in the browser (online spec).
 */
const identity = {
  projectId: 'pygame_frame',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const source = JSON.stringify({ spriteId: 100 })

async function fixture() {
  const data = await authoringFixture(),
    ports = new MessageChannel(),
    abort = new AbortController()
  const errors: unknown[] = [],
    inputs: unknown[] = []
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
      async sendAction() {},
      async leave() {
        left++
      },
    },
  })
  const layer = createPgzeroHostPresentation({ onChange() {} })
  const renderer = {
    presentation: {
      apply: (batch: Parameters<typeof layer.apply>[0]) => layer.apply(batch),
      subscribeInput: layer.subscribeInput,
      counts: layer.counts,
      inspect: layer.inspect,
      paints: () => 0,
      adopt: layer.adopt,
      adoptSprite: layer.adoptSprite,
    },
  } as unknown as PgzeroRenderer
  const initialization = {
    version: 1,
    identity,
    engineId: 'python-pygame',
    rules: data.rules,
    declarationRules: data.rules,
    context: data.context,
    initial: data.initial,
  }
  const presentation = JSON.stringify({
    version: 1,
    appearance: data.rules.entities.map((entity) =>
      entity.id === 'hero' ? { role: 'player' } : { role: 'item', color: '#010203' },
    ),
    palette: ['#ff0000', '#00ff00', '#0000ff', '#ffff00'],
    controls: { movement: { action: 'move', arity: 2, axes: 2 }, buttons: [], keys: {} },
  })
  const frame = preparePygameFrameSession({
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
  let owner: PythonNativeWorkerOwner | undefined
  async function connect() {
    producer = setInterval(() => host.pushState(data.initial), 5)
    await frame.ready
    const bootstrap = await frame.takeWorkerBootstrap()
    owner = preparePythonNativeWorkerOwner(PYGAME_WORKER_ENGINE, {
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
  return {
    ...data,
    abort,
    frame,
    layer,
    errors,
    inputs,
    connect,
    closed: () => closed,
    left: () => left,
    async close() {
      if (producer !== undefined) clearInterval(producer)
      owner?.dispose()
      frame.dispose()
      layer.dispose()
      await host.close()
      data.dispose()
    },
  }
}

async function bind(owner: PythonNativeWorkerOwner, player = 1) {
  const captured = JSON.parse(await owner.native.request(JSON.stringify({ op: 'capture', source })))
  expect(captured.ok).toBe(true)
  const response = JSON.parse(
    await owner.backend.request('bind_player', JSON.stringify([captured.token, player])),
  )
  expect(response).toEqual({ ok: true, value: null })
  return captured.token as string
}

test('metadado do quadro não admite, e abortar recusa a capacidade pendente', async () => {
  const f = await fixture()
  try {
    const failed = f.frame.takeWorkerBootstrap().then(
      () => null,
      (error) => error,
    )
    f.abort.abort()
    expect(await failed).toBeInstanceOf(Error)
    expect(f.closed()).toBe(1)
  } finally {
    await f.close()
  }
})

test('confirmação real, SDK e camada real adotam o Sprite uma vez só', async () => {
  const f = await fixture()
  try {
    const owner = await f.connect()
    expect(f.layer.counts().adopted).toBe(0)
    const token = await bind(owner)
    expect(JSON.parse(owner.native.status()).bindings[0]).toMatchObject({ token, status: 'bound' })
    expect(f.layer.counts().adopted).toBe(1)
    // A camada não pinta o corpo do Sprite adotado (o jogo o desenha nos pixels); o ator continua.
    expect(f.layer.inspect().actors.some((actor) => actor.label === 'Jogador 1')).toBe(true)
    // O mesmo Sprite não vira um segundo personagem, nem por outro pedido de captura.
    expect(
      JSON.parse(await owner.native.request(JSON.stringify({ op: 'capture', source }))),
    ).toEqual({ ok: false, reason: 'invalid' })
    // Os controles e a câmera do próprio personagem passam pela concessão do dono.
    expect(
      JSON.parse(await owner.backend.request('use_player_controls', JSON.stringify([token]))).ok,
    ).toBe(true)
    expect(
      JSON.parse(await owner.backend.request('follow_player', JSON.stringify([token]))).ok,
    ).toBe(true)
    await expect(f.frame.takeWorkerBootstrap()).rejects.toThrow()
    expect(f.errors).toEqual([])
  } finally {
    await f.close()
  }
})

test('o fim do Python mantém a sala e a adoção confirmada, sem capacidade viva', async () => {
  const f = await fixture()
  try {
    const owner = await f.connect()
    await bind(owner)
    f.frame.endExecution()
    owner.dispose()
    expect(JSON.parse(owner.native.status()).live).toBe(false)
    expect(f.layer.counts().adopted).toBe(1)
    expect(f.left()).toBe(0)
    expect(f.closed()).toBe(1)
    expect(f.errors).toEqual([])
  } finally {
    await f.close()
  }
})

test('pausar a execução solta a entrada da partida sem fechar a sala', async () => {
  const f = await fixture()
  try {
    const owner = await f.connect()
    const token = await bind(owner)
    await owner.backend.request('use_player_controls', JSON.stringify([token]))
    f.frame.pause(true)
    f.frame.pause(false)
    expect(f.left()).toBe(0)
    expect(JSON.parse(owner.native.status()).live).toBe(true)
    expect(f.errors).toEqual([])
  } finally {
    await f.close()
  }
})
