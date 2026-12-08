import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { RoomRefusal } from '../../domain/room-refusal'

/**
 * Bilhete curto de upgrade e prova da borda (MP-20). O serviço EMITE o bilhete na rota
 * `connect` (que só chega pela borda, com JWT + RBAC e a `HostingPolicy`); a borda confere o
 * bilhete e anexa uma prova assinada ligada ao `jti`, à origem permitida e ao instante; o processo
 * dono confere bilhete + prova no upgrade e consome o `jti` uma vez, em transação.
 *
 * O mesmo formato mora em `packages/api-gateway/src/application/multiplayer/upgrade-ticket.ts`
 * (conferido nos dois sentidos por `tests/unit/upgrade-ticket.test.ts`). As chaves derivam do
 * `INTERNAL_API_TOKEN`, separadas por finalidade; o token cru não viaja no upgrade. Bilhete e prova
 * usam o relógio de parede (o mesmo da borda), não o relógio da sala.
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

const keyFor = (token: string, purpose: 'upgrade-ticket' | 'upgrade-proof') =>
  createHmac('sha256', token).update(`sistemazero/multiplayer/${purpose}/v1`).digest()
const mac = (key: Buffer, message: string) =>
  createHmac('sha256', key).update(message).digest('base64url')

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
  constructor(
    private readonly internalToken: string | undefined,
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** Bilhete novo (jti próprio) para uma tentativa. Sem token interno, não há bilhete. */
  issue(input: UpgradeTicketInput): string {
    if (!this.internalToken) throw new RoomRefusal('SERVICE_UNAVAILABLE')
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
    const signature = mac(
      keyFor(this.internalToken, 'upgrade-ticket'),
      `mp-upgrade-ticket.v1.${payload}`,
    )
    return `${payload}.${signature}`
  }

  #ticket(ticket: string, token: string, now: number): UpgradeTicketClaims | null {
    if (ticket.length > MAX_TICKET_CHARS) return null
    const parts = ticket.split('.')
    if (parts.length !== 2) return null
    const [payload, signature] = parts as [string, string]
    if (!B64URL.test(payload) || !B64URL.test(signature)) return null
    if (
      !sameText(signature, mac(keyFor(token, 'upgrade-ticket'), `mp-upgrade-ticket.v1.${payload}`))
    )
      return null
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
    const token = this.internalToken
    if (!token) return null
    const ticket = headers.get(UPGRADE_PROOF_HEADERS.ticket)
    const origin = headers.get(UPGRADE_PROOF_HEADERS.origin)
    const at = headers.get(UPGRADE_PROOF_HEADERS.at)
    const proof = headers.get(UPGRADE_PROOF_HEADERS.proof)
    if (!ticket || !origin || !at || !proof || !/^\d{1,16}$/.test(at)) return null
    const now = this.now()
    const signedAt = Number(at)
    if (Math.abs(now - signedAt) > UPGRADE_PROOF_MAX_AGE_MS || !isExactOrigin(origin)) return null
    const claims = this.#ticket(ticket, token, now)
    if (!claims) return null
    const expected = mac(
      keyFor(token, 'upgrade-proof'),
      `mp-upgrade-proof.v1.${claims.jti}.${origin}.${signedAt}`,
    )
    return sameText(proof, expected) ? claims : null
  }
}
