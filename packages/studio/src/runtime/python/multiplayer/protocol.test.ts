import { expect, test } from 'bun:test'
import { authoringFixture } from '../../../../../multiplayer-client/tests/support/authoring-fixture'
import type { StudioExecutionIdentity } from '../../types'
import {
  PythonMultiplayerInitializationError,
  readPythonMultiplayerInitialization,
} from './protocol'

async function fixture() {
  const data = await authoringFixture()
  const identity: StudioExecutionIdentity = {
    projectId: crypto.randomUUID(),
    revision: 'a'.repeat(64),
    runtimeManifestSha256: 'b'.repeat(64),
    instanceId: crypto.randomUUID(),
    runId: crypto.randomUUID(),
    writerEpoch: 3,
  }
  const expected = { identity, engineId: 'python-turtle' as const }
  const raw = {
    version: 1,
    identity: { ...identity },
    engineId: 'python-turtle',
    rules: { ...data.rules, globals: [...data.rules.globals] },
    declarationRules: data.rules,
    context: { ...data.context },
    initial: {
      ...data.initial,
      publicState: {
        ...data.initial.publicState,
        players: [...data.initial.publicState.players],
      },
    },
  }
  return { ...data, raw, expected }
}

test('metadata captures real qualified-kernel recipient data and source identity without creating an authority API', async () => {
  const data = await fixture()
  try {
    const parsed = readPythonMultiplayerInitialization(data.raw, data.expected)
    const version: 1 = parsed.version
    expect(version).toBe(1)
    expect(parsed.identity).toEqual(data.expected.identity)
    expect(parsed.rules).toEqual(data.rules)
    expect(parsed.initial).toEqual(data.initial)
    expect(parsed.context).toEqual(data.context)
    expect(Object.keys(parsed).sort()).toEqual([
      'context',
      'declarationRules',
      'engineId',
      'identity',
      'initial',
      'rules',
      'version',
    ])
    expect(Object.isFrozen(parsed)).toBe(true)
    expect(
      Object.keys(parsed).some((key) => /port|start|connect|accept|dispose|api/.test(key)),
    ).toBe(false)
    const playerCount = parsed.initial.publicState.players.length,
      globals = parsed.rules.globals.length
    data.raw.initial.publicState.players.pop()
    data.raw.rules.globals.pop()
    data.raw.identity.runId = 'old-run'
    data.raw.context.nonce = 'f'.repeat(32)
    expect(parsed.initial.publicState.players).toHaveLength(playerCount)
    expect(parsed.rules.globals).toHaveLength(globals)
    expect(parsed.identity.runId).toBe(data.expected.identity.runId)
    expect(parsed.context.nonce).toBe(data.context.nonce)
  } finally {
    data.dispose()
  }
})

test('each execution identity component must match the currently owned snapshot', async () => {
  const data = await fixture()
  try {
    for (const [key, value] of Object.entries({
      projectId: crypto.randomUUID(),
      revision: 'c'.repeat(64),
      runtimeManifestSha256: 'd'.repeat(64),
      instanceId: 'previous-frame',
      runId: 'previous-run',
      writerEpoch: 4,
    }))
      expect(() =>
        readPythonMultiplayerInitialization(
          {
            ...data.raw,
            identity: { ...data.raw.identity, [key]: value },
          },
          data.expected,
        ),
      ).toThrow(PythonMultiplayerInitializationError)
  } finally {
    data.dispose()
  }
})

test('future protocol, unknown or different engine, and a 3D/2D mismatch fail closed', async () => {
  const data = await fixture()
  try {
    for (const raw of [
      { ...data.raw, version: 2 },
      { ...data.raw, version: true },
      { ...data.raw, engineId: 'python-unknown' },
      { ...data.raw, engineId: 'python-pgzero' },
    ])
      expect(() => readPythonMultiplayerInitialization(raw, data.expected)).toThrow(
        PythonMultiplayerInitializationError,
      )
    expect(() =>
      readPythonMultiplayerInitialization(
        { ...data.raw, engineId: 'python-raylib-3d' },
        { ...data.expected, engineId: 'python-raylib-3d' },
      ),
    ).toThrow(PythonMultiplayerInitializationError)
  } finally {
    data.dispose()
  }
})

test('a different room, process, kernel, rules or private recipient never becomes a usable initial state', async () => {
  const data = await fixture()
  try {
    for (const change of [
      { simulationId: crypto.randomUUID() },
      { processGeneration: data.context.processGeneration + 1 },
      { kernelHash: 'e'.repeat(64) },
      { rulesHash: 'f'.repeat(64) },
      { playerSlot: 2 },
      { seatEpoch: data.context.seatEpoch + 1 },
    ])
      expect(() =>
        readPythonMultiplayerInitialization(
          {
            ...data.raw,
            context: { ...data.raw.context, ...change },
          },
          data.expected,
        ),
      ).toThrow(PythonMultiplayerInitializationError)
    const invalid = {
      ...data.raw,
      context: { ...data.raw.context, rulesHash: 'f'.repeat(64) },
      initial: { ...data.raw.initial, rulesHash: 'f'.repeat(64) },
    }
    expect(() => readPythonMultiplayerInitialization(invalid, data.expected)).toThrow(
      PythonMultiplayerInitializationError,
    )
  } finally {
    data.dispose()
  }
})

test('closed data envelopes reject extras, hidden fields, symbols and getters without invoking a getter', async () => {
  const data = await fixture()
  try {
    for (const raw of [
      { ...data.raw, token: 'not an allowed field' },
      { ...data.raw, identity: { ...data.raw.identity, token: 'extra' } },
    ])
      expect(() => readPythonMultiplayerInitialization(raw, data.expected)).toThrow(
        PythonMultiplayerInitializationError,
      )
    for (const hidden of ['hidden', Symbol('hidden')]) {
      const raw = { ...data.raw }
      Object.defineProperty(raw, hidden, { value: 'secret', enumerable: false })
      expect(() => readPythonMultiplayerInitialization(raw, data.expected)).toThrow(
        PythonMultiplayerInitializationError,
      )
    }
    let reads = 0
    for (const nested of [false, true]) {
      const raw = { ...data.raw, context: { ...data.raw.context } }
      Object.defineProperty(nested ? raw.context : raw, nested ? 'nonce' : 'initial', {
        enumerable: true,
        get() {
          reads++
          throw new Error('must not invoke author getter')
        },
      })
      expect(() => readPythonMultiplayerInitialization(raw, data.expected)).toThrow(
        PythonMultiplayerInitializationError,
      )
    }
    expect(reads).toBe(0)
  } finally {
    data.dispose()
  }
})

test('an asynchronous owner handoff never invokes an inherited then hook with private initialization data', async () => {
  const data = await fixture()
  try {
    const parsed = readPythonMultiplayerInitialization(data.raw, data.expected)
    const previous = Object.getOwnPropertyDescriptor(Object.prototype, 'then')
    let reads = 0
    try {
      Object.defineProperty(Object.prototype, 'then', {
        configurable: true,
        get() {
          reads++
          return undefined
        },
      })
      await Promise.resolve(parsed)
    } finally {
      if (previous) Object.defineProperty(Object.prototype, 'then', previous)
      else Reflect.deleteProperty(Object.prototype, 'then')
    }
    expect(reads).toBe(0)
  } finally {
    data.dispose()
  }
})
