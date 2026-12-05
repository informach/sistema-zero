import { expect, test } from 'bun:test'
import {
  readTurtleNativeReply,
  readTurtleNativeRequest,
  TURTLE_NATIVE_WIRE_CHARS,
  type TurtleNativeCommand,
  TurtleNativeProtocolError,
  type TurtleNativeResult,
  writeTurtleNativeReply,
  writeTurtleNativeRequest,
} from './nativeProtocol'

const identity = {
  projectId: 'native_turtle',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const source = JSON.stringify({
  actorId: 100,
  items: [3],
  visible: true,
  parts: [
    {
      kind: 'polygon',
      itemId: 3,
      points: [
        [0, 0],
        [10, 0],
        [0, 10],
      ],
      fill: '#ff0000',
      outline: '',
      width: 1,
    },
  ],
})
const command: TurtleNativeCommand = {
  op: 'bind-player',
  token: 'native_1',
  player: 1,
  entityId: 10,
  generation: 2,
  definitionId: 'tartaruga',
}
const request = (operation: unknown = command) => ({
  type: 'turtle-native-request',
  version: 1,
  identity,
  sequence: 1,
  command: operation,
})
const reply = (result: unknown) => ({
  type: 'turtle-native-result',
  version: 1,
  identity,
  sequence: 1,
  result,
})

test('copies only the complete current execution and seven closed native operations', () => {
  const commands: readonly TurtleNativeCommand[] = [
    { op: 'prepare' },
    { op: 'capture', source },
    { op: 'refresh', token: 'native_1', source },
    command,
    ...(['use-controls', 'follow-player', 'release'] as const).map((op) => ({
      op,
      token: 'native_1',
    })),
  ]
  for (const item of commands) {
    const value = readTurtleNativeRequest(JSON.stringify(request(item)), identity)
    expect(value.command).toEqual(item)
    expect(value.identity).toEqual(identity)
    expect(Object.getPrototypeOf(value)).toBeNull()
    expect(Object.getPrototypeOf(value.identity)).toBeNull()
    expect(Object.getPrototypeOf(value.command)).toBeNull()
    expect(Object.isFrozen(value.command)).toBe(true)
  }
})

test('rejects stale identity, wrong engine, extra credentials and invalid references before dispatch', () => {
  for (const payload of [
    { ...request(), type: 'pgzero-native-request' },
    { ...request(), version: 2 },
    { ...request(), sequence: 0 },
    { ...request(), sequence: 2 ** 31 },
    { ...request(), identity: { ...identity, runId: 'old_run' } },
    { ...request(), identity: { ...identity, writerEpoch: 1 } },
    { ...request(), identity: { ...identity, roomTicket: 'do-not-forward' } },
    { ...request(), roomToken: 'do-not-forward' },
    request({ op: 'prepare', token: 'unexpected' }),
    request({ ...command, player: 5 }),
    request({ ...command, generation: 0 }),
    request({ ...command, token: '../other' }),
    request({ ...command, definitionId: 'line\nnext' }),
    request({ ...command, arbitrary: true }),
    request({ op: 'capture', source: '{"parts":[]}' }),
    request({ op: 'capture', source, port: {} }),
    request({ op: 'eval', source: 'print(1)' }),
    request({ bogus: true }),
    request(null),
  ])
    expect(() => readTurtleNativeRequest(JSON.stringify(payload), identity)).toThrow(
      TurtleNativeProtocolError,
    )
})

test('does not touch getters or serializers on raw objects, and missing tags do not invoke inherited getters', () => {
  let reads = 0
  const raw = {
    get type() {
      reads++
      return 'turtle-native-request'
    },
    toJSON() {
      reads++
      return request()
    },
  }
  expect(() => readTurtleNativeRequest(raw, identity)).toThrow(TurtleNativeProtocolError)
  const previous = Object.getOwnPropertyDescriptor(Object.prototype, 'op')
  Object.defineProperty(Object.prototype, 'op', {
    configurable: true,
    get() {
      reads++
      return 'eval'
    },
  })
  try {
    expect(() =>
      readTurtleNativeRequest(JSON.stringify(request({ bogus: true })), identity),
    ).toThrow(TurtleNativeProtocolError)
  } finally {
    if (previous) Object.defineProperty(Object.prototype, 'op', previous)
    else Reflect.deleteProperty(Object.prototype, 'op')
  }
  expect(reads).toBe(0)
})

test('results contain only an opaque local token or a bounded refusal, never server error details', () => {
  const accepted: readonly TurtleNativeResult[] = [
    { ok: true, token: 'native_1' },
    { ok: true, token: null },
    { ok: false, reason: 'invalid' },
    { ok: false, reason: 'unavailable' },
  ]
  for (const result of accepted) {
    const value = readTurtleNativeReply(JSON.stringify(reply(result)), identity)
    expect(value.result).toEqual(result)
    expect(Object.getPrototypeOf(value.result)).toBeNull()
  }
  for (const result of [
    { ok: false, reason: 'sql connection details' },
    { ok: false, reason: 'invalid', stack: 'secret' },
    { ok: true, token: {} },
    { ok: true, token: 'http://other' },
    { ok: true },
    { bogus: true },
  ])
    expect(() => readTurtleNativeReply(JSON.stringify(reply(result)), identity)).toThrow(
      TurtleNativeProtocolError,
    )
  expect(() =>
    readTurtleNativeReply(
      JSON.stringify({
        ...reply({ ok: true, token: null }),
        identity: { ...identity, instanceId: 'old_frame' },
      }),
      identity,
    ),
  ).toThrow(TurtleNativeProtocolError)
  expect(() => readTurtleNativeRequest(' '.repeat(TURTLE_NATIVE_WIRE_CHARS + 1), identity)).toThrow(
    TurtleNativeProtocolError,
  )
})

test('writers preserve exact identity and refuse executable owner fields without calling them', () => {
  const raw = writeTurtleNativeRequest(JSON.stringify(command), identity, 7)
  expect(readTurtleNativeRequest(raw, identity).sequence).toBe(7)
  const encoded = writeTurtleNativeReply({ ok: true, token: 'native_1' }, identity, 7)
  expect(readTurtleNativeReply(encoded, identity).result).toEqual({ ok: true, token: 'native_1' })
  let reads = 0
  const hostile = {
    ...identity,
    get runId() {
      reads++
      return identity.runId
    },
  }
  expect(() => writeTurtleNativeRequest(JSON.stringify(command), hostile, 8)).toThrow(
    TurtleNativeProtocolError,
  )
  expect(() =>
    writeTurtleNativeReply(
      {
        get ok() {
          reads++
          return true as const
        },
        token: null,
      },
      identity,
      8,
    ),
  ).toThrow(TurtleNativeProtocolError)
  expect(reads).toBe(0)
})
