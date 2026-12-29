import { PedagogicalVerifiedContentSchema } from '@sistemazero/core/pedagogical-events'
import 'server-only'
import { CONTENT_FINGERPRINT_PATTERN } from '@sistemazero/core/creations'
import {
  FreeToolAccessReadReceiptSchema,
  FreeToolAccessViewSchema,
  FreeToolSelectionSchema,
} from '@sistemazero/core/creations/free-tool-access'
import {
  NumberedCreationAcceptanceSchema,
  NumberedCreationAckSchema,
  NumberedCreationProofSchema,
  NumberedCreationTicketSchema,
} from '@sistemazero/core/creations/numbered-intent'
import {
  PintaPaletteBaseSchema,
  PintaPaletteCommitProofSchema,
  PintaPaletteHeadSchema,
  PintaPaletteTicketSchema,
} from '@sistemazero/core/creations/pinta-palette-writer'
import {
  STUDIO_SEALED_LEGACY_READER,
  STUDIO_SEALED_STORAGE_READER,
  StudioSealedPartRefSchema,
  StudioSealedReceiptSchema,
  StudioSealedRequirementsSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  StudioSealedBaseSchema,
  StudioSealedCommitProofSchema,
  StudioSealedHeadSchema,
  StudioSealedTicketSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import { z } from 'zod'

const tool = z.enum(['studio', 'pinta', 'molda', 'sonora']),
  audience = z.enum(['kids', 'adult']),
  itemId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  revision = z.number().int().min(0).max(2_147_483_647),
  positive = revision.min(1),
  format = z.number().int().min(1).max(65_535),
  hash = z.string().regex(/^[a-f0-9]{64}$/),
  bytes = z
    .number()
    .int()
    .positive()
    .max(40 * 1024 * 1024),
  instant = z.iso.datetime({ offset: true }),
  selection = { tool, catalogAudience: audience },
  item = { ...selection, itemId }

export const NativeFreeInputs = {
  inspect: FreeToolSelectionSchema.unwrap()
    .extend({ operation: z.literal('inspect') })
    .readonly(),
  list: z.strictObject({
    ...selection,
    cursor: z.string().min(1).max(512).optional(),
    limit: z.number().int().min(1).max(500).optional(),
  }),
  usage: z.strictObject(selection),
  reserve: z.strictObject({
    ...item,
    name: z.string().min(1).max(120),
    kind: z.string().min(1).max(40),
    itemUpdatedAt: instant,
    bytes: z.number().int().positive().max(1_000_000_000),
    thumb: z.string().max(20_000).nullable().optional(),
    baseRevision: revision.optional(),
    formatVersion: format.optional(),
    maxReadFormatVersion: format.optional(),
    parts: z
      .array(z.strictObject({ hash, bytes: bytes.optional(), upload: z.literal(true).optional() }))
      .max(128)
      .optional(),
    fingerprint: z.string().regex(CONTENT_FINGERPRINT_PATTERN).nullable().optional(),
    numberedIntent: NumberedCreationAcceptanceSchema.optional(),
    paletteWrite: PintaPaletteBaseSchema.optional(),
    studioSeal: StudioSealedBaseSchema.extend({
      requirements: StudioSealedRequirementsSchema,
    }).optional(),
  }),
  confirm: z.strictObject({
    ...item,
    revision: positive,
    uploadedParts: z.array(hash).max(128).optional(),
    verifiedPartHashes: z.array(hash).max(128).optional(),
    verifiedFormatVersion: format.optional(),
    pedagogicalContent: PedagogicalVerifiedContentSchema.optional(),
    numberedProof: NumberedCreationProofSchema.optional(),
    paletteProof: PintaPaletteCommitProofSchema.optional(),
    studioProof: StudioSealedCommitProofSchema.optional(),
  }),
  download: z.strictObject({
    ...item,
    studioReader: z.enum([STUDIO_SEALED_STORAGE_READER, STUDIO_SEALED_LEGACY_READER]).optional(),
  }),
  remove: z.strictObject({
    ...item,
    baseRevision: revision,
    maxFormatVersion: format.optional(),
    paletteWrite: PintaPaletteBaseSchema.optional(),
    studioSeal: StudioSealedBaseSchema.optional(),
  }),
  numberedIntent: z.strictObject({
    ...item,
    tool: z.enum(['pinta', 'molda', 'sonora']),
    operationId: z.uuid(),
  }),
  paletteHead: z.strictObject({ catalogAudience: audience }),
  paletteTicket: z.strictObject({ catalogAudience: audience, nonce: z.uuid(), revision: positive }),
  studioHead: z.strictObject({ catalogAudience: audience, itemId }),
  studioTicket: z.strictObject({
    catalogAudience: audience,
    itemId,
    nonce: z.uuid(),
    revision: positive,
  }),
}
export type NativeFreeInput<K extends keyof typeof NativeFreeInputs> = z.input<
  (typeof NativeFreeInputs)[K]
>
const key = z.string().min(1).max(1024)
const part = z.union([
  z.strictObject({ hash, bytes, rev: positive, storageKey: key }),
  StudioSealedPartRefSchema.extend({ storageKey: key }),
])
const summary = z.strictObject({
  tool,
  itemId,
  name: z.string(),
  kind: z.string(),
  itemUpdatedAt: instant,
  revision: positive,
  formatVersion: positive,
  bytes,
  thumb: z.string().nullable(),
  syncedAt: instant,
  deletedAt: z.null().optional(),
  contentFingerprint: z.string().regex(CONTENT_FINGERPRINT_PATTERN).nullable().optional(),
})
const tombstone = z.strictObject({ itemId, revision: positive, deletedAt: instant })
const studioSeal = z.strictObject({
  studioHead: StudioSealedHeadSchema,
  item: summary,
  studioSealReceipt: StudioSealedReceiptSchema,
})
const download = z.strictObject({
  storageKey: key,
  revision: positive,
  bytes,
  summary,
  parts: z.array(part).max(128),
  studioSealReceipt: StudioSealedReceiptSchema.optional(),
})
const paletteDownload = download.omit({ studioSealReceipt: true, parts: true }).extend({
  parts: z
    .array(z.union([z.strictObject({ hash, bytes, rev: positive }), StudioSealedPartRefSchema]))
    .max(128),
})
const result = <T extends z.ZodType>(schema: T) =>
  z.strictObject({ result: schema, readReceipt: FreeToolAccessReadReceiptSchema })
export const NativeFreeReplies = {
  inspect: z.strictObject({
    view: FreeToolAccessViewSchema,
    readReceipt: FreeToolAccessReadReceiptSchema,
  }),
  list: result(
    z.strictObject({
      audience: z.literal('adult').optional(),
      items: z.array(z.union([summary, tombstone])).max(500),
      nextCursor: z.string().min(1).max(512).nullable(),
    }),
  ),
  usage: result(
    z.strictObject({
      totalBytes: z.number().int().nonnegative(),
      countByTool: z.strictObject({
        studio: revision,
        pinta: revision,
        molda: revision,
        sonora: revision.default(0),
        'lesson-studio': revision,
        'lesson-pinta': revision,
        'lesson-molda': revision,
        'lesson-pensa': revision,
      }),
    }),
  ),
  reserve: result(
    z.strictObject({
      revision: positive,
      formatVersion: positive,
      maxReadFormatVersion: positive.optional(),
      inventoryFloor: revision.optional(),
      storageKey: key,
      bytes,
      parts: z.array(part).max(128),
      numberedTicket: NumberedCreationTicketSchema.optional(),
      numberedTicketHash: hash.optional(),
      paletteTicket: PintaPaletteTicketSchema.optional(),
      studioSealTicket: StudioSealedTicketSchema.optional(),
    }),
  ),
  confirm: result(
    z.strictObject({
      item: summary,
      previousStorageKey: key.nullable(),
      releasedStorageKeys: z.array(key).max(129),
      numberedAck: NumberedCreationAckSchema.optional(),
      paletteHead: PintaPaletteHeadSchema.optional(),
      studioSeal: studioSeal.optional(),
    }),
  ),
  download: result(download),
  remove: result(
    z.strictObject({
      deleted: z.boolean(),
      storageKey: key.nullable(),
      storageKeys: z.array(key).max(129),
      revision,
      paletteHead: PintaPaletteHeadSchema.optional(),
      studioHead: StudioSealedHeadSchema.optional(),
    }),
  ),
  numberedIntent: result(
    z.discriminatedUnion('state', [
      z.strictObject({
        state: z.literal('pending'),
        ticket: NumberedCreationTicketSchema,
        ticketHash: hash,
      }),
      z.strictObject({ state: z.enum(['expired', 'superseded']), operationId: z.uuid() }),
      z.strictObject({ state: z.literal('committed'), ack: NumberedCreationAckSchema }),
    ]),
  ),
  paletteHead: result(
    z.strictObject({ paletteHead: PintaPaletteHeadSchema, download: paletteDownload.nullable() }),
  ),
  paletteTicket: result(
    z.discriminatedUnion('committed', [
      z.strictObject({ committed: z.literal(false), ticket: PintaPaletteTicketSchema }),
      z.strictObject({
        committed: z.literal(true),
        paletteHead: PintaPaletteHeadSchema,
        item: summary,
      }),
    ]),
  ),
  studioHead: result(z.strictObject({ studioHead: StudioSealedHeadSchema })),
  studioTicket: result(
    z.discriminatedUnion('committed', [
      z.strictObject({ committed: z.literal(false), ticket: StudioSealedTicketSchema }),
      studioSeal.extend({ committed: z.literal(true) }),
    ]),
  ),
}
export type NativeFreeReply<K extends keyof typeof NativeFreeReplies> = z.output<
  (typeof NativeFreeReplies)[K]
>
