import { expect, test } from 'bun:test'
import { BRIDGE_DEADLINE_MS, createHostBridge } from '@sistemazero/multiplayer-client/bridge'
import { authoringFixture } from '../../../multiplayer-client/tests/support/authoring-fixture'
import { createTurtleNativeReceiver } from '../../src/runtime/python/multiplayer/nativeChannel'
import type {
  TurtleNativeCommand,
  TurtleNativeResult,
} from '../../src/runtime/python/multiplayer/nativeProtocol'
import { prepareTurtleWorkerOwner } from '../../src/runtime/python/multiplayer/turtleWorkerOwner'

const identity = {
  projectId: 'turtle_worker',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const source = JSON.stringify({ actorId: 100, items: [], visible: false, parts: [] })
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
  let captures = 0,
    closed = 0
  const peer = createTurtleNativeReceiver({
    port: nativePorts.port1,
    identity,
    signal: peerAbort.signal,
    onFailure() {
      throw new Error('Native test peer failed')
    },
    async handle(command) {
      commands.push(command)
      if (command.op === 'prepare') sawPrepare.resolve()
      if (handle) return handle(command)
      return { ok: true, token: command.op === 'capture' ? `native_${++captures}` : null }
    },
  })
  const host = await createHostBridge({
    port: roomPorts.port1,
    rules: data.rules,
    context: data.context,
    sink: { sendInput() {}, async sendAction() {}, async leave() {} },
  })
  const owner = prepareTurtleWorkerOwner({
    initialization: {
      version: 1,
      identity,
      engineId: 'python-turtle',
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
    onClosed() {
      closed++
    },
  })
  // A real state producer, not a synthetic ready flag. It stops at the native handshake.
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
    owner,
    abort,
    commands,
    errors,
    confirmRoom,
    closed: () => closed,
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
const capture = async (data: Awaited<ReturnType<typeof fixture>>) => {
  const result = JSON.parse(
    await data.owner.native.request(JSON.stringify({ op: 'capture', source })),
  )
  expect(result.ok).toBe(true)
  return result.token as string
}

test('metadata alone never admits: actual room delivery and native acknowledgement are both required', async () => {
  const gate = deferred<TurtleNativeResult>()
  const data = await fixture((command) =>
    command.op === 'prepare' ? gate.promise : Promise.resolve({ ok: true, token: 'native_1' }),
  )
  try {
    expect(status(data)).toEqual({ version: 1, live: false, bindings: [] })
    expect(() => data.owner.start()).toThrow()
    expect(
      JSON.parse(await data.owner.native.request(JSON.stringify({ op: 'capture', source }))),
    ).toEqual({ ok: false, reason: 'unavailable' })
    expect(data.commands).toEqual([])
    await data.confirmRoom()
    expect(status(data).live).toBe(false)
    gate.resolve({ ok: true, token: null })
    await data.owner.ready
    expect(status(data)).toEqual({ version: 1, live: true, bindings: [] })
    data.owner.start()
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('binding becomes a confirmed native pose only after the real native acknowledgement', async () => {
  const bound = deferred<TurtleNativeResult>(),
    binding = deferred<void>()
  const data = await fixture(async (command) => {
    if (command.op === 'bind-player') {
      binding.resolve()
      return bound.promise
    }
    return { ok: true, token: command.op === 'capture' ? 'native_1' : null }
  })
  try {
    await data.confirmRoom()
    await data.owner.ready
    const token = await capture(data)
    expect(status(data).bindings).toEqual([{ token, status: 'captured' }])
    const response = data.owner.backend.request('bind_player', JSON.stringify([token, 1]))
    await binding.promise
    expect(status(data).bindings).toEqual([{ token, status: 'captured' }])
    bound.resolve({ ok: true, token: null })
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
        x: entity.position[0] * 20,
        y: entity.position[1] * 20,
        qz: entity.rotation[2],
        qw: entity.rotation[3],
      },
    ])
    expect(
      JSON.parse(await data.owner.backend.request('use_player_controls', JSON.stringify([token])))
        .ok,
    ).toBe(true)
    expect(
      JSON.parse(await data.owner.backend.request('follow_player', JSON.stringify([token]))).ok,
    ).toBe(true)
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('the FFI cannot forge owner commands or release a bound native reference', async () => {
  const data = await fixture()
  try {
    await data.confirmRoom()
    await data.owner.ready
    const token = await capture(data)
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
    expect(
      JSON.parse(await data.owner.backend.request('bind_player', JSON.stringify([token, 1]))).ok,
    ).toBe(true)
    expect(
      JSON.parse(await data.owner.native.request(JSON.stringify({ op: 'release', token }))),
    ).toEqual({ ok: false, reason: 'invalid' })
    expect(data.commands.map((item) => item.op)).toEqual(['prepare', 'capture', 'bind-player'])
  } finally {
    await data.close()
  }
})

test('another player can be drawn but never grants this execution their controls or camera', async () => {
  const data = await fixture()
  try {
    await data.confirmRoom()
    await data.owner.ready
    const token = await capture(data)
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

test('abort during native preparation cannot become live after the delayed answer', async () => {
  const gate = deferred<TurtleNativeResult>()
  const data = await fixture(() => gate.promise)
  try {
    await data.confirmRoom()
    data.abort.abort()
    gate.resolve({ ok: true, token: null })
    await expect(data.owner.ready).rejects.toThrow()
    expect(status(data)).toEqual({ version: 1, live: false, bindings: [] })
    expect(data.closed()).toBe(1)
    data.owner.dispose()
    expect(data.closed()).toBe(1)
  } finally {
    await data.close()
  }
})

test('abort without a room confirmation rejects opening rather than leaving a pending ready', async () => {
  const data = await fixture()
  try {
    data.abort.abort()
    await expect(data.owner.ready).rejects.toThrow()
    expect(status(data).live).toBe(false)
    expect(data.commands).toEqual([])
    expect(data.closed()).toBe(1)
  } finally {
    await data.close()
  }
})

test('a native refusal ends this execution and reports failure instead of pretending ready', async () => {
  const data = await fixture(async () => ({ ok: false, reason: 'unavailable' }))
  try {
    await data.confirmRoom()
    await expect(data.owner.ready).rejects.toThrow()
    expect(status(data).live).toBe(false)
    expect(data.errors.length).toBeGreaterThan(0)
    expect(data.closed()).toBe(1)
  } finally {
    await data.close()
  }
})

test(
  'silent room expires at the real bridge deadline; valid metadata and a responsive native peer are insufficient',
  async () => {
    const data = await fixture()
    try {
      await expect(data.owner.ready).rejects.toThrow()
      expect(status(data)).toEqual({ version: 1, live: false, bindings: [] })
      expect(data.commands).toEqual([])
      expect(data.closed()).toBe(1)
    } finally {
      await data.close()
    }
  },
  BRIDGE_DEADLINE_MS + 3000,
)

test('concurrent captures reserve the execution budget before awaiting the native peer', async () => {
  const gate = deferred<TurtleNativeResult>(),
    pending = deferred<void>()
  let captured = 0
  const data = await fixture(async (command) => {
    if (command.op !== 'capture') return { ok: true, token: null }
    captured++
    if (captured === 128) {
      pending.resolve()
      return gate.promise
    }
    return { ok: true, token: `native_${captured}` }
  })
  try {
    await data.confirmRoom()
    await data.owner.ready
    for (let index = 0; index < 127; index++) await capture(data)
    const first = data.owner.native.request(JSON.stringify({ op: 'capture', source }))
    await pending.promise
    const excess = data.owner.native.request(JSON.stringify({ op: 'capture', source }))
    gate.resolve({ ok: true, token: 'native_128' })
    expect(JSON.parse(await first)).toEqual({ ok: true, token: 'native_128' })
    expect(JSON.parse(await excess)).toEqual({ ok: false, reason: 'invalid' })
    expect(captured).toBe(128)
    expect(status(data).bindings).toHaveLength(128)
    expect(
      JSON.parse(
        await data.owner.native.request(JSON.stringify({ op: 'release', token: 'native_1' })),
      ),
    ).toEqual({ ok: true, token: null })
    await capture(data)
    expect(status(data).bindings).toHaveLength(128)
  } finally {
    await data.close()
  }
})

test('releasing an owned unbound source already retired by the Frame frees its local budget', async () => {
  let serial = 0
  const data = await fixture(async (command) =>
    command.op === 'release'
      ? { ok: false, reason: 'invalid' }
      : { ok: true, token: command.op === 'capture' ? `native_${++serial}` : null },
  )
  try {
    await data.confirmRoom()
    await data.owner.ready
    const token = await capture(data)
    expect(
      JSON.parse(await data.owner.native.request(JSON.stringify({ op: 'release', token }))),
    ).toEqual({ ok: true, token: null })
    expect(status(data).bindings).toEqual([])
    expect(
      JSON.parse(await data.owner.native.request(JSON.stringify({ op: 'release', token }))),
    ).toEqual({ ok: false, reason: 'invalid' })
    expect(await capture(data)).not.toBe(token)
  } finally {
    await data.close()
  }
})
