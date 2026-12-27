import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import {
  KEY_RING_ID,
  type KeyRing,
  parseKeyRing,
  type RingKey,
  ringPurposeKey,
} from '@sistemazero/core/multiplayer/key-ring'
import { RoomRefusal } from '../../domain/room-refusal'

/**
 * Bilhete curto de upgrade e prova da borda (MP-20). O serviço EMITE o bilhete na rota
 * `connect` (que só chega pela borda, com JWT + RBAC e a `HostingPolicy`); a borda confere o
 * bilhete e anexa uma prova assinada ligada ao `jti`, à origem permitida e ao instante; o processo
 * dono confere bilhete + prova no upgrade e consome o `jti` uma vez, em transação.
 *
 * O mesmo formato mora em `packages/api-gateway/src/application/multiplayer/upgrade-ticket.ts`
 * (conferido nos dois sentidos por `tests/unit/upgrade-ticket.test.ts`). As chaves saem do anel
 * `MP_SOCKET_TICKET_KEYS` (MP-59, `@sistemazero/core/multiplayer/key-ring`), separadas por
 * finalidade: a primeira assina e todas conferem. Sem o anel, a única chave é a de antes, derivada
 * do `INTERNAL_API_TOKEN` (formato sem `kid`); o token cru não viaja no upgrade. Bilhete e prova
 * usam o relógio de parede (o mesmo da borda), não o relógio da sala.
 *
 * Formato com `kid`: bilhete `kid.payload.assinatura` (mensagem `mp-upgrade-ticket.v2.<kid>.<payload>`)
 * e prova `kid.assinatura` (mensagem `mp-upgrade-proof.v2.<kid>.<jti>.<origem>.<instante>`). Sem
 * `kid` (a chave `legado`): `payload.assinatura` e a prova só com a assinatura, os bytes de antes.
 */
export const UPGRADE_TICKET_AUDIENCE = 'multiplayer-socket'
/** Até 30 s pelo contrato; 15 s para caber na reserva de socket do Colyseus (15 s). */
export const UPGRADE_TICKET_TTL_MS = 15_000
const UPGRADE_TICKET_MAX_TTL_MS = 30_000
/** Idade máxima da prova da borda (a borda assina no instante do upgrade). */
export const UPGRADE_PROOF_MAX_AGE_MS = 10_000
const MAX_TICKET_CHARS = 1024
const CLOCK_SKEW_MS = 5_000

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const OPAQUE_ID = /^[A-Za-z0-9_-]{1,64}$/
const B64URL = /^[A-Za-z0-9_-]+$/
const CLAIM_KEYS = ['aud', 'exp', 'gen', 'iat', 'jti', 'node', 'room', 'sid', 'sub', 'v'] as const

export const UPGRADE_PROOF_HEADERS = Object.freeze({
  ticket: 'x-mp-upgrade-ticket',
  origin: 'x-mp-upgrade-origin',
  at: 'x-mp-upgrade-at',
  proof: 'x-mp-upgrade-proof',
} as const)

export interface UpgradeTicketInput {
  jti: string
  /** O perfil que recebeu a reserva (ocupa o lugar). */
  sub: string
  room: string
  gen: number
  /** O `processId` do Colyseus no caminho do socket. */
  node: string
  /** O `sessionId` da reserva de socket desta pessoa. */
  sid: string
}

export interface UpgradeTicketClaims extends UpgradeTicketInput {
  v: 1
  aud: typeof UPGRADE_TICKET_AUDIENCE
  iat: number
  exp: number
}

const mac = (key: Buffer, message: string) =>
  createHmac('sha256', key).update(message).digest('base64url')

/** O anel do bilhete: o dado, ou (texto) só a chave de antes derivada deste token interno. */
export type TicketKeys = KeyRing | string | null | undefined
const ringOf = (keys: TicketKeys): KeyRing | null =>
  typeof keys === 'string' ? parseKeyRing(undefined, keys) : (keys ?? null)

const ticketMessage = (key: RingKey, payload: string) =>
  key.id === null ? `mp-upgrade-ticket.v1.${payload}` : `mp-upgrade-ticket.v2.${key.id}.${payload}`
const ticketSignature = (key: RingKey, payload: string) =>
  mac(ringPurposeKey(key, 'upgrade-ticket'), ticketMessage(key, payload))
const proofSignature = (key: RingKey, input: { jti: string; origin: string; at: number }) =>
  mac(
    ringPurposeKey(key, 'upgrade-proof'),
    key.id === null
      ? `mp-upgrade-proof.v1.${input.jti}.${input.origin}.${input.at}`
      : `mp-upgrade-proof.v2.${key.id}.${input.jti}.${input.origin}.${input.at}`,
  )

/** Separa `[kid.]resto` do bilhete ou da prova; `null` quando a forma não vale. */
function splitKid(value: string, parts: number): { kid: string | null; rest: string[] } | null {
  const all = value.split('.')
  if (all.length === parts) return { kid: null, rest: all }
  if (all.length !== parts + 1 || !KEY_RING_ID.test(all[0] as string)) return null
  return { kid: all[0] as string, rest: all.slice(1) }
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max

function validInput(value: Record<string, unknown>): boolean {
  return (
    ['jti', 'sub', 'room'].every(
      (field) => typeof value[field] === 'string' && UUID.test(value[field] as string),
    ) &&
    ['node', 'sid'].every(
      (field) => typeof value[field] === 'string' && OPAQUE_ID.test(value[field] as string),
    ) &&
    isInt(value.gen, 1, 4_294_967_295)
  )
}

function parseClaims(raw: unknown): UpgradeTicketClaims | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const keys = Object.keys(value).sort()
  if (keys.length !== CLAIM_KEYS.length || keys.some((key, n) => key !== CLAIM_KEYS[n])) return null
  if (value.v !== 1 || value.aud !== UPGRADE_TICKET_AUDIENCE || !validInput(value)) return null
  if (
    !isInt(value.iat, 0, Number.MAX_SAFE_INTEGER) ||
    !isInt(value.exp, 0, Number.MAX_SAFE_INTEGER)
  )
    return null
  return value as unknown as UpgradeTicketClaims
}

/** Origem exata `https://host[:porta]` (http só em loopback), como a borda confere. */
function isExactOrigin(value: string): boolean {
  try {
    const url = new URL(value)
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    return (
      url.origin === value && (url.protocol === 'https:' || (loopback && url.protocol === 'http:'))
    )
  } catch {
    return false
  }
}

/** O hash do `jti` que o banco guarda (`upgrade_ticket_uses.jti_hash`); o `jti` cru não fica. */
export const jtiHash = (jti: string) => createHash('sha256').update(jti).digest('hex')

export class SocketAdmission {
  readonly #ring: KeyRing | null

  /**
   * `keys`: o anel (MP-59) ou, em texto, o `INTERNAL_API_TOKEN` sozinho (a chave de antes do anel).
   */
  constructor(
    keys: TicketKeys,
    private readonly now: () => number = () => Date.now(),
  ) {
    this.#ring = ringOf(keys)
  }

  /** Bilhete novo (jti próprio) para uma tentativa. Sem chave, não há bilhete. */
  issue(input: UpgradeTicketInput): string {
    const ring = this.#ring
    if (!ring) throw new RoomRefusal('SERVICE_UNAVAILABLE')
    if (!validInput(input as unknown as Record<string, unknown>))
      throw new RoomRefusal('TICKET_INVALID')
    const iat = this.now()
    const claims: UpgradeTicketClaims = {
      v: 1,
      aud: UPGRADE_TICKET_AUDIENCE,
      jti: input.jti,
      sub: input.sub,
      room: input.room,
      gen: input.gen,
      node: input.node,
      sid: input.sid,
      iat,
      exp: iat + UPGRADE_TICKET_TTL_MS,
    }
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
    const key = ring.signer
    const signed = `${payload}.${ticketSignature(key, payload)}`
    return key.id === null ? signed : `${key.id}.${signed}`
  }

  #ticket(ticket: string, ring: KeyRing, now: number): UpgradeTicketClaims | null {
    if (ticket.length > MAX_TICKET_CHARS) return null
    const split = splitKid(ticket, 2)
    if (!split) return null
    const [payload, signature] = split.rest as [string, string]
    if (!B64URL.test(payload) || !B64URL.test(signature)) return null
    const key = ring.find(split.kid)
    if (!key || !sameText(signature, ticketSignature(key, payload))) return null
    let decoded: unknown
    try {
      decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    } catch {
      return null
    }
    const claims = parseClaims(decoded)
    if (!claims || claims.exp <= now) return null
    if (claims.exp <= claims.iat || claims.exp - claims.iat > UPGRADE_TICKET_MAX_TTL_MS) return null
    if (claims.iat > now + CLOCK_SKEW_MS) return null
    return claims
  }

  /** O registro do uso do bilhete, no relógio do bilhete (o prazo já foi conferido por `verify`). */
  use(claims: UpgradeTicketClaims): { jtiHash: string; consumedAt: Date; expiresAt: Date } {
    return {
      jtiHash: jtiHash(claims.jti),
      consumedAt: new Date(Math.min(this.now(), claims.exp - 1)),
      expiresAt: new Date(claims.exp),
    }
  }

  /**
   * Bilhete válido COM a prova da borda para este mesmo `jti`, de uma origem exata e recente.
   * `null` para qualquer defeito (o processo dono não diz qual).
   */
  verify(headers: Headers): UpgradeTicketClaims | null {
    const ring = this.#ring
    if (!ring) return null
    const ticket = headers.get(UPGRADE_PROOF_HEADERS.ticket)
    const origin = headers.get(UPGRADE_PROOF_HEADERS.origin)
    const at = headers.get(UPGRADE_PROOF_HEADERS.at)
    const proof = headers.get(UPGRADE_PROOF_HEADERS.proof)
    if (!ticket || !origin || !at || !proof || !/^\d{1,16}$/.test(at)) return null
    const now = this.now()
    const signedAt = Number(at)
    if (Math.abs(now - signedAt) > UPGRADE_PROOF_MAX_AGE_MS || !isExactOrigin(origin)) return null
    const claims = this.#ticket(ticket, ring, now)
    if (!claims) return null
    // A prova pode vir de outra chave do anel que a do bilhete (a borda e o serviço trocam a chave
    // que assina em momentos diferentes): cada uma é conferida pela própria.
    const split = splitKid(proof, 1)
    const key = split ? ring.find(split.kid) : null
    if (!split || !key) return null
    const expected = proofSignature(key, { jti: claims.jti, origin, at: signedAt })
    return sameText(split.rest[0] as string, expected) ? claims : null
  }
}
