import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { LearningDeliveryActorSchema } from '../learning-identity/delivery-actor'
import { LearningOwnReadReceiptSchema } from '../learning-identity/own-read-authority'
import { canonicalJson } from './content-fingerprint'
import { LessonCreationToolSchema } from './lesson-creation-intent'
import { CREATION_LIMITS } from './limits'
import {
  PintaLessonDraftSealProofSchema,
  PintaLessonDraftTicketSchema,
} from './pinta-lesson-storage'

/** Private member-shell -> Members transport. Never accepts a browser authority/frame. */
export const CURRENT_OWNED_LESSON_BASE_PATH = '/members/internal/lesson-creations/adult' as const
export const CurrentOwnedLessonOperationSchema = z.enum([
  'list',
  'download',
  'reserve',
  'confirm-prepare',
  'confirm',
  'remove',
  'pinta-seal-prepare',
  'pinta-seal-confirm',
])
export type CurrentOwnedLessonOperation = z.infer<typeof CurrentOwnedLessonOperationSchema>
export function currentOwnedLessonPath(operation: CurrentOwnedLessonOperation) {
  return `${CURRENT_OWNED_LESSON_BASE_PATH}/${CurrentOwnedLessonOperationSchema.parse(operation)}`
}
export const CurrentOwnedLessonActorSchema = LearningDeliveryActorSchema.unwrap().options[1]
export type CurrentOwnedLessonActor = z.infer<typeof CurrentOwnedLessonActorSchema>
const integer = z.number().int().nonnegative().max(2_147_483_647)
const revision = integer.positive()
const format = revision.max(65535)
const sha = z.string().regex(/^[a-f0-9]{64}$/)
const hashList = z.array(sha).max(CREATION_LIMITS.maxPartsPerItem)
const item = { tool: LessonCreationToolSchema, itemId: z.uuid() }
const bytes = integer.max(CREATION_LIMITS.maxItemBytes)
const text = (max: number) =>
  z
    .string()
    .max(max * 2)
    .refine((value) => Array.from(value).length <= max)
const part = z.strictObject({
  hash: sha,
  bytes,
  rev: revision,
  storageKey: z.string().min(1).max(2048),
})
export const CurrentOwnedLessonSummarySchema = z.strictObject({
  ...item,
  name: text(CREATION_LIMITS.maxNameChars),
  kind: text(CREATION_LIMITS.maxKindChars),
  itemUpdatedAt: InstantSchema,
  revision,
  formatVersion: format,
  bytes,
  thumb: z.string().max(CREATION_LIMITS.maxThumbChars).nullable(),
  syncedAt: InstantSchema,
  deletedAt: InstantSchema.nullable().optional(),
  contentFingerprint: z.string().nullable().optional(),
})
const committed = z.strictObject({
  item: CurrentOwnedLessonSummarySchema,
  previousStorageKey: z.string().nullable(),
  releasedStorageKeys: z.array(z.string()).max(CREATION_LIMITS.maxPartsPerItem + 1),
})
const request = <S extends z.ZodType>(input: S) =>
  z.strictObject({
    requestId: z.uuid(),
    actor: CurrentOwnedLessonActorSchema,
    input,
  })
export const CurrentOwnedLessonRequestSchemas = {
  list: request(
    z.strictObject({
      tool: LessonCreationToolSchema,
      limit: revision.max(500).optional(),
      cursor: z.string().min(1).max(1024).optional(),
    }),
  ),
  download: request(z.strictObject(item)),
  reserve: request(
    z.strictObject({
      ...item,
      name: text(CREATION_LIMITS.maxNameChars).min(1),
      kind: text(CREATION_LIMITS.maxKindChars).min(1),
      itemUpdatedAt: InstantSchema,
      bytes: bytes.positive(),
      thumb: z.string().max(CREATION_LIMITS.maxThumbChars).nullable().optional(),
      baseRevision: integer.optional(),
      formatVersion: format.optional(),
      maxReadFormatVersion: format.optional(),
      parts: z
        .array(
          z.strictObject({
            hash: sha,
            bytes: bytes.positive().optional(),
            upload: z.literal(true).optional(),
          }),
        )
        .max(CREATION_LIMITS.maxPartsPerItem)
        .optional(),
      fingerprint: z
        .string()
        .regex(/^v[12]:[a-f0-9]{64}$/)
        .nullable()
        .optional(),
    }),
  ),
  'confirm-prepare': request(z.strictObject({ ...item, revision })),
  confirm: request(
    z.strictObject({
      ...item,
      revision,
      uploadedParts: hashList.optional(),
      verifiedPartHashes: hashList.optional(),
      verifiedFormatVersion: format.optional(),
    }),
  ),
  remove: request(
    z.strictObject({ ...item, baseRevision: integer, maxFormatVersion: format.optional() }),
  ),
  'pinta-seal-prepare': request(
    z.strictObject({ tool: z.literal('lesson-pinta'), itemId: z.uuid(), revision }),
  ),
  'pinta-seal-confirm': request(
    z.strictObject({
      tool: z.literal('lesson-pinta'),
      itemId: z.uuid(),
      proof: PintaLessonDraftSealProofSchema,
    }),
  ),
} as const
export type CurrentOwnedLessonRequest<O extends CurrentOwnedLessonOperation> = z.infer<
  (typeof CurrentOwnedLessonRequestSchemas)[O]
>
export const CurrentOwnedLessonResultSchemas = {
  list: z.strictObject({
    audience: z.literal('adult'),
    items: z
      .array(
        z.union([
          CurrentOwnedLessonSummarySchema,
          z.strictObject({ itemId: z.uuid(), revision, deletedAt: InstantSchema }),
        ]),
      )
      .max(500),
    nextCursor: z.string().nullable(),
  }),
  download: z.strictObject({
    pintaLessonStorage: z.literal('pinta-lesson-sealed-v1').optional(),
    storageKey: z.string(),
    revision,
    bytes,
    summary: CurrentOwnedLessonSummarySchema,
    parts: z.array(part).max(CREATION_LIMITS.maxPartsPerItem),
  }),
  reserve: z.strictObject({
    pintaLessonStorage: z.literal('pinta-lesson-sealed-v1').optional(),
    revision,
    formatVersion: format,
    maxReadFormatVersion: format.optional(),
    inventoryFloor: integer.optional(),
    storageKey: z.string(),
    bytes,
    parts: z.array(part).max(CREATION_LIMITS.maxPartsPerItem),
  }),
  'confirm-prepare': z.strictObject({
    accepted: z.boolean(),
    revision,
    formatVersion: format,
    storageKey: z.string(),
    bytes,
    parts: z.array(part).max(CREATION_LIMITS.maxPartsPerItem),
  }),
  confirm: committed,
  remove: z.strictObject({
    deleted: z.boolean(),
    storageKey: z.string().nullable(),
    storageKeys: z.array(z.string()).max(CREATION_LIMITS.maxPartsPerItem + 1),
    revision: integer,
  }),
  'pinta-seal-prepare': z.discriminatedUnion('completed', [
    z.strictObject({ completed: z.literal(true), result: committed }),
    z.strictObject({ completed: z.literal(false), ticket: PintaLessonDraftTicketSchema }),
  ]),
  'pinta-seal-confirm': committed,
} as const
export type CurrentOwnedLessonResult<O extends CurrentOwnedLessonOperation> = z.infer<
  (typeof CurrentOwnedLessonResultSchemas)[O]
>

export function currentOwnedLessonReplySchema<O extends CurrentOwnedLessonOperation>(operation: O) {
  return z
    .strictObject({
      operation: z.literal(operation),
      request: CurrentOwnedLessonRequestSchemas[operation],
      receipt: LearningOwnReadReceiptSchema,
      generationCreatedAt: z.iso.datetime({ precision: 6 }),
      result: CurrentOwnedLessonResultSchemas[operation],
      resultHash: sha,
    })
    .superRefine((value, ctx) => {
      const actor = value.request.actor,
        authority = value.receipt.authority
      if (
        authority.sessionKind !== 'regular' ||
        authority.subject.kind !== 'adult_account' ||
        authority.subject.accountId !== actor.accountId ||
        authority.actor.userId !== actor.accountId ||
        authority.actor.sessionId !== actor.sessionId ||
        authority.jwtExpiresAt !== actor.sessionExpiresAt
      )
        ctx.addIssue({
          code: 'custom',
          message: 'A resposta não corresponde à sessão adulta original.',
        })
    })
}
export type CurrentOwnedLessonReply<O extends CurrentOwnedLessonOperation> = z.infer<
  ReturnType<typeof currentOwnedLessonReplySchema<O>>
>
/** Hash on the server; this leaf deliberately contains no server crypto import. */
export function canonicalCurrentOwnedLessonResult(value: unknown): string {
  return canonicalJson(value)
}
