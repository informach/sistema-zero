/**
 * `POST /v1/multiplayer/world-3d-map` (23/12/2026): a foto do mundo do Mundo 3D para a sala online.
 *
 * O serviço de salas não roda o código da criança. Ele manda o documento da foto, o mesmo do
 * laboratório (`studio/.../multiplayer/world3dCapture.ts`), com um `nonce` sorteado. Aqui o
 * documento roda no contêiner 3D, sem internet (`runtime/world3d-map.mjs`), e o mapa volta
 * ASSINADO: o serviço confere a assinatura, o projeto, o documento, o `nonce` e a validade antes
 * de publicar as regras (desenho: `docs/qa/multiplayer/mundo3d-online-studio-runtime.md`).
 *
 * O segredo é próprio (`MULTIPLAYER_WORLD_MAP_SECRET`), nunca o `INTERNAL_TOKEN` do Members. Dele
 * saem o token do pedido e a chave da assinatura, por HMAC com rótulos diferentes: o token viaja,
 * a chave não.
 */

export const WORLD3D_MAP_ROUTE = '/v1/multiplayer/world-3d-map'

export const WORLD3D_MAP_LIMITS = Object.freeze({
  maxRequestBytes: 12_000_000,
  /** O mesmo teto do documento clássico do `/v1/check` (materiais em base64). */
  maxDocumentChars: 11_000_000,
  /** O pedido inteiro, contado do começo (contêiner, Chromium e o mundo montando). */
  totalBudgetMs: 90_000,
  /** O processo do driver no contêiner. */
  runTimeoutMs: 75_000,
  /** Menos que isso não monta mundo nenhum: é falha do executor. */
  minRunMs: 20_000,
  /** O mundo tem o mesmo prazo da foto do laboratório (`LAB_PREVIEW_READY_DEADLINE_MS`). */
  worldReadyMs: 60_000,
  /** 50 mil colisores e 65 x 65 alturas cabem com folga. */
  maxMapBytes: 4 * 1024 * 1024,
  /** Quanto tempo o mapa assinado vale. */
  validityMs: 10 * 60_000,
})

export const WORLD3D_MAP_LABELS = Object.freeze({
  request: 'sz-mp-world3d-map/request/v1',
  signature: 'sz-mp-world3d-map/signature/v1',
  message: 'sz-mp-world3d-map/v1',
})

const HEX64 = /^[0-9a-f]{64}$/
const NONCE = /^[0-9a-f]{32}$/
const REQUEST_ID = /^[a-z0-9][a-z0-9-]{15,95}$/
const encoder = new TextEncoder()

export class World3dMapRequestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'World3dMapRequestError'
  }
}

async function hmac(key: Uint8Array, message: string): Promise<Uint8Array> {
  const imported = await crypto.subtle.importKey(
    'raw',
    key as Uint8Array<ArrayBuffer>,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return new Uint8Array(await crypto.subtle.sign('HMAC', imported, encoder.encode(message)))
}

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

export async function sha256Hex(text: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))))
}

/** O token do pedido: o serviço de salas manda; quem o intercepta não consegue assinar. */
export async function world3dMapRequestToken(secret: string): Promise<string> {
  return hex(await hmac(encoder.encode(secret), WORLD3D_MAP_LABELS.request))
}

export interface World3dMapEnvelope {
  readonly version: 1
  readonly projectHash: string
  readonly documentSha256: string
  readonly nonce: string
  readonly issuedAt: string
  readonly expiresAt: string
  readonly mapSha256: string
}

/** As linhas assinadas, nesta ordem. */
export function world3dMapSignedMessage(envelope: World3dMapEnvelope): string {
  return [
    WORLD3D_MAP_LABELS.message,
    envelope.projectHash,
    envelope.documentSha256,
    envelope.nonce,
    envelope.issuedAt,
    envelope.expiresAt,
    envelope.mapSha256,
  ].join('\n')
}

export interface SignedWorld3dMap {
  readonly ok: true
  readonly envelope: World3dMapEnvelope
  /** O JSON do mapa como TEXTO: são estes bytes que o `mapSha256` cobre. */
  readonly map: string
  readonly signature: string
}

export async function signWorld3dMap(
  secret: string,
  input: {
    readonly projectHash: string
    readonly documentSha256: string
    readonly nonce: string
    readonly map: string
    readonly now: Date
  },
): Promise<SignedWorld3dMap> {
  const envelope: World3dMapEnvelope = {
    version: 1,
    projectHash: input.projectHash,
    documentSha256: input.documentSha256,
    nonce: input.nonce,
    issuedAt: input.now.toISOString(),
    expiresAt: new Date(input.now.getTime() + WORLD3D_MAP_LIMITS.validityMs).toISOString(),
    mapSha256: await sha256Hex(input.map),
  }
  const key = await hmac(encoder.encode(secret), WORLD3D_MAP_LABELS.signature)
  const signature = hex(await hmac(key, world3dMapSignedMessage(envelope)))
  return { ok: true, envelope, map: input.map, signature }
}

export interface World3dMapRequest {
  readonly requestId: string
  readonly projectHash: string
  readonly nonce: string
  readonly document: string
}

export function parseWorld3dMapRequest(value: unknown): World3dMapRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new World3dMapRequestError('Pedido da foto do mundo inválido.')
  const { requestId, projectHash, nonce, document, ...rest } = value as Record<string, unknown>
  if (Object.keys(rest).length) throw new World3dMapRequestError('Campo desconhecido no pedido.')
  if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId))
    throw new World3dMapRequestError('Identificador do pedido inválido.')
  if (typeof projectHash !== 'string' || !HEX64.test(projectHash))
    throw new World3dMapRequestError('Hash do projeto inválido.')
  if (typeof nonce !== 'string' || !NONCE.test(nonce))
    throw new World3dMapRequestError('Nonce inválido.')
  if (
    typeof document !== 'string' ||
    document.length === 0 ||
    document.length > WORLD3D_MAP_LIMITS.maxDocumentChars
  )
    throw new World3dMapRequestError('Documento da foto inválido.')
  // O script confiável da foto leva o nonce: sem ele, a página nunca entregaria a porta.
  if (!document.includes(JSON.stringify(nonce)))
    throw new World3dMapRequestError('O documento não é da foto deste pedido.')
  return { requestId, projectHash, nonce, document }
}

export type World3dMapRefusal = 'WORLD_WEBGL' | 'WORLD_ENGINE' | 'WORLD_PENDING'

/**
 * O relatório do driver (`world3d-result.json`). O mapa volta como texto, com teto; a forma
 * inteira é conferida pelo serviço de salas (`withWorld3dMap`) depois da assinatura.
 */
export function readWorld3dMapReport(
  text: string,
):
  | { readonly ok: true; readonly map: string }
  | { readonly ok: false; readonly code: World3dMapRefusal }
  | null {
  if (text.length > WORLD3D_MAP_LIMITS.maxMapBytes + 1_024) return null
  let report: unknown
  try {
    report = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof report !== 'object' || report === null) return null
  const { ok, map, code } = report as { ok?: unknown; map?: unknown; code?: unknown }
  if (ok === true) {
    if (typeof map !== 'object' || map === null || Array.isArray(map)) return null
    const serialized = JSON.stringify(map)
    if (encoder.encode(serialized).byteLength > WORLD3D_MAP_LIMITS.maxMapBytes) return null
    return { ok: true, map: serialized }
  }
  if (ok === false) {
    if (code === 'webgl') return { ok: false, code: 'WORLD_WEBGL' }
    if (code === 'engine') return { ok: false, code: 'WORLD_ENGINE' }
    if (code === 'pending') return { ok: false, code: 'WORLD_PENDING' }
  }
  return null
}

const WORLD_MESSAGES: Record<World3dMapRefusal, string> = {
  WORLD_WEBGL: 'O executor não conseguiu criar a cena 3D (WebGL).',
  WORLD_ENGINE: 'O motor do Mundo 3D não entregou a foto do mundo.',
  WORLD_PENDING: `O mundo não ficou pronto para a foto do mapa em ${WORLD3D_MAP_LIMITS.worldReadyMs / 1000} s.`,
}

export function world3dMapJson(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

export const world3dMapFailed = () =>
  world3dMapJson(
    { ok: false, code: 'WORLD_MAP_FAILED', message: 'Não foi possível montar o mundo agora.' },
    500,
  )

export const world3dMapRefused = (code: World3dMapRefusal) =>
  world3dMapJson({ ok: false, code, message: WORLD_MESSAGES[code] }, 422)

export const WORLD3D_MAP_COMMAND = 'node /opt/sz-runtime/world3d-map.mjs'
