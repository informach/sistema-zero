/**
 * Local, transient Frame/Worker commands of the protected Python engines (Turtle, Pygame Zero,
 * pygame-ce, Raylib 2D and Raylib 3D). Never a room-admission or project format. Each engine has
 * its own message types and its own reader of the native model, so a command of one engine is
 * never another's (a Raylib 2D command is not a Raylib 3D one, even with the same model reader).
 */
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import type { StudioExecutionIdentity } from '../../types'
import { readPythonExecutionIdentity, samePythonExecutionIdentity } from '../frameProtocol'
import { PGZERO_NATIVE_MODEL_LIMITS, readPgzeroNativeAppearance } from '../pgzero/nativeAppearance'
import { PYGAME_NATIVE_MODEL_LIMITS, readPygameNativeAppearance } from '../pygame/nativeAppearance'
import { RAYLIB_NATIVE_MODEL_LIMITS, readRaylibNativeAppearance } from '../raylib/nativeAppearance'
import { readTurtleNativeAppearance, TURTLE_NATIVE_MODEL_LIMITS } from '../turtle/nativeAppearance'

export const TURTLE_NATIVE_PROTOCOL = 1
// The source is already a bounded, validated JSON model. Escaping it for the envelope
// doubles quotes/backslashes at most; the remainder holds identity and bounded scalar fields.
export const TURTLE_NATIVE_WIRE_CHARS = TURTLE_NATIVE_MODEL_LIMITS.chars * 2 + 4096

/** One protected engine: its message names, its native model reader and its wire bound. */
export interface PythonNativeProtocol {
  readonly engine: 'turtle' | 'pgzero' | 'pygame' | 'raylib2d' | 'raylib3d'
  readonly request: string
  readonly result: string
  readonly wireChars: number
  /** Throws on anything but the engine's bounded JSON model. */
  readonly readSource: (raw: string) => unknown
}
export const TURTLE_NATIVE: PythonNativeProtocol = Object.freeze({
  engine: 'turtle',
  request: 'turtle-native-request',
  result: 'turtle-native-result',
  wireChars: TURTLE_NATIVE_WIRE_CHARS,
  readSource: readTurtleNativeAppearance,
})
export const PGZERO_NATIVE: PythonNativeProtocol = Object.freeze({
  engine: 'pgzero',
  request: 'pgzero-native-request',
  result: 'pgzero-native-result',
  wireChars: PGZERO_NATIVE_MODEL_LIMITS.chars * 2 + 4096,
  readSource: readPgzeroNativeAppearance,
})
export const PYGAME_NATIVE: PythonNativeProtocol = Object.freeze({
  engine: 'pygame',
  request: 'pygame-native-request',
  result: 'pygame-native-result',
  wireChars: PYGAME_NATIVE_MODEL_LIMITS.chars * 2 + 4096,
  readSource: readPygameNativeAppearance,
})
export const RAYLIB2D_NATIVE: PythonNativeProtocol = Object.freeze({
  engine: 'raylib2d',
  request: 'raylib2d-native-request',
  result: 'raylib2d-native-result',
  wireChars: RAYLIB_NATIVE_MODEL_LIMITS.chars * 2 + 4096,
  readSource: readRaylibNativeAppearance,
})
export const RAYLIB3D_NATIVE: PythonNativeProtocol = Object.freeze({
  engine: 'raylib3d',
  request: 'raylib3d-native-request',
  result: 'raylib3d-native-result',
  wireChars: RAYLIB_NATIVE_MODEL_LIMITS.chars * 2 + 4096,
  readSource: readRaylibNativeAppearance,
})
const parse = JSON.parse
const stringify = JSON.stringify
const descriptors = Object.getOwnPropertyDescriptors
const ownKeys = Reflect.ownKeys
const freeze = Object.freeze
const setPrototype = Object.setPrototypeOf
const fields = Object.keys
const own = Object.hasOwn
const identityFields = [
  'projectId',
  'revision',
  'runtimeManifestSha256',
  'instanceId',
  'runId',
  'writerEpoch',
]

export type TurtleNativeCommand =
  | { readonly op: 'prepare' }
  | { readonly op: 'capture'; readonly source: string }
  | { readonly op: 'refresh'; readonly token: string; readonly source: string }
  | {
      readonly op: 'bind-player'
      readonly token: string
      readonly player: number
      readonly entityId: number
      readonly generation: number
      readonly definitionId: string
    }
  | { readonly op: 'use-controls' | 'follow-player' | 'release'; readonly token: string }
export interface TurtleNativeRequest {
  readonly type:
    | 'turtle-native-request'
    | 'pgzero-native-request'
    | 'pygame-native-request'
    | 'raylib2d-native-request'
    | 'raylib3d-native-request'
  readonly version: 1
  readonly identity: StudioExecutionIdentity
  readonly sequence: number
  readonly command: TurtleNativeCommand
}
export type TurtleNativeResult =
  | { readonly ok: true; readonly token: string | null }
  | { readonly ok: false; readonly reason: 'invalid' | 'unavailable' }
export interface TurtleNativeReply {
  readonly type:
    | 'turtle-native-result'
    | 'pgzero-native-result'
    | 'pygame-native-result'
    | 'raylib2d-native-result'
    | 'raylib3d-native-result'
  readonly version: 1
  readonly identity: StudioExecutionIdentity
  readonly sequence: number
  readonly result: TurtleNativeResult
}
export class TurtleNativeProtocolError extends Error {
  constructor() {
    super('A referência desta tartaruga não corresponde à execução atual.')
    this.name = 'TurtleNativeProtocolError'
  }
}
function fail(): never {
  throw new TurtleNativeProtocolError()
}
function seal<T extends object>(value: T): Readonly<T> {
  setPrototype(value, null)
  return freeze(value)
}
function record(value: unknown, expected: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail()
  const keys = fields(value)
  if (keys.length !== expected.length || keys.some((key) => !expected.includes(key))) fail()
  return value as Record<string, unknown>
}
function integer(value: unknown, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > max) fail()
  return value
}
function token(value: unknown) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) fail()
  return value
}
function definition(value: unknown) {
  if (typeof value !== 'string' || !value.length || value.length > 128) fail()
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    if (code < 32 || code === 127) fail()
  }
  return value
}
function tagged(value: unknown, tag: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !own(value, tag)) fail()
  return value as Record<string, unknown>
}
function command(value: unknown, protocol: PythonNativeProtocol): TurtleNativeCommand {
  // Input here came only from JSON.parse, never an author object or accessor.
  const head = tagged(value, 'op')
  if (head.op === 'prepare') {
    record(head, ['op'])
    return seal({ op: 'prepare' })
  }
  if (head.op === 'capture') {
    const data = record(head, ['op', 'source'])
    if (typeof data.source !== 'string') fail()
    try {
      protocol.readSource(data.source)
    } catch {
      fail()
    }
    return seal({ op: 'capture', source: data.source })
  }
  if (head.op === 'refresh') {
    const data = record(head, ['op', 'token', 'source'])
    if (typeof data.source !== 'string') fail()
    try {
      protocol.readSource(data.source)
    } catch {
      fail()
    }
    return seal({ op: 'refresh', token: token(data.token), source: data.source })
  }
  if (head.op === 'bind-player') {
    const data = record(head, ['op', 'token', 'player', 'entityId', 'generation', 'definitionId'])
    return seal({
      op: 'bind-player',
      token: token(data.token),
      player: integer(data.player, MULTIPLAYER_LIMITS_V1.playersPerRoom),
      entityId: integer(data.entityId),
      generation: integer(data.generation),
      definitionId: definition(data.definitionId),
    })
  }
  if (head.op === 'use-controls' || head.op === 'follow-player' || head.op === 'release') {
    const data = record(head, ['op', 'token'])
    return seal({ op: head.op, token: token(data.token) })
  }
  return fail()
}
function envelope(
  raw: unknown,
  expectedIdentity: StudioExecutionIdentity,
  type: string,
  payload: string,
  protocol: PythonNativeProtocol,
) {
  if (typeof raw !== 'string' || raw.length > protocol.wireChars) fail()
  let parsed: unknown
  try {
    parsed = parse(raw)
  } catch {
    fail()
  }
  const data = record(parsed, ['type', 'version', 'identity', 'sequence', payload])
  if (data.type !== type || data.version !== TURTLE_NATIVE_PROTOCOL) fail()
  const source = record(data.identity, identityFields)
  const identity = readPythonExecutionIdentity(source)
  if (!identity || !samePythonExecutionIdentity(identity, expectedIdentity)) fail()
  return { data, identity: seal(identity), sequence: integer(data.sequence, 2 ** 31 - 1) }
}
/** The owner separately admits the physical port and enforces request order and deadlines. */
export function readTurtleNativeRequest(
  raw: unknown,
  expectedIdentity: StudioExecutionIdentity,
  protocol: PythonNativeProtocol = TURTLE_NATIVE,
): TurtleNativeRequest {
  const { data, identity, sequence } = envelope(
    raw,
    expectedIdentity,
    protocol.request,
    'command',
    protocol,
  )
  return seal({
    type: protocol.request as TurtleNativeRequest['type'],
    version: TURTLE_NATIVE_PROTOCOL,
    identity,
    sequence,
    command: command(data.command, protocol),
  })
}
export function readTurtleNativeReply(
  raw: unknown,
  expectedIdentity: StudioExecutionIdentity,
  protocol: PythonNativeProtocol = TURTLE_NATIVE,
): TurtleNativeReply {
  const { data, identity, sequence } = envelope(
    raw,
    expectedIdentity,
    protocol.result,
    'result',
    protocol,
  )
  const result = data.result
  const head = tagged(result, 'ok')
  if (head.ok === true) {
    const body = record(head, ['ok', 'token'])
    return seal({
      type: protocol.result as TurtleNativeReply['type'],
      version: TURTLE_NATIVE_PROTOCOL,
      identity,
      sequence,
      result: seal({ ok: true, token: body.token === null ? null : token(body.token) }),
    })
  }
  if (head.ok === false) {
    const body = record(head, ['ok', 'reason'])
    if (body.reason !== 'invalid' && body.reason !== 'unavailable') fail()
    const result: TurtleNativeResult = { ok: false, reason: body.reason }
    return seal({
      type: protocol.result as TurtleNativeReply['type'],
      version: TURTLE_NATIVE_PROTOCOL,
      identity,
      sequence,
      result: seal(result),
    })
  }
  return fail()
}

/** Snapshot owner data without invoking a serializer, getter or inherited then hook. */
function ownerData(raw: unknown, expected: readonly string[]) {
  const data = record(raw, expected)
  if (ownKeys(data).length !== expected.length) fail()
  const properties = descriptors(data)
  const result: Record<string, unknown> = Object.create(null)
  for (const key of expected) {
    const descriptor = properties[key]
    if (!descriptor?.enumerable || !('value' in descriptor)) fail()
    result[key] = descriptor.value
  }
  return result
}
export function captureTurtleNativeIdentity(raw: StudioExecutionIdentity): StudioExecutionIdentity {
  const identity = readPythonExecutionIdentity(ownerData(raw, identityFields))
  if (!identity) fail()
  return seal(identity)
}
/** Only primitive fields and records returned by the strict reader reach JSON.stringify. */
export function writeTurtleNativeRequest(
  rawCommand: string,
  identity: StudioExecutionIdentity,
  sequence: number,
  protocol: PythonNativeProtocol = TURTLE_NATIVE,
): string {
  const owned = captureTurtleNativeIdentity(identity)
  const header = stringify(owned)
  const raw = `{"type":${stringify(protocol.request)},"version":1,"identity":${header},"sequence":${integer(sequence, 2 ** 31 - 1)},"command":${rawCommand}}`
  return stringify(readTurtleNativeRequest(raw, owned, protocol))
}
export function writeTurtleNativeReply(
  rawResult: TurtleNativeResult,
  identity: StudioExecutionIdentity,
  sequence: number,
  protocol: PythonNativeProtocol = TURTLE_NATIVE,
): string {
  const owned = captureTurtleNativeIdentity(identity)
  const tag = Object.getOwnPropertyDescriptor(rawResult, 'ok')
  if (!tag || !('value' in tag)) fail()
  const data = ownerData(rawResult, tag.value === true ? ['ok', 'token'] : ['ok', 'reason'])
  return stringify(
    readTurtleNativeReply(
      stringify(
        seal({
          type: protocol.result,
          version: TURTLE_NATIVE_PROTOCOL,
          identity: owned,
          sequence,
          result: seal(data),
        }),
      ),
      owned,
      protocol,
    ),
  )
}
