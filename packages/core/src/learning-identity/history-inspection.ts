import { z } from 'zod'
import { Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '../identity'
import {
  ResolvedStaffConversationAuthorizationSchema,
  StaffConversationRequestSchema,
} from '../staff/conversation-authority'

const ExactInstant = z.iso.datetime({ precision: 6 })
export const HistoryIdentityInspectionRequestSchema = z
  .strictObject({
    actor: StaffConversationRequestSchema.unwrap().shape.actor,
    ids: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(200)
      .superRefine((ids, ctx) => {
        if (new Set(ids).size !== ids.length)
          ctx.addIssue({ code: 'custom', message: 'IDs repetidos.' })
      })
      .readonly(),
  })
  .readonly()
export type HistoryIdentityInspectionRequest = z.infer<
  typeof HistoryIdentityInspectionRequestSchema
>

export const HistoryIdentityRecordSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    account: z
      .strictObject({
        id: IdentityUuidSchema,
        createdAt: ExactInstant,
        status: z.enum(['active', 'pending', 'suspended', 'blocked']),
        version: z.number().int().min(0).max(2_147_483_647),
        removalMarked: z.boolean(),
      })
      .nullable(),
    profile: z
      .strictObject({
        id: IdentityUuidSchema,
        recordCreatorAccountId: IdentityUuidSchema,
        createdAt: ExactInstant,
        status: z.enum(['active', 'archived']),
        detailsVersion: VersionSchema,
      })
      .nullable(),
    creation: z
      .strictObject({
        profileId: IdentityUuidSchema,
        creatorAccountId: IdentityUuidSchema,
        requestId: IdentityUuidSchema,
        createdAt: ExactInstant,
      })
      .nullable(),
  })
  .superRefine((record, ctx) => {
    if (
      (record.account && record.account.id !== record.id) ||
      (record.profile && record.profile.id !== record.id) ||
      (record.creation && (record.creation.profileId !== record.id || !record.profile))
    )
      ctx.addIssue({ code: 'custom', message: 'Fontes de outra identidade.' })
  })
export const HistoryIdentityRecordsSchema = z.array(HistoryIdentityRecordSchema).min(1).max(200)
export type HistoryIdentityRecord = z.infer<typeof HistoryIdentityRecordSchema>

/** Facts for explicit historical review. Presence, absence and coexistence are not classification or authority. */
export const HistoryIdentityInspectionSchema = z
  .strictObject({
    request: HistoryIdentityInspectionRequestSchema,
    operator: ResolvedStaffConversationAuthorizationSchema.readonly(),
    records: HistoryIdentityRecordsSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((value, ctx) => {
    const operator = value.operator
    if (
      !(TEAM_ADMIN_ROLES as readonly string[]).includes(operator.role) ||
      operator.request.action !== 'manage' ||
      operator.request.actor.userId !== value.request.actor.userId ||
      operator.request.actor.sessionId !== value.request.actor.sessionId ||
      value.records.length !== value.request.ids.length ||
      value.records.some((row, index) => row.id !== value.request.ids[index])
    )
      ctx.addIssue({ code: 'custom', message: 'Inspeção ou operador não correspondem ao pedido.' })
  })
  .readonly()
export type HistoryIdentityInspection = z.infer<typeof HistoryIdentityInspectionSchema>

/** Fixed schema/key order and exact SQL timestamp strings; no Date conversion or source resolution. */
export function canonicalHistoryIdentityRecords(input: unknown): string {
  return JSON.stringify(HistoryIdentityRecordsSchema.parse(input))
}
