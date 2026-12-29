import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

/**
 * A conferência do mapa do Mundo 3D assinado pelo studio-runtime (23/12/2026; desenho em
 * `docs/qa/multiplayer/mundo3d-online-studio-runtime.md`). O formato assinado é o de
 * `studio-runtime/src/world3d-map.ts`; o contrato entre os dois é travado em
 * `tests/unit/world3d-map.test.ts`, que assina com o código real do runtime.
 *
 * Do segredo próprio (`MP_WORLD_MAP_SECRET`, o `MULTIPLAYER_WORLD_MAP_SECRET` do Worker) saem duas
 * chaves por HMAC com rótulos diferentes: o token do pedido (viaja) e a chave da assinatura (não
 * viaja).
 */
const LABELS = Object.freeze({
  request: 'sz-mp-world3d-map/request/v1',
  signature: 'sz-mp-world3d-map/signature/v1',
  message: 'sz-mp-world3d-map/v1',
})
/** O relógio do runtime pode estar um pouco à frente. */
const CLOCK_SKEW_MS = 30_000
/** O runtime assina por 10 minutos; mais que isso não é deste runtime. */
const MAX_VALIDITY_MS = 15 * 60_000
const HEX64 = /^[0-9a-f]{64}$/
const NONCE = /^[0-9a-f]{32}$/
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

export function world3dMapRequestToken(secret: string): string {
  return createHmac('sha256', secret).update(LABELS.request).digest('hex')
}

function signatureKey(secret: string): Buffer {
  return createHmac('sha256', secret).update(LABELS.signature).digest()
}

export interface World3dMapExpectation {
  readonly projectHash: string
  readonly documentSha256: string
  readonly nonce: string
}

export type World3dMapVerification =
  | { readonly ok: true; readonly map: unknown; readonly expiresAt: Date }
  | {
      readonly ok: false
      readonly reason:
        | 'shape'
        | 'signature'
        | 'tampered'
        | 'project'
        | 'document'
        | 'nonce'
        | 'expired'
        | 'future'
    }

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const sameHex = (left: string, right: string) =>
  left.length === right.length &&
  timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'))

/**
 * A resposta do runtime vira mapa só se: a forma é a do envelope v1, a assinatura confere (em tempo
 * constante), o texto do mapa é o assinado, o projeto, o documento e o `nonce` são os deste pedido,
 * e o mapa está na validade. Só então o JSON do mapa é lido.
 */
export function verifySignedWorld3dMap(
  secret: string,
  response: unknown,
  expected: World3dMapExpectation,
  now: Date,
): World3dMapVerification {
  if (!record(response) || response.ok !== true || !record(response.envelope))
    return { ok: false, reason: 'shape' }
  const { envelope, map, signature } = response
  const fields = ['projectHash', 'documentSha256', 'nonce', 'issuedAt', 'expiresAt', 'mapSha256']
  if (
    envelope.version !== 1 ||
    Object.keys(envelope).length !== fields.length + 1 ||
    typeof map !== 'string' ||
    typeof signature !== 'string' ||
    !HEX64.test(signature) ||
    !fields.every((field) => typeof envelope[field] === 'string') ||
    !HEX64.test(envelope.projectHash as string) ||
    !HEX64.test(envelope.documentSha256 as string) ||
    !NONCE.test(envelope.nonce as string) ||
    !HEX64.test(envelope.mapSha256 as string) ||
    !ISO.test(envelope.issuedAt as string) ||
    !ISO.test(envelope.expiresAt as string)
  )
    return { ok: false, reason: 'shape' }
  const message = [
    LABELS.message,
    envelope.projectHash,
    envelope.documentSha256,
    envelope.nonce,
    envelope.issuedAt,
    envelope.expiresAt,
    envelope.mapSha256,
  ].join('\n')
  const computed = createHmac('sha256', signatureKey(secret)).update(message).digest('hex')
  if (!sameHex(computed, signature)) return { ok: false, reason: 'signature' }
  if (
    !sameHex(createHash('sha256').update(map, 'utf8').digest('hex'), envelope.mapSha256 as string)
  )
    return { ok: false, reason: 'tampered' }
  if (envelope.projectHash !== expected.projectHash) return { ok: false, reason: 'project' }
  if (envelope.documentSha256 !== expected.documentSha256) return { ok: false, reason: 'document' }
  if (envelope.nonce !== expected.nonce) return { ok: false, reason: 'nonce' }
  const issuedAt = Date.parse(envelope.issuedAt as string)
  const expiresAt = Date.parse(envelope.expiresAt as string)
  if (issuedAt > now.getTime() + CLOCK_SKEW_MS) return { ok: false, reason: 'future' }
  if (expiresAt <= now.getTime() || expiresAt <= issuedAt || expiresAt - issuedAt > MAX_VALIDITY_MS)
    return { ok: false, reason: 'expired' }
  let parsed: unknown
  try {
    parsed = JSON.parse(map)
  } catch {
    return { ok: false, reason: 'shape' }
  }
  if (!record(parsed)) return { ok: false, reason: 'shape' }
  return { ok: true, map: parsed, expiresAt: new Date(expiresAt) }
}
