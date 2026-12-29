import { expect, test } from 'bun:test'
import {
  PGZERO_NATIVE,
  PYGAME_NATIVE,
  RAYLIB2D_NATIVE,
  RAYLIB3D_NATIVE,
  readTurtleNativeReply,
  readTurtleNativeRequest,
  TURTLE_NATIVE,
  TurtleNativeProtocolError,
  writeTurtleNativeReply,
  writeTurtleNativeRequest,
} from './nativeProtocol'

const identity = {
  projectId: 'native_raylib',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const struct = JSON.stringify({ objectId: 100 })
const sprite = JSON.stringify({ spriteId: 100 })
const actor = JSON.stringify({ actorId: 100, imageId: 3 })
const capture = (source: string) => JSON.stringify({ op: 'capture', source })

test('cada extensão do Raylib tem os próprios comandos: o 2D nunca é o 3D nem outro motor', () => {
  for (const [own, other] of [
    [RAYLIB2D_NATIVE, RAYLIB3D_NATIVE],
    [RAYLIB3D_NATIVE, RAYLIB2D_NATIVE],
  ] as const) {
    const raw = writeTurtleNativeRequest(capture(struct), identity, 1, own)
    const request = readTurtleNativeRequest(raw, identity, own)
    expect(request.type).toBe(`${own.engine}-native-request`)
    expect(request.command).toEqual({ op: 'capture', source: struct })
    // O mesmo modelo, mas a mensagem de uma extensão não vale na outra nem num motor diferente.
    for (const protocol of [other, TURTLE_NATIVE, PGZERO_NATIVE, PYGAME_NATIVE])
      expect(() => readTurtleNativeRequest(raw, identity, protocol)).toThrow(
        TurtleNativeProtocolError,
      )
  }
  // O Sprite e o Actor não são structs do pyray, e o struct não é nenhum dos dois.
  for (const [source, protocol] of [
    [sprite, RAYLIB2D_NATIVE],
    [actor, RAYLIB3D_NATIVE],
    [struct, PYGAME_NATIVE],
    [struct, PGZERO_NATIVE],
    [JSON.stringify({ objectId: 0 }), RAYLIB2D_NATIVE],
    [JSON.stringify({ objectId: 100, x: 1 }), RAYLIB3D_NATIVE],
  ] as const)
    expect(() => writeTurtleNativeRequest(capture(source), identity, 1, protocol)).toThrow(
      TurtleNativeProtocolError,
    )
})

test('respostas do Raylib conferem identidade, extensão e tamanho', () => {
  const raw = writeTurtleNativeReply(
    { ok: true, token: 'raylib3d_1' },
    identity,
    1,
    RAYLIB3D_NATIVE,
  )
  expect(readTurtleNativeReply(raw, identity, RAYLIB3D_NATIVE)).toMatchObject({
    type: 'raylib3d-native-result',
    result: { ok: true, token: 'raylib3d_1' },
  })
  expect(() => readTurtleNativeReply(raw, identity, RAYLIB2D_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
  expect(() =>
    readTurtleNativeReply(raw, { ...identity, runId: 'run_2' }, RAYLIB3D_NATIVE),
  ).toThrow(TurtleNativeProtocolError)
  const padded = raw.replace('{', `{${' '.repeat(RAYLIB3D_NATIVE.wireChars)}`)
  expect(() => readTurtleNativeReply(padded, identity, RAYLIB3D_NATIVE)).toThrow(
    TurtleNativeProtocolError,
  )
})
