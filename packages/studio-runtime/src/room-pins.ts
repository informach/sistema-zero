import { isStudioPublicationHash, isStudioPublicationId } from '@sistemazero/core/studio'
import {
  STUDIO_ROOM_CAPABILITY_TOKEN,
  STUDIO_ROOM_LEASE_PATH,
  STUDIO_ROOM_PIN_LEASE_MS,
  STUDIO_ROOM_SOURCE_CAPABILITY_MS,
  STUDIO_ROOM_SOURCE_HASH_HEADER,
  STUDIO_ROOM_SOURCE_PATH,
  STUDIO_ROOM_SOURCE_REVISION_HEADER,
  type StudioArtifactContext,
  type StudioArtifactDecision,
  type StudioRoomPinReply,
  StudioRoomPinRequestSchema,
} from '@sistemazero/core/studio/artifact-authorization'
import { sha256 } from './artifacts'
import {
  type PublicationBucket,
  PublicationError,
  publishedRevisionPrefix,
  readPublicationState,
  revisionPublishedSource,
} from './publications'
import { type RoomPin, readRoomPin, roomPinKey } from './room-pins-store'

/**
 * MP-27: revisão retida por sala e `authorizeArtifact` no Worker.
 *
 * - `room-pin` (só o BFF, atrás do token do runtime): prende a revisão ATIVA a uma sala nova e
 *   devolve duas capacidades assinadas pelo Worker. A de fonte lê só aquela revisão, por 10 min;
 *   a de lease renova (`POST`) e solta (`DELETE`) só aquele pin. O serviço de salas guarda o lease
 *   sem receber token nenhum do Worker.
 * - `authorizeArtifact(context)`: a decisão só libera a revisão EXATA do contexto. `room-source`
 *   exige o pin da mesma sala, na mesma revisão, dentro do prazo, com a publicação ainda no ar;
 *   `public-play` vai ao host (MP-26). Ninguém lê o histórico inteiro.
 * - Pin primeiro, conferência depois: gravado o pin, o registro é relido; se a revisão saiu do
 *   histórico ou o link foi desligado no meio, o pin é apagado e a sala não abre. O coletor lê o
 *   registro antes dos pins (`collectPublicationGarbage`), então a corrida nunca apaga a revisão
 *   de uma sala.
 */

type CapabilityKind = 'source' | 'lease'
interface RoomCapability {
  v: 1
  kind: CapabilityKind
  playId: string
  revision: string
  roomId: string
  generation: number
  rightsEpoch: number
  /** Só a de fonte vence; a de lease vale enquanto o pin existir. */
  exp: number | null
}

const encoder = new TextEncoder()
const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
function fromBase64url(text: string): Uint8Array<ArrayBuffer> {
  const padded = text.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

async function hmac(secret: string, message: string): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(`studio-room-capability-v1.${message}`)),
  )
}

export async function signRoomCapability(secret: string, capability: RoomCapability) {
  if (!secret) throw new Error('Segredo das capacidades ausente.')
  const payload = base64url(encoder.encode(JSON.stringify(capability)))
  return `${payload}.${base64url(await hmac(secret, payload))}`
}

/** Confere a assinatura com qualquer um dos segredos vigentes (troca coordenada do token). */
export async function verifyRoomCapability(
  secrets: readonly string[],
  token: string,
  kind: CapabilityKind,
  now: number,
): Promise<RoomCapability | null> {
  if (!STUDIO_ROOM_CAPABILITY_TOKEN.test(token)) return null
  const [payload, signature] = token.split('.') as [string, string]
  let valid = false
  for (const secret of secrets) {
    if (!secret) continue
    const expected = await hmac(secret, payload)
    const provided = fromBase64url(signature)
    if (provided.length !== expected.length) continue
    let different = 0
    for (let index = 0; index < expected.length; index++)
      different |= (provided[index] ?? 0) ^ (expected[index] ?? 0)
    valid ||= different === 0
  }
  if (!valid) return null
  let value: unknown
  try {
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64url(payload)))
  } catch {
    return null
  }
  if (!value || typeof value !== 'object') return null
  const capability = value as Record<string, unknown>
  if (
    capability.v !== 1 ||
    capability.kind !== kind ||
    !isStudioPublicationId(capability.playId) ||
    !isStudioPublicationHash(capability.revision) ||
    typeof capability.roomId !== 'string' ||
    !Number.isSafeInteger(capability.generation) ||
    !Number.isSafeInteger(capability.rightsEpoch) ||
    !(capability.exp === null || Number.isSafeInteger(capability.exp))
  )
    return null
  if (kind === 'source' && (capability.exp === null || (capability.exp as number) <= now))
    return null
  return capability as unknown as RoomCapability
}

/**
 * A decisão de leitura de UMA revisão. `public-play` vai ao host (`authorizePublic`); o
 * `room-source` decide aqui, pelo pin.
 */
export async function authorizeArtifact(
  bucket: PublicationBucket,
  context: StudioArtifactContext,
  deps: {
    now: number
    authorizePublic?: (context: StudioArtifactContext) => Promise<StudioArtifactDecision>
  },
): Promise<StudioArtifactDecision> {
  const denied: StudioArtifactDecision = {
    allowed: false,
    revision: context.revision,
    expiresAt: null,
  }
  const state = await readPublicationState(bucket, context.playId)
  if (!state || state.disabled) return denied
  if (context.capability === 'public-play') {
    if (state.activeRevision !== context.revision || !deps.authorizePublic) return denied
    const decision = await deps.authorizePublic(context)
    return decision.allowed &&
      decision.revision === context.revision &&
      decision.expiresAt > deps.now
      ? decision
      : denied
  }
  const pin = await readRoomPin(bucket, context.playId, context.roomId)
  if (
    !pin ||
    pin.revision !== context.revision ||
    pin.leaseUntil <= deps.now ||
    context.generation < pin.generation ||
    context.rightsEpoch < pin.rightsEpoch
  )
    return denied
  return {
    allowed: true,
    revision: context.revision,
    expiresAt: Math.min(pin.leaseUntil, deps.now + STUDIO_ROOM_SOURCE_CAPABILITY_MS),
  }
}

/** `room-pin`: prende a revisão ativa à sala e devolve as capacidades. Idempotente por sala. */
export async function pinRoomRevision(
  bucket: PublicationBucket,
  raw: unknown,
  deps: { secret: string; origin: string; now: number },
): Promise<StudioRoomPinReply> {
  const parsed = StudioRoomPinRequestSchema.safeParse(raw)
  if (!parsed.success) throw new PublicationError(400, 'Pedido de sala inválido.')
  const request = parsed.data
  const state = await readPublicationState(bucket, request.playId)
  if (!state || state.disabled) throw new PublicationError(404, 'Publicação não encontrada.')
  // Sala nova sempre na revisão ativa: o BFF leu a ativa e pede essa.
  if (state.activeRevision !== request.revision)
    throw new PublicationError(409, 'A publicação mudou. Abra a sala de novo.')
  const revision = state.revisions.find((entry) => entry.id === request.revision)
  if (!revision) throw new PublicationError(409, 'Registro de publicação inválido.')
  const key = roomPinKey(request.playId, request.roomId)
  const previous = await readRoomPin(bucket, request.playId, request.roomId)
  if (previous && previous.revision !== request.revision)
    throw new PublicationError(409, 'Esta sala usa outra revisão.')
  const pin: RoomPin = {
    playId: request.playId,
    revision: request.revision,
    sourceHash: revision.sourceHash,
    roomId: request.roomId,
    generation: Math.max(previous?.generation ?? 1, request.generation),
    rightsEpoch: Math.max(previous?.rightsEpoch ?? 0, request.rightsEpoch),
    leaseUntil: deps.now + STUDIO_ROOM_PIN_LEASE_MS,
    createdAt: previous?.createdAt ?? deps.now,
  }
  await bucket.put(key, JSON.stringify(pin))
  // Pin primeiro, conferência depois (a corrida com o coletor e com o desligar do link).
  const after = await readPublicationState(bucket, request.playId)
  if (!after || after.disabled || !after.revisions.some((entry) => entry.id === request.revision)) {
    await bucket.delete([key])
    throw new PublicationError(409, 'A publicação mudou. Abra a sala de novo.')
  }
  const base = {
    v: 1 as const,
    playId: pin.playId,
    revision: pin.revision,
    roomId: pin.roomId,
    generation: pin.generation,
    rightsEpoch: pin.rightsEpoch,
  }
  const sourceExpires = deps.now + STUDIO_ROOM_SOURCE_CAPABILITY_MS
  const source = await signRoomCapability(deps.secret, {
    ...base,
    kind: 'source',
    exp: sourceExpires,
  })
  const lease = await signRoomCapability(deps.secret, { ...base, kind: 'lease', exp: null })
  return {
    playId: pin.playId,
    revision: pin.revision,
    sourceHash: pin.sourceHash,
    leaseUntil: pin.leaseUntil,
    source: { url: `${deps.origin}${STUDIO_ROOM_SOURCE_PATH}${source}`, expiresAt: sourceExpires },
    lease: { url: `${deps.origin}${STUDIO_ROOM_LEASE_PATH}${lease}` },
  }
}

const noStore = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
const refused = (status: 403 | 404 | 405 | 409 = 403) =>
  new Response(null, { status, headers: noStore })

/** `GET /v1/room-sources/<token>`: a fonte exata da revisão da sala, uma capacidade curta. */
export async function serveRoomSource(
  request: Request,
  bucket: PublicationBucket,
  deps: { secrets: readonly string[]; now: number },
): Promise<Response> {
  if (request.method !== 'GET') return refused(405)
  const token = new URL(request.url).pathname.slice(STUDIO_ROOM_SOURCE_PATH.length)
  const capability = await verifyRoomCapability(deps.secrets, token, 'source', deps.now)
  if (!capability) return refused()
  const decision = await authorizeArtifact(
    bucket,
    {
      capability: 'room-source',
      playId: capability.playId,
      revision: capability.revision,
      roomId: capability.roomId,
      generation: capability.generation,
      rightsEpoch: capability.rightsEpoch,
    },
    { now: deps.now },
  )
  if (!decision.allowed) return refused()
  const pin = await readRoomPin(bucket, capability.playId, capability.roomId)
  if (!pin) return refused()
  // No histórico, o leitor confere a receita da revisão; fora dele (sala antiga), o hash do pin.
  let source: string
  const recorded = await revisionPublishedSource(bucket, capability.playId, capability.revision)
  if (recorded) source = recorded.source
  else {
    const stored = await bucket.get(
      `${publishedRevisionPrefix(capability.playId, capability.revision)}source.json`,
    )
    if (!stored) return refused(404)
    source = await stored.text()
  }
  if ((await sha256(encoder.encode(source))) !== pin.sourceHash) return refused(409)
  return new Response(source, {
    status: 200,
    headers: {
      ...noStore,
      'Content-Type': 'application/json; charset=utf-8',
      [STUDIO_ROOM_SOURCE_REVISION_HEADER]: capability.revision,
      [STUDIO_ROOM_SOURCE_HASH_HEADER]: pin.sourceHash,
    },
  })
}

/** `POST` renova e `DELETE` solta o pin da capacidade (`/v1/room-leases/<token>`). */
export async function serveRoomLease(
  request: Request,
  bucket: PublicationBucket,
  deps: { secrets: readonly string[]; now: number },
): Promise<Response> {
  if (request.method !== 'POST' && request.method !== 'DELETE') return refused(405)
  const token = new URL(request.url).pathname.slice(STUDIO_ROOM_LEASE_PATH.length)
  const capability = await verifyRoomCapability(deps.secrets, token, 'lease', deps.now)
  if (!capability) return refused()
  const pin = await readRoomPin(bucket, capability.playId, capability.roomId)
  if (request.method === 'DELETE') {
    // Idempotente: o pin que já saiu (ou que nunca foi desta revisão) não muda nada.
    if (pin && pin.revision === capability.revision)
      await bucket.delete([roomPinKey(pin.playId, pin.roomId)])
    return new Response(null, { status: 204, headers: noStore })
  }
  if (!pin || pin.revision !== capability.revision || pin.leaseUntil <= deps.now)
    return refused(404)
  const state = await readPublicationState(bucket, capability.playId)
  // Moderado ou desligado: a sala segue com a cópia dela, mas o Worker não segura mais nada.
  if (!state || state.disabled) {
    await bucket.delete([roomPinKey(pin.playId, pin.roomId)])
    return refused(404)
  }
  const renewed = { ...pin, leaseUntil: deps.now + STUDIO_ROOM_PIN_LEASE_MS }
  await bucket.put(roomPinKey(pin.playId, pin.roomId), JSON.stringify(renewed))
  return Response.json({ leaseUntil: renewed.leaseUntil }, { headers: noStore })
}
