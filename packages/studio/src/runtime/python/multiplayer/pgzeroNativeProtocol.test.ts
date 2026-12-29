import { expect, test } from 'bun:test'
import {
  PGZERO_NATIVE,
  readTurtleNativeReply,
  readTurtleNativeRequest,
  TURTLE_NATIVE,
  TurtleNativeProtocolError,
  writeTurtleNativeReply,
  writeTurtleNativeRequest,
} from './nativeProtocol'

const identity = {
  projectId: 'native_pgzero',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const actor = JSON.stringify({ actorId: 100, imageId: 3 })
const turtle = JSON.stringify({ actorId: 100, items: [], visible: true, parts: [] })
const capture = (source: string) => JSON.stringify({ op: 'capture', source })

test('o Pygame Zero tem os próprios comandos e o próprio modelo do Actor', () => {
  const raw = writeTurtleNativeRequest(capture(actor), identity, 1, PGZERO_NATIVE)
  const request = readTurtleNativeRequest(raw, identity, PGZERO_NATIVE)
  expect(request.type).toBe('pgzero-native-request')
  expect(request.command).toEqual({ op: 'capture', source: actor })
  // Um comando do Turtle nunca é do Pygame Zero, nem o contrário.
  expect(() => readTurtleNativeRequest(raw, identity, TURTLE_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  expect(() => readTurtleNativeRequest(raw, identity)).toThrow(TurtleNativeProtocolError)
  const turtleRaw = writeTurtleNativeRequest(capture(turtle), identity, 1)
  expect(() => readTurtleNativeRequest(turtleRaw, identity, PGZERO_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  // O modelo da tartaruga não é um Actor, e o Actor não é uma tartaruga.
  for (const [source, protocol] of [
    [turtle, PGZERO_NATIVE],
    [actor, TURTLE_NATIVE],
    [JSON.stringify({ actorId: 100, imageId: 0 }), PGZERO_NATIVE],
    [JSON.stringify({ actorId: 100, imageId: 3, x: 1 }), PGZERO_NATIVE],
  ] as const)
    expect(() => writeTurtleNativeRequest(capture(source), identity, 1, protocol)).toThrow(
      TurtleNativeProtocolError,
    )
  expect(() =>
    writeTurtleNativeRequest(
      JSON.stringify({ op: 'refresh', token: 'pgzero_1', source: turtle }),
      identity,
      2,
      PGZERO_NATIVE,
    ),
  ).toThrow(TurtleNativeProtocolError)
})

test('respostas do Pygame Zero conferem identidade, tipo e tamanho', () => {
  const raw = writeTurtleNativeReply({ ok: true, token: 'pgzero_1' }, identity, 1, PGZERO_NATIVE)
  expect(readTurtleNativeReply(raw, identity, PGZERO_NATIVE)).toMatchObject({
    type: 'pgzero-native-result',
    result: { ok: true, token: 'pgzero_1' },
  })
  expect(() => readTurtleNativeReply(raw, identity)).toThrow(TurtleNativeProtocolError)
  expect(() => readTurtleNativeReply(raw, { ...identity, runId: 'run_2' }, PGZERO_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  const padded = raw.replace('{', `{${' '.repeat(PGZERO_NATIVE.wireChars)}`)
  expect(() => readTurtleNativeReply(padded, identity, PGZERO_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  expect(PGZERO_NATIVE.wireChars).toBeLessThan(TURTLE_NATIVE.wireChars)
})
