import { expect, test } from 'bun:test'
import {
  PGZERO_NATIVE,
  PYGAME_NATIVE,
  readTurtleNativeReply,
  readTurtleNativeRequest,
  TURTLE_NATIVE,
  TurtleNativeProtocolError,
  writeTurtleNativeReply,
  writeTurtleNativeRequest,
} from './nativeProtocol'

const identity = {
  projectId: 'native_pygame',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const sprite = JSON.stringify({ spriteId: 100 })
const actor = JSON.stringify({ actorId: 100, imageId: 3 })
const turtle = JSON.stringify({ actorId: 100, items: [], visible: true, parts: [] })
const capture = (source: string) => JSON.stringify({ op: 'capture', source })

test('o pygame-ce tem os próprios comandos e o próprio modelo do Sprite', () => {
  const raw = writeTurtleNativeRequest(capture(sprite), identity, 1, PYGAME_NATIVE)
  const request = readTurtleNativeRequest(raw, identity, PYGAME_NATIVE)
  expect(request.type).toBe('pygame-native-request')
  expect(request.command).toEqual({ op: 'capture', source: sprite })
  // Um comando de outro motor nunca é do pygame-ce, nem o contrário.
  for (const other of [TURTLE_NATIVE, PGZERO_NATIVE])
    expect(() => readTurtleNativeRequest(raw, identity, other)).toThrow(TurtleNativeProtocolError)
  expect(() => readTurtleNativeRequest(raw, identity)).toThrow(TurtleNativeProtocolError)
  const pgzeroRaw = writeTurtleNativeRequest(capture(actor), identity, 1, PGZERO_NATIVE)
  expect(() => readTurtleNativeRequest(pgzeroRaw, identity, PYGAME_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  // O Actor e a tartaruga não são Sprites, e o Sprite não é nenhum dos dois.
  for (const [source, protocol] of [
    [actor, PYGAME_NATIVE],
    [turtle, PYGAME_NATIVE],
    [sprite, PGZERO_NATIVE],
    [sprite, TURTLE_NATIVE],
    [JSON.stringify({ spriteId: 0 }), PYGAME_NATIVE],
    [JSON.stringify({ spriteId: 100, x: 1 }), PYGAME_NATIVE],
  ] as const)
    expect(() => writeTurtleNativeRequest(capture(source), identity, 1, protocol)).toThrow(
      TurtleNativeProtocolError,
    )
  expect(() =>
    writeTurtleNativeRequest(
      JSON.stringify({ op: 'refresh', token: 'pygame_1', source: actor }),
      identity,
      2,
      PYGAME_NATIVE,
    ),
  ).toThrow(TurtleNativeProtocolError)
})

test('respostas do pygame-ce conferem identidade, tipo e tamanho', () => {
  const raw = writeTurtleNativeReply({ ok: true, token: 'pygame_1' }, identity, 1, PYGAME_NATIVE)
  expect(readTurtleNativeReply(raw, identity, PYGAME_NATIVE)).toMatchObject({
    type: 'pygame-native-result',
    result: { ok: true, token: 'pygame_1' },
  })
  expect(() => readTurtleNativeReply(raw, identity)).toThrow(TurtleNativeProtocolError)
  expect(() => readTurtleNativeReply(raw, identity, PGZERO_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  expect(() => readTurtleNativeReply(raw, { ...identity, runId: 'run_2' }, PYGAME_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  const padded = raw.replace('{', `{${' '.repeat(PYGAME_NATIVE.wireChars)}`)
  expect(() => readTurtleNativeReply(padded, identity, PYGAME_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  expect(PYGAME_NATIVE.wireChars).toBeLessThan(PGZERO_NATIVE.wireChars)
})
