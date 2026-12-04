import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  decodeActionValues,
  MULTIPLAYER_LIMITS_V1 as limits,
  multiplayerActionChannel,
  type PlayerSlot,
  parsePlayerInput,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import { confirmedProjection } from '../prediction/reconcile'
import { sealBridgeRecord } from './intrinsics'

export const BRIDGE_HEADER_BYTES = 30
export const BRIDGE_CONTROL_BYTES = limits.maxControlEnvelopeBytes
export const BRIDGE_STATE_BYTES = limits.maxCheckpointBytes + BRIDGE_HEADER_BYTES
// v2 distinguishes releasing a document from voluntarily leaving its room participation.
export const BRIDGE_WIRE_VERSION = 2
const MAGIC = [0x53, 0x5a, 0x4d, 0x50] as const
const HASH = /^[a-f0-9]{64}$/
const NONCE = /^[a-f0-9]{32}$/
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

export class BridgeProtocolError extends Error {
  readonly code = 'PROTOCOL_MISMATCH'
  constructor() {
    super('O canal desta execução não está disponível.')
    this.name = 'BridgeProtocolError'
  }
}

export interface BridgeContext {
  readonly nonce: string
  readonly simulationId: string
  readonly processGeneration: number
  readonly playerSlot: PlayerSlot
  readonly seatEpoch: number
  readonly rulesHash: string
  readonly kernelHash: string
}
export interface BridgeIntent {
  readonly action: string
  readonly values: readonly number[]
}
export const BRIDGE_CLOSE_REASONS = [
  'disposed',
  'replaced',
  'protocol',
  'transport',
  'left',
  'access-ended',
  'parent',
  'moderation',
  'runtime-budget',
] as const
export type BridgeCloseReason = (typeof BRIDGE_CLOSE_REASONS)[number]
export const BRIDGE_RELEASE_REASONS = [
  'disposed',
  'protocol',
  'transport',
  'runtime-budget',
] as const
export type BridgeReleaseReason = (typeof BRIDGE_RELEASE_REASONS)[number]
export type BridgePacket = { readonly sequence: number } & (
  | { readonly type: 'input' | 'action'; readonly body: BridgeIntent }
  | { readonly type: 'leave'; readonly body: null }
  // Internal lifecycle control, never a fifth verb on the author's capability.
  | { readonly type: 'release'; readonly body: { readonly reason: BridgeReleaseReason } }
  | { readonly type: 'state-ack'; readonly body: { readonly stateSequence: number } }
  | { readonly type: 'state'; readonly body: ConfirmedSnapshot }
  | { readonly type: 'closed'; readonly body: { readonly reason: BridgeCloseReason } }
  // Forwarding is not an authoritative acceptance or a durable game result.
  | {
      readonly type: 'ack'
      readonly body: { readonly requestSequence: number; readonly forwarded: boolean }
    }
)
type PacketType = BridgePacket['type']
const TYPES: readonly PacketType[] = [
  'input',
  'action',
  'leave',
  'state',
  'closed',
  'ack',
  'state-ack',
  'release',
]
const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const exact = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
const uint = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= limits.maxUint32
const slot = (value: unknown): value is PlayerSlot =>
  value === 1 || value === 2 || value === 3 || value === 4

/** Capture identity only. This is never admission or an execution licence. */
export function captureBridgeContext(raw: unknown): BridgeContext {
  if (
    !object(raw) ||
    !exact(raw, [
      'nonce',
      'simulationId',
      'processGeneration',
      'playerSlot',
      'seatEpoch',
      'rulesHash',
      'kernelHash',
    ])
  )
    throw new BridgeProtocolError()
  const { nonce, simulationId, processGeneration, playerSlot, seatEpoch, rulesHash, kernelHash } =
    raw
  if (
    typeof nonce !== 'string' ||
    !NONCE.test(nonce) ||
    typeof simulationId !== 'string' ||
    !IdentityUuidSchema.safeParse(simulationId).success ||
    !uint(processGeneration) ||
    !slot(playerSlot) ||
    !uint(seatEpoch) ||
    typeof rulesHash !== 'string' ||
    !HASH.test(rulesHash) ||
    typeof kernelHash !== 'string' ||
    !HASH.test(kernelHash)
  )
    throw new BridgeProtocolError()
  return Object.freeze({
    nonce,
    simulationId,
    processGeneration,
    playerSlot,
    seatEpoch,
    rulesHash,
    kernelHash,
  })
}

function intentOf(raw: unknown): BridgeIntent {
  if (!object(raw) || !exact(raw, ['action', 'values'])) throw new BridgeProtocolError()
  // Reuse the wire's exact action/value validation. Sequence and time are assigned by the host.
  const parsed = parsePlayerInput({ action: raw.action, values: raw.values, seq: 0, tick: 0 })
  if (!parsed.ok) throw new BridgeProtocolError()
  return { action: parsed.value.action, values: parsed.value.values }
}

export interface BridgeCodec {
  readonly context: BridgeContext
  /** Signature and delivery only; role, turn, conditions and rights remain authoritative checks. */
  matchesIntent(type: 'input' | 'action', intent: unknown): boolean
  captureState(value: unknown): ConfirmedSnapshot
  encode(packet: BridgePacket): Uint8Array
  decode(bytes: unknown): BridgePacket
}
export type BridgeSide = 'host' | 'sandbox'

/**
 * Private execution boundary, not an admission or licence. The caller must own the admitted
 * recipient and the approved rules. No ticket, URL, account or payer crosses this channel.
 */
export async function createBridgeCodec(
  rawContext: unknown,
  rawRules: unknown,
  side: BridgeSide,
): Promise<BridgeCodec> {
  return captureBridgeCodec(rawContext, rawRules, side)
}

/** Prepare before author scripts, without weakening rule-digest or recipient validation. */
export function captureBridgeCodec(
  rawContext: unknown,
  rawRules: unknown,
  side: BridgeSide,
): BridgeCodec {
  if (side !== 'host' && side !== 'sandbox') throw new BridgeProtocolError()
  const context = captureBridgeContext(rawContext)
  const checked = validateRules(rawRules)
  if (!checked.ok) throw new BridgeProtocolError()
  const rules = checked.value
  const hash = sha256Hex(canonicalRulesBytes(rules))
  if (hash !== context.rulesHash) throw new BridgeProtocolError()
  const nonce = Uint8Array.from(context.nonce.match(/../g) ?? [], (byte) =>
    Number.parseInt(byte, 16),
  )
  const fromSandbox = (type: PacketType) =>
    type === 'input' ||
    type === 'action' ||
    type === 'leave' ||
    type === 'state-ack' ||
    type === 'release'
  const sends = (type: PacketType) => (side === 'sandbox' ? fromSandbox(type) : !fromSandbox(type))

  function stateOf(body: unknown): ConfirmedSnapshot {
    let snapshot: ConfirmedSnapshot
    try {
      snapshot = confirmedProjection(body, rules)
    } catch {
      throw new BridgeProtocolError()
    }
    if (
      snapshot.simulationId !== context.simulationId ||
      snapshot.processGeneration !== context.processGeneration ||
      snapshot.rulesHash !== context.rulesHash ||
      snapshot.kernelHash !== context.kernelHash ||
      snapshot.privateState.playerSlot !== context.playerSlot ||
      snapshot.privateState.seatEpoch !== context.seatEpoch
    )
      throw new BridgeProtocolError()
    return snapshot
  }

  function packetOf(type: PacketType, sequence: unknown, body: unknown): BridgePacket {
    if (!uint(sequence)) throw new BridgeProtocolError()
    switch (type) {
      case 'input':
      case 'action':
        return { type, sequence, body: intentOf(body) }
      case 'leave':
        if (body !== null) throw new BridgeProtocolError()
        return { type, sequence, body: null }
      case 'release': {
        if (!object(body) || !exact(body, ['reason'])) throw new BridgeProtocolError()
        const reason = BRIDGE_RELEASE_REASONS.find((reason) => reason === body.reason)
        if (!reason) throw new BridgeProtocolError()
        return { type, sequence, body: { reason } }
      }
      case 'state-ack':
        if (!object(body) || !exact(body, ['stateSequence']) || !uint(body.stateSequence))
          throw new BridgeProtocolError()
        return { type, sequence, body: { stateSequence: body.stateSequence } }
      case 'ack': {
        if (
          !object(body) ||
          !exact(body, ['requestSequence', 'forwarded']) ||
          !uint(body.requestSequence) ||
          typeof body.forwarded !== 'boolean'
        )
          throw new BridgeProtocolError()
        return {
          type,
          sequence,
          body: { requestSequence: body.requestSequence, forwarded: body.forwarded },
        }
      }
      case 'closed': {
        if (!object(body) || !exact(body, ['reason'])) throw new BridgeProtocolError()
        const reason = BRIDGE_CLOSE_REASONS.find((reason) => reason === body.reason)
        if (!reason) throw new BridgeProtocolError()
        return { type, sequence, body: { reason } }
      }
      case 'state':
        return { type, sequence, body: stateOf(body) }
      default:
        throw new BridgeProtocolError()
    }
  }

  return sealBridgeRecord<BridgeCodec>({
    context,
    captureState: stateOf,
    matchesIntent(type, raw) {
      let intent: BridgeIntent
      try {
        intent = intentOf(raw)
      } catch {
        return false
      }
      const action = rules.actions.find((action) => action.id === intent.action)
      if (!action) return false
      const channel = multiplayerActionChannel(action)
      return (
        channel !== null &&
        (type === 'action' || channel === 'movement') &&
        decodeActionValues(action.arguments, intent.values).ok
      )
    },
    encode(packet) {
      if (!TYPES.includes(packet.type) || !sends(packet.type)) throw new BridgeProtocolError()
      const checked = packetOf(packet.type, packet.sequence, packet.body)
      const type = TYPES.indexOf(checked.type)
      if (type < 0) throw new BridgeProtocolError()
      const body = encoder.encode(JSON.stringify(checked.body))
      const maximum = checked.type === 'state' ? BRIDGE_STATE_BYTES : BRIDGE_CONTROL_BYTES
      if (body.byteLength + BRIDGE_HEADER_BYTES > maximum) throw new BridgeProtocolError()
      const bytes = new Uint8Array(BRIDGE_HEADER_BYTES + body.byteLength)
      bytes.set(MAGIC)
      bytes[4] = BRIDGE_WIRE_VERSION
      bytes[5] = type + 1
      bytes.set(nonce, 6)
      const header = new DataView(bytes.buffer)
      header.setUint32(22, checked.sequence, true)
      header.setUint32(26, body.byteLength, true)
      bytes.set(body, BRIDGE_HEADER_BYTES)
      return bytes
    },
    decode(raw) {
      // Structured-clone messages use this realm's typed arrays. Shared memory is never accepted.
      if (
        !(raw instanceof Uint8Array) ||
        !(raw.buffer instanceof ArrayBuffer) ||
        raw.byteLength < BRIDGE_HEADER_BYTES ||
        raw.byteLength > BRIDGE_STATE_BYTES
      )
        throw new BridgeProtocolError()
      const type = TYPES[(raw[5] ?? 0) - 1]
      if (
        !type ||
        sends(type) ||
        MAGIC.some((byte, index) => raw[index] !== byte) ||
        raw[4] !== BRIDGE_WIRE_VERSION ||
        nonce.some((byte, index) => raw[index + 6] !== byte) ||
        (type !== 'state' && raw.byteLength > BRIDGE_CONTROL_BYTES)
      )
        throw new BridgeProtocolError()
      const bytes = raw.slice()
      const header = new DataView(bytes.buffer)
      if (header.getUint32(26, true) !== bytes.byteLength - BRIDGE_HEADER_BYTES)
        throw new BridgeProtocolError()
      let body: unknown
      try {
        body = JSON.parse(decoder.decode(bytes.subarray(BRIDGE_HEADER_BYTES)))
      } catch {
        throw new BridgeProtocolError()
      }
      return packetOf(type, header.getUint32(22, true), body)
    },
  })
}
