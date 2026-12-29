import { Sha256Schema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ConversationDeliveryLifecycleRecord } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

export const BroadcastSelectionSchema = z
  .strictObject({
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .superRefine((ids, ctx) => {
        if (ids.some((id, index) => index > 0 && id <= (ids[index - 1] ?? '')))
          ctx.addIssue({ code: 'custom', message: 'A seleção precisa ser única e ordenada.' })
      }),
  })
  .readonly()
export const PrepareSystemTeamBroadcastSchema = z.strictObject({
  id: IdentityUuidSchema,
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(8000),
  /** Immutable server-selected cohort. Missing only from prepared historical/internal ledgers. */
  selection: BroadcastSelectionSchema.optional(),
  /** Supplied by the trusted staff boundary, never taken as proof of authorship. */
  authorName: z.string().max(200).nullable(),
  audience: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('student'), profileId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('course'), courseId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('kids') }),
  ]),
})
export type PrepareSystemTeamBroadcast = z.infer<typeof PrepareSystemTeamBroadcastSchema>
export const AppendSystemTeamBroadcastRecipientsSchema = z.strictObject({
  broadcastId: IdentityUuidSchema,
  profileIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(50)
    .superRefine((ids, ctx) => {
      if (new Set(ids).size !== ids.length)
        ctx.addIssue({ code: 'custom', message: 'Perfis repetidos.' })
    }),
})
export type AppendSystemTeamBroadcastRecipients = z.infer<
  typeof AppendSystemTeamBroadcastRecipientsSchema
>
export const ConfirmSystemTeamBroadcastSchema = z.strictObject({
  broadcastId: IdentityUuidSchema,
  expectedManifestHash: Sha256Schema,
  expectedRecipients: z.number().int().positive().max(2_147_483_647),
})
export type ConfirmSystemTeamBroadcast = z.infer<typeof ConfirmSystemTeamBroadcastSchema>
export type SystemTeamBroadcastProfile = NonNullable<ConversationDeliveryLifecycleRecord['profile']>
export type SystemTeamBroadcastCancellation =
  | 'profile_missing'
  | 'profile_archived'
  | 'admission_pending'
  | 'custody_changed'
  | 'identity_changed'
  | 'profile_erased'
  | 'author_removed'
  | 'cancelled_by_author'
  | 'license_ended'
  | 'course_unavailable'
  | 'learning_locked'
export interface SystemTeamBroadcastPreview {
  id: string
  state: 'draft' | 'confirmed' | 'cancelled'
  manifestHash: string
  recipients: number
  pending: number
  delivered: number
  cancelled: number
  read: number
}
export interface SystemTeamBroadcastDeliveryResult {
  profileId: string
  status: 'pending' | 'delivered' | 'cancelled'
  reason: SystemTeamBroadcastCancellation | null
}
export interface SystemTeamBroadcastMessageRequest {
  purpose: 'system_team_broadcast_delivery_v1'
  broadcastId: string
  profileId: string
  messageId: string
}
export class SystemTeamBroadcastConflictError extends DomainError {
  readonly code = 'SYSTEM_TEAM_BROADCAST_CONFLICT'
  constructor() {
    super('Este envio mudou ou não está disponível. Recarregue a prévia.')
  }
}
