import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { LearnerCustodySchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'

export const ConversationDeliveryLifecycleRequestSchema = z
  .strictObject({
    purpose: z.literal('conversation_delivery'),
    operationId: IdentityUuidSchema,
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(50)
      .superRefine((ids, ctx) => {
        if (new Set(ids).size !== ids.length)
          ctx.addIssue({ code: 'custom', message: 'Perfis repetidos.' })
      }),
  })
  .readonly()
export type ConversationDeliveryLifecycleRequest = z.infer<
  typeof ConversationDeliveryLifecycleRequestSchema
>
const ProfileSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  creatorAccountSnapshotId: IdentityUuidSchema,
  status: z.enum(['active', 'archived']),
  admissionState: z.enum(['pending', 'ready']),
  detailsVersion: VersionSchema,
  createdAt: z.iso.datetime({ precision: 6 }),
  custody: LearnerCustodySchema.nullable(),
})
export const ConversationDeliveryLifecycleRecordSchema = z
  .strictObject({ profileId: IdentityUuidSchema, profile: ProfileSchema.nullable() })
  .superRefine((value, ctx) => {
    if (value.profile && value.profileId !== value.profile.profileId)
      ctx.addIssue({ code: 'custom', message: 'Fatos de outro perfil.' })
  })
const RecordsSchema = z.array(ConversationDeliveryLifecycleRecordSchema).min(1).max(50)
export type ConversationDeliveryLifecycleRecord = z.infer<
  typeof ConversationDeliveryLifecycleRecordSchema
>

/** Facts for an actual Members delivery operation. Not approval that such a job exists or may execute. */
export const ConversationDeliveryLifecycleSchema = z
  .strictObject({
    source: z.literal('auth-conversation-delivery-lifecycle-v1'),
    request: ConversationDeliveryLifecycleRequestSchema,
    records: RecordsSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de fatos inconsistente.' })
    if (
      value.records.length !== value.request.profileIds.length ||
      value.records.some((row, index) => row.profileId !== value.request.profileIds[index])
    )
      ctx.addIssue({ code: 'custom', message: 'Seleção não corresponde ao pedido.' })
  })
  .readonly()
export type ConversationDeliveryLifecycle = z.infer<typeof ConversationDeliveryLifecycleSchema>
export function canonicalConversationDeliveryLifecycle(input: {
  request: unknown
  records: unknown
}) {
  return JSON.stringify({
    purpose: 'conversation_delivery_lifecycle_snapshot_v1',
    request: ConversationDeliveryLifecycleRequestSchema.parse(input.request),
    records: RecordsSchema.parse(input.records),
  })
}
