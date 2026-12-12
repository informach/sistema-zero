import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { LearningDeliveryActorSchema } from '../learning-identity/delivery-actor'
import { LearningOwnReadReceiptSchema } from '../learning-identity/own-read-authority'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
  learningStorageCoordinates,
} from '../learning-identity/storage-identity'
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
export const CurrentOwnedLessonActorSchema = z.union([
  LearningDeliveryActorSchema.unwrap().options[1],
  LearningDeliveryActorSchema.unwrap().options[2],
])
export type CurrentOwnedLessonActor = z.infer<typeof CurrentOwnedLessonActorSchema>
/** Physical storage coordinates, independent from the account authenticating the request. */
export function currentOwnedLessonStorageCoordinates(identity: LearningStorageIdentity) {
  return {
    ...learningStorageCoordinates(identity),
    audience: identity.kind === 'adult_account' ? ('adult' as const) : ('kids' as const),
  }
}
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
/** O resultado de uma confirmação (direta ou dentro de `completed`), com as chaves liberadas. */
export const CurrentOwnedLessonCommittedSchema = committed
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
    audience: z.literal('adult').optional(),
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

export type CurrentOwnedLessonReply<O extends CurrentOwnedLessonOperation> = {
  operation: O
  request: CurrentOwnedLessonRequest<O>
  receipt: z.infer<typeof LearningOwnReadReceiptSchema>
  /** Only selected historical profiles need additional immutable origin coordinates. */
  identity?: LearningStorageIdentity
  generationCreatedAt: string
  result: CurrentOwnedLessonResult<O>
  resultHash: string
}
const replyEnvelope = z.strictObject({
  receipt: LearningOwnReadReceiptSchema,
  identity: LearningStorageIdentitySchema.optional(),
  generationCreatedAt: z.iso.datetime({ precision: 6 }),
  resultHash: sha,
})
function correlateReplyActor(
  value: {
    request: { actor: CurrentOwnedLessonActor }
    receipt: z.infer<typeof LearningOwnReadReceiptSchema>
    identity?: LearningStorageIdentity
  },
  ctx: z.RefinementCtx,
) {
  const actor = value.request.actor,
    authority = value.receipt.authority
  if (
    authority.actor.userId !== actor.accountId ||
    authority.actor.sessionId !== actor.sessionId ||
    authority.jwtExpiresAt !== actor.sessionExpiresAt ||
    (actor.kind === 'adult_account'
      ? authority.sessionKind !== 'regular' ||
        authority.subject.kind !== 'adult_account' ||
        authority.subject.accountId !== actor.accountId ||
        value.identity !== undefined
      : authority.sessionKind !== 'regular_profile' ||
        authority.subject.kind !== 'learner_profile' ||
        authority.subject.profileId !== actor.profileId ||
        value.identity?.kind !== 'learner_profile' ||
        value.identity.profileId !== actor.profileId)
  )
    ctx.addIssue({
      code: 'custom',
      message: 'A resposta não corresponde ao titular e ao sujeito originais.',
    })
}
// Concrete schemas preserve each operation/result relationship across Zod versions.
// The mapped port is checked per key, without asserting a generic parser's output.
const replySchemas: { [O in CurrentOwnedLessonOperation]: z.ZodType<CurrentOwnedLessonReply<O>> } =
  {
    list: replyEnvelope
      .extend({
        operation: z.literal('list'),
        request: CurrentOwnedLessonRequestSchemas.list,
        result: CurrentOwnedLessonResultSchemas.list,
      })
      .superRefine(correlateReplyActor),
    download: replyEnvelope
      .extend({
        operation: z.literal('download'),
        request: CurrentOwnedLessonRequestSchemas.download,
        result: CurrentOwnedLessonResultSchemas.download,
      })
      .superRefine(correlateReplyActor),
    reserve: replyEnvelope
      .extend({
        operation: z.literal('reserve'),
        request: CurrentOwnedLessonRequestSchemas.reserve,
        result: CurrentOwnedLessonResultSchemas.reserve,
      })
      .superRefine(correlateReplyActor),
    'confirm-prepare': replyEnvelope
      .extend({
        operation: z.literal('confirm-prepare'),
        request: CurrentOwnedLessonRequestSchemas['confirm-prepare'],
        result: CurrentOwnedLessonResultSchemas['confirm-prepare'],
      })
      .superRefine(correlateReplyActor),
    confirm: replyEnvelope
      .extend({
        operation: z.literal('confirm'),
        request: CurrentOwnedLessonRequestSchemas.confirm,
        result: CurrentOwnedLessonResultSchemas.confirm,
      })
      .superRefine(correlateReplyActor),
    remove: replyEnvelope
      .extend({
        operation: z.literal('remove'),
        request: CurrentOwnedLessonRequestSchemas.remove,
        result: CurrentOwnedLessonResultSchemas.remove,
      })
      .superRefine(correlateReplyActor),
    'pinta-seal-prepare': replyEnvelope
      .extend({
        operation: z.literal('pinta-seal-prepare'),
        request: CurrentOwnedLessonRequestSchemas['pinta-seal-prepare'],
        result: CurrentOwnedLessonResultSchemas['pinta-seal-prepare'],
      })
      .superRefine(correlateReplyActor),
    'pinta-seal-confirm': replyEnvelope
      .extend({
        operation: z.literal('pinta-seal-confirm'),
        request: CurrentOwnedLessonRequestSchemas['pinta-seal-confirm'],
        result: CurrentOwnedLessonResultSchemas['pinta-seal-confirm'],
      })
      .superRefine(correlateReplyActor),
  }
export function currentOwnedLessonReplySchema<O extends CurrentOwnedLessonOperation>(operation: O) {
  return replySchemas[operation]
}
/** Hash on the server; this leaf deliberately contains no server crypto import. */
export function canonicalCurrentOwnedLessonResult(value: unknown): string {
  return canonicalJson(value)
}
