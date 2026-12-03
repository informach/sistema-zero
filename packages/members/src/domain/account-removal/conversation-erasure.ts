import { InstantSchema, Sha256Schema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import { canonicalJson } from '../shared/stable-json'

/** Publicly explainable redaction, never represented as the original free text. */
export const ERASED_CONVERSATION_REASON = 'Texto removido pelo encerramento do namespace adulto.'
const redaction = z.strictObject({
  kind: z.enum(['classification', 'import', 'backup', 'plan', 'source_operation']),
  id: IdentityUuidSchema,
  originalRecordHash: Sha256Schema,
  redactedRecordHash: Sha256Schema,
})
export const ConversationAdultErasureRecordSchema = z
  .strictObject({
    version: z.literal('members-conversation-erasure-v1'),
    operationId: IdentityUuidSchema,
    conversationId: IdentityUuidSchema,
    targetAccountId: IdentityUuidSchema,
    purposeHash: Sha256Schema,
    requestHash: Sha256Schema,
    namespace: z.literal('adult_account'),
    kind: z.enum(['native', 'imported']),
    redactions: z.array(redaction),
    nativeHash: Sha256Schema,
    legacy: z
      .strictObject({
        importId: IdentityUuidSchema,
        planId: IdentityUuidSchema,
        classificationId: IdentityUuidSchema,
        sourceHash: Sha256Schema,
        targetHash: Sha256Schema,
        importResultHash: Sha256Schema,
        importRequestHash: Sha256Schema,
        importActorId: IdentityUuidSchema,
        importedAt: InstantSchema,
        messageCount: z.number().int().nonnegative(),
        staffReadCount: z.number().int().nonnegative(),
        redactedImportRecordHash: Sha256Schema,
        classificationIds: z.array(IdentityUuidSchema),
      })
      .nullable(),
    deleted: z.strictObject({
      nativeMessages: z.number().int().nonnegative(),
      nativeStaffReads: z.number().int().nonnegative(),
      legacyMessages: z.number().int().nonnegative(),
      legacyStaffReads: z.number().int().nonnegative(),
    }),
    purgedAt: InstantSchema,
  })
  .superRefine((value, ctx) => {
    if ((value.kind === 'imported') !== (value.legacy !== null))
      ctx.addIssue({ code: 'custom', message: 'Raiz de remoção inconsistente.' })
    if (
      new Set(value.redactions.map((item) => `${item.kind}:${item.id}`)).size !==
      value.redactions.length
    )
      ctx.addIssue({ code: 'custom', message: 'Provas de redação repetidas.' })
  })
export type ConversationAdultErasureRecord = z.infer<typeof ConversationAdultErasureRecordSchema>
/** Includes every persisted field, with Date normalization; never persists the source material. */
export function conversationErasureHash(value: unknown) {
  return sha256Hex(canonicalJson(value))
}
