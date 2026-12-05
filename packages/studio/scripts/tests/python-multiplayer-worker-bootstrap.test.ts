import { expect, test } from 'bun:test'
import { authoringFixture } from '../../../multiplayer-client/tests/support/authoring-fixture'
import { readPythonWorkerBootstrap } from '../../src/runtime/python/multiplayer/workerBootstrap'

const identity = {
  projectId: 'turtle_worker',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const snapshot = {
  projectId: identity.projectId,
  revision: identity.revision,
  runtimeManifestSha256: identity.runtimeManifestSha256,
}

test('a Worker preparation is solo without ports and requires both ports plus the exact snapshot identity for Turtle', async () => {
  const data = await authoringFixture()
  const channels = [new MessageChannel(), new MessageChannel()]
  const ports = channels.map((channel) => channel.port2)
  const first = ports[0]
  if (!first) throw new Error('Fixture port missing')
  try {
    const initialization = {
      version: 1,
      identity,
      engineId: 'python-turtle',
      rules: data.rules,
      declarationRules: data.rules,
      context: data.context,
      initial: data.initial,
    }
    const raw = { identity, initialization }
    expect(readPythonWorkerBootstrap(undefined, [], snapshot)).toBeUndefined()
    const result = readPythonWorkerBootstrap(raw, ports, snapshot)
    expect(result?.identity).toEqual(identity)
    expect(result?.roomPort).toBe(ports[0])
    expect(result?.nativePort).toBe(ports[1])
    expect(Object.isFrozen(result)).toBe(true)
    // Parsing makes no SDK, native owner or module available.
    expect(Object.keys(result ?? {}).sort()).toEqual([
      'identity',
      'initialization',
      'nativePort',
      'roomPort',
    ])
    for (const bad of [
      { raw, ports: [] },
      { raw, ports: ports.slice(0, 1) },
      { raw, ports: [first, first] },
      { raw: { ...raw, ready: true }, ports },
      { raw: { ...raw, identity: { ...identity, runId: 'other' } }, ports },
      { raw: { ...raw, initialization: { ...initialization, engineId: 'python-pygame' } }, ports },
      { raw: undefined, ports },
    ]) {
      if (bad.ports.some((port) => port === undefined)) throw new Error('Fixture port missing')
      expect(() => readPythonWorkerBootstrap(bad.raw, bad.ports, snapshot)).toThrow()
    }
    expect(() =>
      readPythonWorkerBootstrap(raw, ports, { ...snapshot, projectId: 'other' }),
    ).toThrow()
    expect(() =>
      readPythonWorkerBootstrap(raw, ports, { ...snapshot, revision: 'c'.repeat(64) }),
    ).toThrow()
    expect(() =>
      readPythonWorkerBootstrap(raw, ports, { ...snapshot, runtimeManifestSha256: 'c'.repeat(64) }),
    ).toThrow()
  } finally {
    for (const channel of channels) {
      channel.port1.close()
      channel.port2.close()
    }
    data.dispose()
  }
})

test('Worker metadata rejects accessors without executing them', async () => {
  const data = await authoringFixture(),
    room = new MessageChannel(),
    native = new MessageChannel()
  let reads = 0
  const initialization = {
    version: 1,
    identity,
    engineId: 'python-turtle',
    rules: data.rules,
    declarationRules: data.rules,
    context: data.context,
    initial: data.initial,
  }
  try {
    for (const raw of [
      {
        get identity() {
          reads++
          return identity
        },
        initialization,
      },
      {
        identity: {
          ...identity,
          get projectId() {
            reads++
            return identity.projectId
          },
        },
        initialization,
      },
    ])
      expect(() => readPythonWorkerBootstrap(raw, [room.port2, native.port2], snapshot)).toThrow()
    expect(reads).toBe(0)
  } finally {
    for (const port of [room.port1, room.port2, native.port1, native.port2]) port.close()
    data.dispose()
  }
})
