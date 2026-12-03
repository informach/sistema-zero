import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearnerStorageIdentitySchema } from '../learning-identity'

const key = z.strictObject({ guardianId: IdentityUuidSchema, profileId: IdentityUuidSchema })
const window = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .refine(
    (value) =>
      Date.parse(value.validUntil) > Date.parse(value.checkedAt) &&
      Date.parse(value.validUntil) <= Date.parse(value.checkedAt) + 2000,
  )
const subject = z.strictObject({
  identity: LearnerStorageIdentitySchema,
  generationCreatedAt: z.iso.datetime({ precision: 6 }),
})
export const ParentReportCandidatesQuerySchema = z.strictObject({
  purpose: z.literal('weekly_parent_report_candidates_v1'),
  after: key.nullable(),
  limit: z.number().int().min(1).max(100),
})
export type ParentReportCandidatesQuery = z.infer<typeof ParentReportCandidatesQuerySchema>
export const ParentReportCandidatePageSchema = z
  .strictObject({
    candidates: z.array(key).max(100),
    nextCursor: key.nullable(),
  })
  .superRefine((page, context) => {
    const keys = page.candidates.map((value) => `${value.guardianId}:${value.profileId}`)
    if (keys.some((value, index) => index > 0 && value <= (keys[index - 1] ?? '')))
      context.addIssue({ code: 'custom', message: 'Candidatos repetidos ou fora da ordem.' })
    if (
      page.nextCursor &&
      `${page.nextCursor.guardianId}:${page.nextCursor.profileId}` !== keys.at(-1)
    )
      context.addIssue({ code: 'custom', message: 'Cursor não corresponde à página.' })
  })
export type ParentReportCandidatePage = z.infer<typeof ParentReportCandidatePageSchema>
export const ParentReportAuthorizationRequestSchema = z
  .strictObject({
    purpose: z.literal('weekly_parent_report_v1'),
    operationId: IdentityUuidSchema,
    guardianId: IdentityUuidSchema,
    profileIds: z.array(IdentityUuidSchema).min(1).max(100),
    window,
  })
  .superRefine((request, context) => {
    if (new Set(request.profileIds).size !== request.profileIds.length)
      context.addIssue({ code: 'custom', message: 'Perfil repetido no pedido.' })
  })
  .readonly()
export type ParentReportAuthorizationRequest = z.infer<
  typeof ParentReportAuthorizationRequestSchema
>
export const ParentReportAuthorizationResultSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('denied') }),
  z.strictObject({
    state: z.literal('authorized'),
    recipient: z.strictObject({
      accountId: IdentityUuidSchema,
      email: z.email(),
      name: z.string().min(1),
      generationCreatedAt: z.iso.datetime({ precision: 6 }),
    }),
    children: z
      .array(
        z.strictObject({
          ...subject.shape,
          name: z.string().min(1),
          authorizationVersion: VersionSchema,
          basis: z.enum(['guardian', 'legacy_private']),
        }),
      )
      .min(1)
      .max(100),
  }),
])
export const ParentReportAuthorizationSchema = z
  .strictObject({
    source: z.literal('auth-weekly-parent-report-v1'),
    request: ParentReportAuthorizationRequestSchema,
    result: ParentReportAuthorizationResultSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((frame, context) => {
    if (
      Date.parse(frame.validUntil) <= Date.parse(frame.request.window.checkedAt) ||
      Date.parse(frame.validUntil) > Date.parse(frame.request.window.validUntil)
    )
      context.addIssue({ code: 'custom', message: 'Prazo divergente da operação original.' })
    if (frame.result.state !== 'authorized') return
    const ids = frame.result.children.map((child) => child.identity.profileId)
    if (
      frame.result.recipient.accountId !== frame.request.guardianId ||
      ids.length !== frame.request.profileIds.length ||
      new Set(ids).size !== ids.length ||
      ids.some((id, index) => id !== frame.request.profileIds[index])
    )
      context.addIssue({
        code: 'custom',
        message: 'Destinatário ou conjunto de perfis divergente.',
      })
  })
  .readonly()
export type ParentReportAuthorization = z.infer<typeof ParentReportAuthorizationSchema>
export function canonicalParentReportAuthorization(input: { request: unknown; result: unknown }) {
  return JSON.stringify({
    purpose: 'weekly_parent_report_snapshot_v1',
    request: ParentReportAuthorizationRequestSchema.parse(input.request),
    result: ParentReportAuthorizationResultSchema.parse(input.result),
  })
}
