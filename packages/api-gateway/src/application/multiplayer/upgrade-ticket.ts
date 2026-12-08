import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Bilhete curto de upgrade do Multiplayer (MP-20). Quem emite é o serviço de salas, no
 * `POST /v1/rooms/:id/connect` (rota JWT + RBAC da borda); a borda só confere a assinatura e as
 * claims e repassa uma prova interna ligada a este upgrade. Quem CONSOME o `jti` (uma vez, em
 * transação) é só o processo dono da sala. O mesmo formato mora em
 * `packages/multiplayer/src/infrastructure/socket/upgrade-ticket.ts`, conferido nos dois sentidos
 * por `packages/multiplayer/tests/unit/upgrade-ticket.test.ts`.
 *
 * Formato: `base64url(JSON das claims) + '.' + base64url(HMAC-SHA256(chave, 'mp-upgrade-ticket.v1.' + parte1))`.
 * As chaves derivam do `INTERNAL_API_TOKEN` do serviço, separadas por finalidade.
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

const keyFor = (internalToken: string, purpose: 'upgrade-ticket' | 'upgrade-proof') =>
  createHmac('sha256', internalToken).update(`sistemazero/multiplayer/${purpose}/v1`).digest()

const mac = (key: Buffer, message: string) =>
  createHmac('sha256', key).update(message).digest('base64url')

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
  internalToken: string,
  now: number,
): UpgradeTicketClaims | null {
  if (ticket.length > MAX_TICKET_CHARS) return null
  const parts = ticket.split('.')
  if (parts.length !== 2) return null
  const [payload, signature] = parts as [string, string]
  if (!/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]+$/.test(signature)) return null
  const expected = mac(keyFor(internalToken, 'upgrade-ticket'), `mp-upgrade-ticket.v1.${payload}`)
  if (!sameText(signature, expected)) return null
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
  internalToken: string,
): string {
  return mac(
    keyFor(internalToken, 'upgrade-proof'),
    `mp-upgrade-proof.v1.${input.jti}.${input.origin}.${input.at}`,
  )
}
