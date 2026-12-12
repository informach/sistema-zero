import { z } from 'zod'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '../learning-identity/storage-identity'
import { CONTENT_FINGERPRINT_PATTERN, canonicalJson } from './content-fingerprint'
import { CREATION_LIMITS } from './limits'
import {
  CREATION_UPLOAD_URL_TTL_SECONDS,
  creationPartStorageKey,
  creationStorageKey,
} from './storage-keys'
import { StudioSealedRequirementsSchema } from './studio-sealed-storage'

const sha = z.string().regex(/^[a-f0-9]{64}$/)
const revision = z.number().int().positive().max(2_147_483_647)
const bytes = revision.max(CREATION_LIMITS.maxItemBytes)
const version = revision.max(65535)
const canonicalText = (max: number) =>
  z
    .string()
    .min(1)
    .refine((value) => value === value.trim() && Array.from(value).length <= max)
export const LessonCreationToolSchema = z.enum([
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
  'lesson-pensa',
])
export type LessonCreationTool = z.infer<typeof LessonCreationToolSchema>
const distinctParts = <T extends { hash: string }>(parts: readonly T[]) =>
  new Set(parts.map((part) => part.hash)).size === parts.length

/** These are three existing file formats, not aliases of the FREE writer protocols. */
export const LessonCreationEncodingSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('pinta_lesson_document'),
    envelopeVersion: z.literal(1),
    nativeVersion: z.literal(8),
    rootId: z.string().min(1).max(100),
  }),
  z.strictObject({ kind: z.literal('studio_parts'), requirements: StudioSealedRequirementsSchema }),
  z.strictObject({ kind: z.literal('molda_document') }),
  z.strictObject({ kind: z.literal('pensa_board_document') }),
])
export const LessonCreationPublicationSchema = z.strictObject({
  courseId: z.uuid(),
  courseVersion: z.number().int().nonnegative(),
  lessonId: z.uuid(),
  blockId: z.uuid(),
  blockRevision: z.string().min(1),
  publicationHash: sha,
})
export type LessonCreationPublication = z.infer<typeof LessonCreationPublicationSchema>
const encodingMatches = (
  tool: LessonCreationTool,
  encoding: z.infer<typeof LessonCreationEncodingSchema>,
) =>
  (tool === 'lesson-studio' && encoding.kind === 'studio_parts') ||
  (tool === 'lesson-pinta' && encoding.kind === 'pinta_lesson_document') ||
  (tool === 'lesson-molda' && encoding.kind === 'molda_document') ||
  (tool === 'lesson-pensa' && encoding.kind === 'pensa_board_document')

/** Independently hashed by the BFF; no browser-provided subject, publication or permission. */
export const LessonCreationRequestSchema = z
  .strictObject({
    operationId: z.uuid(),
    tool: LessonCreationToolSchema,
    blockId: z.uuid(),
    baseRevision: z.number().int().nonnegative(),
    name: canonicalText(CREATION_LIMITS.maxNameChars),
    kind: canonicalText(CREATION_LIMITS.maxKindChars),
    itemUpdatedAt: z.iso.datetime(),
    bytes,
    formatVersion: version,
    maxReadFormatVersion: version.nullable(),
    thumb: z.string().max(CREATION_LIMITS.maxThumbChars).nullable(),
    contentFingerprint: z.string().regex(CONTENT_FINGERPRINT_PATTERN),
    gzipSha256: sha,
    encoding: LessonCreationEncodingSchema,
    parts: z
      .array(z.strictObject({ hash: sha, gzipSha256: sha, bytes, upload: z.boolean() }))
      .max(CREATION_LIMITS.maxPartsPerItem)
      .refine(distinctParts),
    limits: z.strictObject({
      maxItemBytes: revision,
      maxTotalBytes: revision,
      maxItemsPerTool: revision,
    }),
  })
  .superRefine((request, ctx) => {
    if (
      !encodingMatches(request.tool, request.encoding) ||
      (request.tool !== 'lesson-studio' && request.parts.length !== 0) ||
      (request.encoding.kind === 'studio_parts' &&
        request.encoding.requirements.projectFormat !== request.formatVersion) ||
      (request.encoding.kind === 'pinta_lesson_document' &&
        (request.formatVersion !== 8 || request.maxReadFormatVersion !== 8)) ||
      (request.tool !== 'lesson-pinta' && request.maxReadFormatVersion !== null) ||
      (request.tool === 'lesson-pensa' && request.formatVersion !== 1)
    )
      ctx.addIssue({ code: 'custom', message: 'O formato não corresponde ao rascunho da aula.' })
    if (
      request.bytes + request.parts.reduce((sum, part) => sum + part.bytes, 0) >
      request.limits.maxItemBytes
    )
      ctx.addIssue({
        code: 'custom',
        message: 'O arquivo e suas partes ultrapassam o limite do item.',
      })
  })
export type LessonCreationRequest = z.infer<typeof LessonCreationRequestSchema>

export const LessonCreationTicketSchema = z
  .strictObject({
    protocol: z.literal('lesson-creation-intent-v1'),
    operationId: z.uuid(),
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
    requestHash: sha,
    curriculum: LessonCreationPublicationSchema,
    tool: LessonCreationToolSchema,
    blockId: z.uuid(),
    baseRevision: z.number().int().nonnegative(),
    revision,
    acceptedAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
    encoding: LessonCreationEncodingSchema,
    storageKey: z.string().min(1).max(1024),
    uploadKey: z.string().min(1).max(1024),
    manifestBytes: bytes,
    totalBytes: bytes,
    gzipSha256: sha,
    parts: z
      .array(
        z.strictObject({
          hash: sha,
          gzipSha256: sha,
          bytes,
          rev: revision,
          storageKey: z.string().min(1).max(1024),
          upload: z.boolean(),
        }),
      )
      .max(CREATION_LIMITS.maxPartsPerItem)
      .refine(distinctParts),
  })
  .superRefine((ticket, ctx) => {
    let keysMatch = false
    try {
      const identity = ticket.identity,
        id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        audience = identity.kind === 'adult_account' ? 'adult' : 'kids',
        key = (physical: string) =>
          canonicalLessonCreationObjectKey(identity, ticket.generationCreatedAt, physical),
        physical = creationStorageKey(id, ticket.tool, ticket.blockId, ticket.revision, audience)
      keysMatch =
        ticket.storageKey === key(physical) &&
        ticket.uploadKey ===
          (ticket.tool === 'lesson-pinta'
            ? key(physical.replace(/\.json\.gz$/, '.upload.gz'))
            : ticket.storageKey) &&
        ticket.parts.every(
          (part) =>
            part.storageKey ===
            key(
              creationPartStorageKey(
                id,
                ticket.tool,
                ticket.blockId,
                part.hash,
                part.rev,
                audience,
              ),
            ),
        )
    } catch {
      /* Refusal below. */
    }
    if (
      !encodingMatches(ticket.tool, ticket.encoding) ||
      ticket.blockId !== ticket.curriculum.blockId ||
      !keysMatch ||
      ticket.revision <= ticket.baseRevision ||
      Date.parse(ticket.expiresAt) - Date.parse(ticket.acceptedAt) !==
        CREATION_UPLOAD_URL_TTL_SECONDS * 1000 ||
      ticket.totalBytes !==
        ticket.manifestBytes + ticket.parts.reduce((sum, part) => sum + part.bytes, 0) ||
      (ticket.tool !== 'lesson-studio' && ticket.parts.length !== 0) ||
      (ticket.tool === 'lesson-pinta'
        ? ticket.uploadKey === ticket.storageKey
        : ticket.uploadKey !== ticket.storageKey)
    )
      ctx.addIssue({ code: 'custom', message: 'Intenção contextual inconsistente.' })
  })
export type LessonCreationTicket = z.infer<typeof LessonCreationTicketSchema>
export const LessonCreationProofSchema = z.strictObject({
  operationId: z.uuid(),
  ticketHash: sha,
  gzipSha256: sha,
  jsonSha256: sha,
  manifestBytes: bytes,
  verifiedFormatVersion: version,
  parts: z
    .array(z.strictObject({ hash: sha, gzipSha256: sha, bytes }))
    .max(CREATION_LIMITS.maxPartsPerItem)
    .refine(distinctParts),
})
export type LessonCreationProof = z.infer<typeof LessonCreationProofSchema>
export const LessonCreationAckSchema = z.strictObject({
  operationId: z.uuid(),
  ticketHash: sha,
  proofHash: sha,
  item: z.strictObject({
    tool: LessonCreationToolSchema,
    itemId: z.uuid(),
    name: z.string(),
    kind: z.string(),
    itemUpdatedAt: z.iso.datetime(),
    revision,
    formatVersion: version,
    bytes,
    thumb: z.string().nullable(),
    syncedAt: z.iso.datetime(),
    contentFingerprint: z.string(),
  }),
})
export type LessonCreationAck = z.infer<typeof LessonCreationAckSchema>
export type LessonCreationIntentView =
  | { state: 'pending'; ticket: LessonCreationTicket; ticketHash: string }
  | { state: 'committed'; ack: LessonCreationAck }
  | { state: 'expired' | 'superseded'; operationId: string }
export const canonicalLessonCreationRequest = (input: unknown) =>
  canonicalJson(LessonCreationRequestSchema.parse(input))

/** Separate namespace: never accepted by FREE keys, palette heads or Studio sealed heads. */
export function canonicalLessonCreationObjectKey(
  identityInput: LearningStorageIdentity,
  generation: string,
  physicalKey: string,
): string {
  const identity = LearningStorageIdentitySchema.parse(identityInput)
  return subjectLessonObjectKey(
    identity.kind,
    identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    generation,
    physicalKey,
  )
}

/**
 * C4 (Sistema Zero Escola): o mesmo endereço para o perfil de um autor do mural da escola, só pelo
 * perfil e pela geração (o endereço não depende da proveniência). Quem lê o jogo de um colega
 * aprovado deriva a chave daqui, nunca a recebe pronta.
 */
export function canonicalLearnerLessonCreationObjectKey(
  profileId: string,
  generation: string,
  physicalKey: string,
): string {
  return subjectLessonObjectKey(
    'learner_profile',
    z.uuid().parse(profileId).toLowerCase(),
    generation,
    physicalKey,
  )
}

function subjectLessonObjectKey(
  kind: LearningStorageIdentity['kind'],
  id: string,
  generation: string,
  physicalKey: string,
): string {
  const birth = z.iso.datetime({ precision: 6 }).parse(generation),
    prefix = `creations/${kind === 'adult_account' ? 'adult/' : ''}${id}/`
  if (!physicalKey.startsWith(prefix)) throw new Error('Endereço fora do sujeito contextual.')
  const rest = physicalKey.slice(prefix.length),
    split = rest.indexOf('/'),
    tool = LessonCreationToolSchema.parse(rest.slice(0, split)),
    tail = rest.slice(split + 1),
    blockEnd = tail.indexOf('/'),
    block = z.uuid().parse(tail.slice(0, blockEnd)),
    suffix = tail.slice(blockEnd + 1)
  const valid =
    /^[1-9]\d*\.json\.gz$/.test(suffix) ||
    (tool === 'lesson-pinta' && /^[1-9]\d*\.upload\.gz$/.test(suffix)) ||
    (tool === 'lesson-studio' && /^parts\/[a-f0-9]{64}\.[1-9]\d*\.gz$/.test(suffix))
  if (!valid || `${tool}/${block}/${suffix}` !== rest)
    throw new Error('Objeto contextual inválido.')
  return `subject-lesson-creations/v1/${kind}/${birth}/${physicalKey}`
}
