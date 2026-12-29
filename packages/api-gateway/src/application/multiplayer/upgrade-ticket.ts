import { createHmac, timingSafeEqual } from 'node:crypto'
import {
  KEY_RING_ID,
  type KeyRing,
  parseKeyRing,
  type RingKey,
  ringPurposeKey,
} from '@sistemazero/core/multiplayer/key-ring'

/**
 * Bilhete curto de upgrade do Multiplayer (MP-20). Quem emite é o serviço de salas, no
 * `POST /v1/rooms/:id/connect` (rota JWT + RBAC da borda); a borda só confere a assinatura e as
 * claims e repassa uma prova interna ligada a este upgrade. Quem CONSOME o `jti` (uma vez, em
 * transação) é só o processo dono da sala. O mesmo formato mora em
 * `packages/multiplayer/src/infrastructure/socket/upgrade-ticket.ts`, conferido nos dois sentidos
 * por `packages/multiplayer/tests/unit/upgrade-ticket.test.ts`.
 *
 * Formato: `base64url(JSON das claims) + '.' + base64url(HMAC-SHA256(chave, 'mp-upgrade-ticket.v1.' + parte1))`.
 * MP-59: as chaves saem do anel `MULTIPLAYER_SOCKET_TICKET_KEYS` (o mesmo valor do
 * `MP_SOCKET_TICKET_KEYS` do serviço; `@sistemazero/core/multiplayer/key-ring`), separadas por
 * finalidade: a primeira assina a prova e todas conferem. Com `kid`, o bilhete é
 * `kid.payload.assinatura` (mensagem `mp-upgrade-ticket.v2.<kid>.<payload>`) e a prova
 * `kid.assinatura`. Sem o anel, a única chave é a de antes, derivada do `INTERNAL_API_TOKEN` do
 * serviço, no formato sem `kid`.
 */
export const UPGRADE_TICKET_AUDIENCE = 'multiplayer-socket'
/** Prazo máximo de um bilhete (contrato: 30 s, uso único). */
export const UPGRADE_TICKET_MAX_TTL_MS = 30_000
const MAX_TICKET_CHARS = 1024
const CLOCK_SKEW_MS = 5_000

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** `processId` e `sessionId` do Colyseus: opacos, curtos, sem nada que vire endereço. */
export const OPAQUE_ID = /^[A-Za-z0-9_-]{1,64}$/
const CLAIM_KEYS = ['aud', 'exp', 'gen', 'iat', 'jti', 'node', 'room', 'sid', 'sub', 'v'] as const

export interface UpgradeTicketClaims {
  readonly v: 1
  readonly aud: typeof UPGRADE_TICKET_AUDIENCE
  readonly jti: string
  /** O perfil que ocupa o lugar (quem recebeu a reserva). */
  readonly sub: string
  readonly room: string
  readonly gen: number
  /** O `processId` do Colyseus no caminho do socket. */
  readonly node: string
  /** O `sessionId` da reserva de socket desta pessoa. Nunca vem da query do cliente. */
  readonly sid: string
  readonly iat: number
  readonly exp: number
}

/** Os cabeçalhos que só a borda põe no upgrade para o processo dono. */
export const UPGRADE_PROOF_HEADERS = Object.freeze({
  ticket: 'x-mp-upgrade-ticket',
  origin: 'x-mp-upgrade-origin',
  at: 'x-mp-upgrade-at',
  proof: 'x-mp-upgrade-proof',
} as const)

const mac = (key: Buffer, message: string) =>
  createHmac('sha256', key).update(message).digest('base64url')

/** O anel do bilhete: o dado, ou (texto) só a chave de antes derivada deste token interno. */
export type TicketKeys = KeyRing | string
const ringOf = (keys: TicketKeys): KeyRing | null =>
  typeof keys === 'string' ? parseKeyRing(undefined, keys) : keys

const ticketSignature = (key: RingKey, payload: string) =>
  mac(
    ringPurposeKey(key, 'upgrade-ticket'),
    key.id === null
      ? `mp-upgrade-ticket.v1.${payload}`
      : `mp-upgrade-ticket.v2.${key.id}.${payload}`,
  )

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max

function parseClaims(raw: unknown): UpgradeTicketClaims | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const keys = Object.keys(value).sort()
  if (keys.length !== CLAIM_KEYS.length || keys.some((key, n) => key !== CLAIM_KEYS[n])) return null
  if (value.v !== 1 || value.aud !== UPGRADE_TICKET_AUDIENCE) return null
  for (const field of ['jti', 'sub', 'room'] as const)
    if (typeof value[field] !== 'string' || !UUID.test(value[field] as string)) return null
  for (const field of ['node', 'sid'] as const)
    if (typeof value[field] !== 'string' || !OPAQUE_ID.test(value[field] as string)) return null
  if (!isInt(value.gen, 1, 4_294_967_295)) return null
  if (
    !isInt(value.iat, 0, Number.MAX_SAFE_INTEGER) ||
    !isInt(value.exp, 0, Number.MAX_SAFE_INTEGER)
  )
    return null
  return value as unknown as UpgradeTicketClaims
}

/**
 * Confere assinatura, formato estrito e prazos. `null` para qualquer defeito: a borda não diz qual
 * (resposta única `TICKET_INVALID`).
 */
export function verifyUpgradeTicket(
  ticket: string,
  keys: TicketKeys,
  now: number,
): UpgradeTicketClaims | null {
  if (ticket.length > MAX_TICKET_CHARS) return null
  const ring = ringOf(keys)
  if (!ring) return null
  const parts = ticket.split('.')
  const kid = parts.length === 3 ? (parts.shift() as string) : null
  if (parts.length !== 2 || (kid !== null && !KEY_RING_ID.test(kid))) return null
  const [payload, signature] = parts as [string, string]
  if (!/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]+$/.test(signature)) return null
  const key = ring.find(kid)
  if (!key || !sameText(signature, ticketSignature(key, payload))) return null
  let decoded: unknown
  try {
    decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return null
  }
  const claims = parseClaims(decoded)
  if (!claims) return null
  if (claims.exp <= now) return null
  if (claims.exp <= claims.iat || claims.exp - claims.iat > UPGRADE_TICKET_MAX_TTL_MS) return null
  if (claims.iat > now + CLOCK_SKEW_MS) return null
  return claims
}

/**
 * A prova interna que a borda anexa ao upgrade: liga o `jti` conferido, a origem permitida e o
 * instante a uma chave que só a borda e o serviço têm. O token interno em si não viaja no upgrade.
 */
export function signUpgradeProof(
  input: { jti: string; origin: string; at: number },
  keys: TicketKeys,
): string {
  const ring = ringOf(keys)
  if (!ring) throw new Error('Sem chave para a prova do upgrade.')
  const key = ring.signer
  if (key.id === null)
    return mac(
      ringPurposeKey(key, 'upgrade-proof'),
      `mp-upgrade-proof.v1.${input.jti}.${input.origin}.${input.at}`,
    )
  const signature = mac(
    ringPurposeKey(key, 'upgrade-proof'),
    `mp-upgrade-proof.v2.${key.id}.${input.jti}.${input.origin}.${input.at}`,
  )
  return `${key.id}.${signature}`
}
