import { CONTENT_FINGERPRINT_PATTERN } from '@sistemazero/core/creations'
import { FreeToolSelectionSchema } from '@sistemazero/core/creations/free-tool-access'
import {
  NumberedCreationAcceptanceSchema,
  NumberedCreationProofSchema,
} from '@sistemazero/core/creations/numbered-intent'
import {
  PintaPaletteBaseSchema,
  PintaPaletteCommitProofSchema,
} from '@sistemazero/core/creations/pinta-palette-writer'
import {
  STUDIO_SEALED_LEGACY_READER,
  STUDIO_SEALED_STORAGE_READER,
  StudioSealedRequirementsSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  StudioSealedBaseSchema,
  StudioSealedCommitProofSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { PedagogicalVerifiedContentSchema } from '@sistemazero/core/pedagogical-events'
import { z } from 'zod'
import type { CreationSummary } from '../../../domain/creations/creation'

const tool = z.enum(['studio', 'pinta', 'molda', 'sonora'])
const itemId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const revision = z.number().int().min(0).max(2_147_483_647)
const format = z.number().int().min(1).max(65_535)
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const bytes = z
  .number()
  .int()
  .positive()
  .max(40 * 1024 * 1024)
const selection = { tool, catalogAudience: z.enum(['kids', 'adult']) }
const item = { ...selection, itemId }
const envelope = <T extends z.ZodType>(input: T) =>
  z.strictObject({ actor: LearningDeliveryActorSchema, input })

/** Private commands only: no accountId/role/privileged or lesson-tool aliases. */
export const NativeFreeInspectBodySchema = envelope(
  FreeToolSelectionSchema.unwrap()
    .extend({ operation: z.literal('inspect') })
    .readonly(),
)
export const NativeFreeListBodySchema = envelope(
  z.strictObject({
    ...selection,
    cursor: z.string().min(1).max(512).optional(),
    limit: z.number().int().min(1).max(500).optional(),
  }),
)
export const NativeFreeUsageBodySchema = envelope(z.strictObject(selection))
export const NativeFreeReserveBodySchema = envelope(
  z.strictObject({
    ...item,
    name: z.string().min(1).max(120),
    kind: z.string().min(1).max(40),
    itemUpdatedAt: z.iso.datetime({ offset: true }),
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
)
export const NativeFreeConfirmBodySchema = envelope(
  z.strictObject({
    ...item,
    revision: revision.min(1),
    uploadedParts: z.array(hash).max(128).optional(),
    verifiedPartHashes: z.array(hash).max(128).optional(),
    verifiedFormatVersion: format.optional(),
    pedagogicalContent: PedagogicalVerifiedContentSchema.optional(),
    numberedProof: NumberedCreationProofSchema.optional(),
    paletteProof: PintaPaletteCommitProofSchema.optional(),
    studioProof: StudioSealedCommitProofSchema.optional(),
  }),
)
export const NativeFreeDownloadBodySchema = envelope(
  z.strictObject({
    ...item,
    studioReader: z.enum([STUDIO_SEALED_STORAGE_READER, STUDIO_SEALED_LEGACY_READER]).optional(),
  }),
)
export const NativeFreeRemoveBodySchema = envelope(
  z.strictObject({
    ...item,
    baseRevision: revision,
    maxFormatVersion: format.optional(),
    paletteWrite: PintaPaletteBaseSchema.optional(),
    studioSeal: StudioSealedBaseSchema.optional(),
  }),
)
export const NativeFreeNumberedIntentBodySchema = envelope(
  z.strictObject({
    ...selection,
    tool: z.enum(['pinta', 'molda', 'sonora']),
    itemId,
    operationId: z.uuid(),
  }),
)
export const NativeFreePaletteHeadBodySchema = envelope(
  z.strictObject({ catalogAudience: selection.catalogAudience }),
)
export const NativeFreePaletteTicketBodySchema = envelope(
  z.strictObject({
    catalogAudience: selection.catalogAudience,
    nonce: z.uuid(),
    revision: revision.min(1),
  }),
)
export const NativeFreeStudioHeadBodySchema = envelope(
  z.strictObject({ catalogAudience: selection.catalogAudience, itemId }),
)
export const NativeFreeStudioTicketBodySchema = envelope(
  z.strictObject({
    catalogAudience: selection.catalogAudience,
    itemId,
    nonce: z.uuid(),
    revision: revision.min(1),
  }),
)

/** Domain dates cross HTTP as ISO strings, including tombstones and committed CAS tickets. */
export function nativeFreeCreationSummary(item: CreationSummary) {
  return {
    ...item,
    itemUpdatedAt: item.itemUpdatedAt.toISOString(),
    syncedAt: item.syncedAt.toISOString(),
    ...(item.deletedAt === undefined ? {} : { deletedAt: item.deletedAt?.toISOString() ?? null }),
  }
}
export function nativeFreeCreationListItem(
  item: CreationSummary | Pick<CreationSummary, 'itemId' | 'revision' | 'deletedAt'>,
) {
  return 'itemUpdatedAt' in item
    ? nativeFreeCreationSummary(item)
    : {
        itemId: item.itemId,
        revision: item.revision,
        ...(item.deletedAt === undefined
          ? {}
          : { deletedAt: item.deletedAt?.toISOString() ?? null }),
      }
}
