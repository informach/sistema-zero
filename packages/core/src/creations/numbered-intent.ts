import { z } from 'zod'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'
import { CREATION_UPLOAD_URL_TTL_SECONDS } from './storage-keys'

const hash = z.string().regex(/^[a-f0-9]{64}$/)
const positive = z.number().int().positive().max(2_147_483_647)
const bytes = positive.max(40 * 1024 * 1024)
const itemId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const tool = z.enum(['pinta', 'molda', 'sonora'])
const partHash = z.strictObject({ hash, gzipSha256: hash })
const unique = (parts: readonly { hash: string }[]) =>
  new Set(parts.map((p) => p.hash)).size === parts.length

/** Declaração dos bytes exatos. Fingerprint semântico não substitui hash do gzip. */
export const NumberedCreationAcceptanceSchema = z.strictObject({
  operationId: z.uuid(),
  gzipSha256: hash,
  parts: z.array(partHash).max(128).refine(unique),
})
export type NumberedCreationAcceptance = z.infer<typeof NumberedCreationAcceptanceSchema>

export const NumberedCreationRequestSchema = z.strictObject({
  acceptance: NumberedCreationAcceptanceSchema,
  limits: z.strictObject({
    maxItemBytes: positive,
    maxTotalBytes: positive,
    maxItemsPerTool: positive,
  }),
  tool,
  itemId,
  baseRevision: z.number().int().min(0),
  name: z.string().min(1).max(120),
  kind: z.string().min(1).max(40),
  itemUpdatedAt: z.iso.datetime(),
  bytes,
  formatVersion: positive,
  maxReadFormatVersion: positive.nullable(),
  thumbSha256: hash,
  contentFingerprint: z.string().nullable(),
  parts: z
    .array(z.strictObject({ hash, bytes: bytes.nullable(), upload: z.boolean() }))
    .max(128)
    .refine(unique),
})
export type NumberedCreationRequest = z.infer<typeof NumberedCreationRequestSchema>

export const NumberedCreationTicketSchema = z
  .strictObject({
    protocol: z.literal('numbered-creation-intent-v1'),
    operationId: z.uuid(),
    identity: LearningStorageIdentitySchema,
    authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
    requestHash: hash,
    acceptedAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
    tool,
    itemId,
    baseRevision: z.number().int().min(0),
    revision: positive,
    storageKey: z.string().min(1).max(1024),
    manifestBytes: bytes,
    totalBytes: bytes,
    gzipSha256: hash,
    metadata: z.strictObject({
      name: z.string().min(1).max(120),
      kind: z.string().min(1).max(40),
      itemUpdatedAt: z.iso.datetime(),
      formatVersion: positive,
      maxReadFormatVersion: positive.nullable(),
      thumbSha256: hash,
      contentFingerprint: z.string().nullable(),
    }),
    parts: z
      .array(
        z.strictObject({
          hash,
          gzipSha256: hash,
          bytes,
          rev: positive,
          storageKey: z.string().min(1).max(1024),
          upload: z.boolean(),
        }),
      )
      .max(128)
      .refine(unique),
  })
  .superRefine((ticket, ctx) => {
    if (
      Date.parse(ticket.expiresAt) - Date.parse(ticket.acceptedAt) !==
        CREATION_UPLOAD_URL_TTL_SECONDS * 1000 ||
      ticket.revision <= ticket.baseRevision ||
      ticket.totalBytes !== ticket.manifestBytes + ticket.parts.reduce((sum, p) => sum + p.bytes, 0)
    )
      ctx.addIssue({ code: 'custom', message: 'Intenção numerada inconsistente.' })
  })
export type NumberedCreationTicket = z.infer<typeof NumberedCreationTicketSchema>

/** Somente o BFF privado emite esta prova depois de conferir integralmente os arquivos. */
export const NumberedCreationProofSchema = z.strictObject({
  operationId: z.uuid(),
  ticketHash: hash,
  gzipSha256: hash,
  jsonSha256: hash,
  manifestBytes: bytes,
  verifiedFormatVersion: positive,
  parts: z.array(partHash.extend({ bytes })).max(128).refine(unique),
})
export type NumberedCreationProof = z.infer<typeof NumberedCreationProofSchema>

export const NumberedCreationAckSchema = z.strictObject({
  operationId: z.uuid(),
  ticketHash: hash,
  proofHash: hash,
  item: z.strictObject({
    tool,
    itemId,
    name: z.string(),
    kind: z.string(),
    itemUpdatedAt: z.iso.datetime(),
    revision: positive,
    formatVersion: positive,
    bytes,
    thumb: z.string().nullable(),
    syncedAt: z.iso.datetime(),
    contentFingerprint: z.string().optional(),
  }),
})
export type NumberedCreationAck = z.infer<typeof NumberedCreationAckSchema>
export type NumberedCreationIntentView =
  | { state: 'pending'; ticket: NumberedCreationTicket; ticketHash: string }
  | { state: 'expired' | 'superseded'; operationId: string }
  | { state: 'committed'; ack: NumberedCreationAck }
