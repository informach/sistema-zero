import { z } from 'zod'
import { isStudioPublicationId } from './project-format'

/**
 * MP-27: quem pode ler os arquivos de uma revisão publicada no studio-runtime (Worker).
 *
 * Antes, o Worker perguntava só "o jogo está visível?" e servia só a `activeRevision`. Agora toda
 * leitura carrega um CONTEXTO tipado, e a decisão vale para a revisão EXATA desse contexto:
 * - `public-play`: o player público lendo os arquivos compilados (Pro) da revisão ativa. O Worker
 *   pergunta ao host (S2S, endereço fixo da configuração, sem redirecionamento nem cookie), que
 *   aplica a regra de hospedagem da MP-26;
 * - `room-source`: o serviço de salas lendo a fonte da revisão que a sala usa. Vale só com a
 *   referência da sala presa àquela revisão (o pin) e dentro do prazo do pin. Publicar r2 não muda a
 *   sala em r1, e ninguém sem a sala lê r1 (o histórico não abre).
 *
 * As capacidades da sala são assinadas pelo Worker: quem as guarda (o serviço de salas) não recebe
 * nenhum token do Worker, e cada uma só alcança um pin.
 */
const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const playId = z.string().refine(isStudioPublicationId, 'Publicação inválida.')
const uuid = z.uuid()

/** Quanto dura um pin sem renovação. O serviço de salas renova enquanto a sala está aberta. */
export const STUDIO_ROOM_PIN_LEASE_MS = 24 * 60 * 60 * 1000
/** Quanto dura o endereço de leitura da fonte (só a criação da sala o usa). */
export const STUDIO_ROOM_SOURCE_CAPABILITY_MS = 10 * 60 * 1000
/** A decisão positiva do host para o player público vale no máximo isto. */
export const STUDIO_PUBLIC_ARTIFACT_DECISION_MS = 30_000

export const StudioArtifactCapabilitySchema = z.enum(['public-play', 'room-source'])
export type StudioArtifactCapability = z.infer<typeof StudioArtifactCapabilitySchema>

export const StudioPublicArtifactContextSchema = z.strictObject({
  capability: z.literal('public-play'),
  playId,
  revision: sha256,
  roomId: z.null(),
  generation: z.null(),
  rightsEpoch: z.null(),
})
export const StudioRoomArtifactContextSchema = z.strictObject({
  capability: z.literal('room-source'),
  playId,
  revision: sha256,
  /** A referência da sala no runtime: a chave de criação que o BFF prende à sala. */
  roomId: uuid,
  generation: z.number().int().min(1).max(4_294_967_295),
  rightsEpoch: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})
export const StudioArtifactContextSchema = z.discriminatedUnion('capability', [
  StudioPublicArtifactContextSchema,
  StudioRoomArtifactContextSchema,
])
export type StudioArtifactContext = z.infer<typeof StudioArtifactContextSchema>

/** A decisão só vale para a revisão do contexto e só até `expiresAt` (ms). */
export const StudioArtifactDecisionSchema = z.discriminatedUnion('allowed', [
  z.strictObject({
    allowed: z.literal(true),
    revision: sha256,
    expiresAt: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  }),
  z.strictObject({ allowed: z.literal(false), revision: sha256, expiresAt: z.null() }),
])
export type StudioArtifactDecision = z.infer<typeof StudioArtifactDecisionSchema>

/**
 * Worker → host (`PUBLICATION_AUTHORIZATION_URL`): o pedido tipado do player público. O host
 * antigo recebia `{ playId }`; durante a onda de publicação ele ainda aceita essa forma (sem
 * revisão, só a ativa).
 */
export const StudioPublicArtifactAuthorizationRequestSchema = z.strictObject({
  version: z.literal(1),
  context: StudioPublicArtifactContextSchema,
})
export const StudioPublicArtifactAuthorizationReplySchema = z.strictObject({
  /** Compatível com o Worker antigo: `true` só quando visível E autorizado. */
  visible: z.boolean(),
  allowed: z.boolean(),
  revision: sha256.nullable(),
  expiresAt: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable(),
})
export type StudioPublicArtifactAuthorizationReply = z.infer<
  typeof StudioPublicArtifactAuthorizationReplySchema
>

/** BFF → Worker (`/v1/publications`, token do runtime): prender a revisão ativa a uma sala. */
export const StudioRoomPinRequestSchema = z.strictObject({
  operation: z.literal('room-pin'),
  playId,
  revision: sha256,
  roomId: uuid,
  generation: z.number().int().min(1).max(4_294_967_295),
  rightsEpoch: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})
export type StudioRoomPinRequest = z.infer<typeof StudioRoomPinRequestSchema>

const capabilityUrl = z.string().url().max(4096)
export const StudioRoomPinReplySchema = z.strictObject({
  playId,
  revision: sha256,
  /** SHA-256 dos bytes de `source.json` da revisão (o mesmo do registro da publicação). */
  sourceHash: sha256,
  leaseUntil: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  /** Leitura única da fonte, curta (`STUDIO_ROOM_SOURCE_CAPABILITY_MS`). */
  source: z.strictObject({ url: capabilityUrl, expiresAt: z.number().int().positive() }),
  /** Renovar (`POST`) e soltar (`DELETE`) este pin; nada além dele. */
  lease: z.strictObject({ url: capabilityUrl }),
})
export type StudioRoomPinReply = z.infer<typeof StudioRoomPinReplySchema>

/** Os caminhos das capacidades da sala no Worker (o token é o último segmento). */
export const STUDIO_ROOM_SOURCE_PATH = '/v1/room-sources/'
export const STUDIO_ROOM_LEASE_PATH = '/v1/room-leases/'
/** Cabeçalhos da leitura da fonte: a revisão e o hash que o serviço de salas confere. */
export const STUDIO_ROOM_SOURCE_REVISION_HEADER = 'X-Studio-Revision'
export const STUDIO_ROOM_SOURCE_HASH_HEADER = 'X-Studio-Source-Sha256'

export const StudioRoomLeaseReplySchema = z.strictObject({
  leaseUntil: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
})

/** O token das capacidades: `base64url(json).base64url(hmac)`, só caracteres de URL. */
export const STUDIO_ROOM_CAPABILITY_TOKEN = /^[A-Za-z0-9_-]{16,2048}\.[A-Za-z0-9_-]{43}$/
