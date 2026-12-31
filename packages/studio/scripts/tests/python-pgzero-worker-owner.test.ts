import { expect, test } from 'bun:test'
import { createHostBridge } from '@sistemazero/multiplayer-client/bridge'
import { authoringFixture } from '../../../multiplayer-client/tests/support/authoring-fixture'
import { createTurtleNativeReceiver } from '../../src/runtime/python/multiplayer/nativeChannel'
import {
  PGZERO_NATIVE,
  type TurtleNativeCommand,
  type TurtleNativeResult,
} from '../../src/runtime/python/multiplayer/nativeProtocol'
import {
  PGZERO_WORKER_ENGINE,
  preparePythonNativeWorkerOwner,
} from '../../src/runtime/python/multiplayer/turtleWorkerOwner'

const identity = {
  projectId: 'pgzero_worker',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const source = JSON.stringify({ actorId: 100, imageId: 1 })
function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
async function fixture(handle?: (command: TurtleNativeCommand) => Promise<TurtleNativeResult>) {
  const data = await authoringFixture()
  const roomPorts = new MessageChannel(),
    nativePorts = new MessageChannel()
  const abort = new AbortController(),
    peerAbort = new AbortController()
  const commands: TurtleNativeCommand[] = [],
    errors: unknown[] = []
  const sawPrepare = deferred<void>()
  let captures = 0
  const peer = createTurtleNativeReceiver({
    port: nativePorts.port1,
    identity,
    signal: peerAbort.signal,
    protocol: PGZERO_NATIVE,
    onFailure() {
      throw new Error('Native test peer failed')
    },
    async handle(command) {
      commands.push(command)
      if (command.op === 'prepare') sawPrepare.resolve()
      if (handle) return handle(command)
      return { ok: true, token: command.op === 'capture' ? `pgzero_${++captures}` : null }
    },
  })
  const host = await createHostBridge({
    port: roomPorts.port1,
    rules: data.rules,
    context: data.context,
    sink: { sendInput() {}, async sendAction() {}, async leave() {} },
  })
  const owner = preparePythonNativeWorkerOwner(PGZERO_WORKER_ENGINE, {
    initialization: {
      version: 1,
      identity,
      engineId: 'python-pgzero',
      rules: data.rules,
      declarationRules: data.rules,
      context: data.context,
      initial: data.initial,
    },
    identity,
    roomPort: roomPorts.port2,
    nativePort: nativePorts.port2,
    signal: abort.signal,
    onError: (error) => errors.push(error),
    onEventsPending() {},
    onClosed() {},
  })
  let producer: ReturnType<typeof setInterval> | undefined
  function confirmRoom() {
    producer = setInterval(() => host.pushState(data.initial), 5)
    return sawPrepare.promise.then(() => {
      clearInterval(producer)
      producer = undefined
    })
  }
  return {
    ...data,
    host,
    owner,
    commands,
    errors,
    confirmRoom,
    async close() {
      if (producer !== undefined) clearInterval(producer)
      owner.dispose()
      peerAbort.abort()
      peer.dispose()
      await host.close()
      data.dispose()
    },
  }
}
const status = (data: Awaited<ReturnType<typeof fixture>>) => JSON.parse(data.owner.native.status())
const capture = async (data: Awaited<ReturnType<typeof fixture>>, model = source) =>
  JSON.parse(await data.owner.native.request(JSON.stringify({ op: 'capture', source: model })))

test('o Pygame Zero não abre só por metadado: sala e quadro precisam confirmar', async () => {
  const gate = deferred<TurtleNativeResult>()
  const data = await fixture((command) =>
    command.op === 'prepare' ? gate.promise : Promise.resolve({ ok: true, token: 'pgzero_1' }),
  )
  try {
    expect(status(data)).toEqual({ version: 1, live: false, bindings: [] })
    expect(() => data.owner.start()).toThrow()
    expect(await capture(data)).toEqual({ ok: false, reason: 'unavailable' })
    await data.confirmRoom()
    expect(status(data).live).toBe(false)
    gate.resolve({ ok: true, token: null })
    await data.owner.ready
    expect(status(data)).toEqual({ version: 1, live: true, bindings: [] })
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('o vínculo vira a pose do Actor (pixels do centro, y para baixo) só depois do ACK', async () => {
  const data = await fixture()
  try {
    await data.confirmRoom()
    await data.owner.ready
    const { token } = await capture(data)
    expect(status(data).bindings).toEqual([{ token, status: 'captured' }])
    const response = data.owner.backend.request('bind_player', JSON.stringify([token, 1]))
    expect(JSON.parse(await response)).toEqual({ ok: true, value: null })
    const entity = data.initial.publicState.entities.find(
      (item) => item.playerBinding && item.ownerSlot === 1,
    )
    if (!entity) throw new Error('Qualified kernel did not create own entity')
    expect(status(data).bindings).toEqual([
      {
        token,
        status: 'bound',
        entityId: entity.entityId,
        generation: entity.generation,
        definitionId: entity.definitionId,
        x: entity.position[0] * 32 + 0,
        y: -entity.position[1] * 32 + 0,
        qz: entity.rotation[2],
        qw: entity.rotation[3],
      },
    ])
    expect(data.commands.map((item) => item.op)).toEqual(['prepare', 'capture', 'bind-player'])
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('o dono diz uma vez ao Pygame Zero que a sala mudou o que o programa lê', async () => {
  const data = await fixture()
  try {
    // Antes da sala e do quadro confirmarem, nada muda para o programa.
    expect(data.owner.native.changed()).toBe(false)
    await data.confirmRoom()
    await data.owner.ready
    expect(data.owner.native.changed()).toBe(false)
    const counter = () => JSON.parse(data.owner.backend.query('shared_value', '["counter"]')).value
    expect(data.host.pushState(data.command('update', [7, 0]))).toBe(true)
    for (let wait = 0; wait < 200 && counter() !== 7; wait++) await Bun.sleep(5)
    expect(counter()).toBe(7)
    expect(data.owner.native.changed()).toBe(true)
    expect(data.owner.native.changed()).toBe(false)
    data.owner.dispose()
    expect(data.owner.native.changed()).toBe(false)
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('o FFI não forja comandos do dono nem manda o modelo de outro motor', async () => {
  const data = await fixture()
  try {
    await data.confirmRoom()
    await data.owner.ready
    const turtle = JSON.stringify({ actorId: 100, items: [], visible: false, parts: [] })
    expect(await capture(data, turtle)).toEqual({ ok: false, reason: 'invalid' })
    const { token } = await capture(data)
    for (const command of [
      { op: 'prepare' },
      { op: 'use-controls', token },
      { op: 'follow-player', token },
      { op: 'bind-player', token, player: 1, entityId: 1, generation: 1, definitionId: 'hero' },
      { op: 'capture', source, context: 'forged' },
    ])
      expect(JSON.parse(await data.owner.native.request(JSON.stringify(command)))).toEqual({
        ok: false,
        reason: 'invalid',
      })
    expect(data.commands.map((item) => item.op)).toEqual(['prepare', 'capture'])
  } finally {
    await data.close()
  }
})

test('o ator de outra pessoa pode ser vinculado, mas nunca dá os controles nem a câmera dela', async () => {
  const data = await fixture()
  try {
    await data.confirmRoom()
    await data.owner.ready
    const { token } = await capture(data)
    expect(
      JSON.parse(await data.owner.backend.request('bind_player', JSON.stringify([token, 2]))).ok,
    ).toBe(true)
    expect(
      JSON.parse(await data.owner.backend.request('use_player_controls', JSON.stringify([token])))
        .ok,
    ).toBe(false)
    expect(
      JSON.parse(await data.owner.backend.request('follow_player', JSON.stringify([token]))).ok,
    ).toBe(false)
    expect(data.commands.map((item) => item.op)).toEqual(['prepare', 'capture', 'bind-player'])
  } finally {
    await data.close()
  }
})
