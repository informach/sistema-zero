import { z } from 'zod'
import { Sha256Schema, VersionSchema } from '../contracts'
import { LearnerCustodySchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import {
  ResolvedStaffConversationAuthorizationSchema,
  StaffConversationRequestSchema,
} from './conversation-authority'

export const StaffRecipientDirectoryQuerySchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('search'),
    q: z.string().trim().max(200).default(''),
    after: IdentityUuidSchema.nullable().default(null),
    limit: z.number().int().min(1).max(100).default(50),
  }),
  z.strictObject({
    kind: z.literal('select'),
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(100)
      .superRefine((ids, ctx) => {
        if (new Set(ids).size !== ids.length)
          ctx.addIssue({ code: 'custom', message: 'Perfis repetidos.' })
      }),
  }),
])
export const StaffRecipientDirectoryRequestSchema = z
  .strictObject({
    actor: StaffConversationRequestSchema.unwrap().shape.actor,
    query: StaffRecipientDirectoryQuerySchema,
  })
  .readonly()
export type StaffRecipientDirectoryRequest = z.infer<typeof StaffRecipientDirectoryRequestSchema>

export const StaffRecipientProfileFactsSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
    displayName: z.string().min(1).max(400),
    status: z.enum(['active', 'archived']),
    admissionState: z.enum(['pending', 'ready']),
    detailsVersion: VersionSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
    custody: LearnerCustodySchema.nullable(),
    familyState: z.enum(['active', 'recovery_pending', 'closed']).nullable(),
  })
  .superRefine((value, ctx) => {
    if ((value.custody?.kind === 'family_account') !== (value.familyState !== null))
      ctx.addIssue({
        code: 'custom',
        message: 'Estado familiar não corresponde à custódia explícita.',
      })
  })
export const StaffRecipientDirectoryRecordSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    profile: StaffRecipientProfileFactsSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.profile && value.profile.profileId !== value.profileId)
      ctx.addIssue({ code: 'custom', message: 'Fatos de outro perfil.' })
  })
const RecordsSchema = z.array(StaffRecipientDirectoryRecordSchema).max(100),
  PageSchema = z.strictObject({
    total: z.number().int().nonnegative(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
export type StaffRecipientDirectoryRecord = z.infer<typeof StaffRecipientDirectoryRecordSchema>

/** Minimal current facts only; does not select audience eligibility, classify history or grant attendance. */
export const StaffRecipientDirectorySchema = z
  .strictObject({
    source: z.literal('staff-recipient-directory-v1'),
    request: StaffRecipientDirectoryRequestSchema,
    operator: ResolvedStaffConversationAuthorizationSchema.readonly(),
    records: RecordsSchema,
    page: PageSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((value, ctx) => {
    const { request, operator, records, page } = value,
      query = request.query
    if (
      operator.request.action !== 'read' ||
      operator.request.actor.userId !== request.actor.userId ||
      operator.request.actor.sessionId !== request.actor.sessionId
    )
      ctx.addIssue({ code: 'custom', message: 'Operador não corresponde ao pedido.' })
    if (query.kind === 'select') {
      if (
        records.length !== query.profileIds.length ||
        records.some((record, index) => record.profileId !== query.profileIds[index]) ||
        page.nextCursor !== null ||
        page.total !== records.filter((record) => record.profile !== null).length
      )
        ctx.addIssue({ code: 'custom', message: 'Seleção não corresponde ao pedido.' })
    } else {
      const last = records[records.length - 1]
      if (
        records.length > query.limit ||
        page.total < records.length ||
        records.some(
          (record, index) =>
            record.profile?.status !== 'active' ||
            (query.after !== null && record.profileId <= query.after) ||
            (index > 0 && record.profileId <= (records[index - 1]?.profileId ?? '')),
        ) ||
        (page.nextCursor !== null &&
          (page.nextCursor !== last?.profileId ||
            records.length !== query.limit ||
            page.total <= records.length))
      )
        ctx.addIssue({ code: 'custom', message: 'Página não corresponde ao pedido.' })
    }
  })
  .readonly()
export type StaffRecipientDirectory = z.infer<typeof StaffRecipientDirectorySchema>

/** Explicit versioned projection; hash is integrity, not a signature or a reusable permission. */
export function canonicalStaffRecipientDirectorySnapshot(input: {
  records: unknown
  page: unknown
}) {
  return JSON.stringify({
    purpose: 'staff_recipient_directory_snapshot_v1',
    records: RecordsSchema.parse(input.records),
    page: PageSchema.parse(input.page),
  })
}
