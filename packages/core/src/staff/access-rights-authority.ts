import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema, TEAM_ROLES } from '../identity'

/** Purpose-bound session attestation; does not borrow conversation or learner authority. */
export const StaffAccessRightsRequestSchema = z
  .strictObject({
    purpose: z.literal('access_rights_admin'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
    action: z.enum(['read', 'grant_manual', 'revoke_manual', 'migrate_legacy']),
  })
  .readonly()
export type StaffAccessRightsRequest = z.infer<typeof StaffAccessRightsRequestSchema>

export const ResolvedStaffAccessRightsAuthorizationSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: StaffAccessRightsRequestSchema,
    role: z.enum(TEAM_ROLES),
    userVersion: z.number().int().min(0).max(2147483647),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const from = Date.parse(value.checkedAt),
      until = Date.parse(value.validUntil)
    if (until <= from || until > from + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de autoridade inconsistente.' })
  })
export const StaffAccessRightsAuthorizationSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: StaffAccessRightsRequestSchema }),
    ResolvedStaffAccessRightsAuthorizationSchema,
  ])
  .readonly()
export type StaffAccessRightsAuthorization = z.infer<typeof StaffAccessRightsAuthorizationSchema>
export type ResolvedStaffAccessRightsAuthorization = z.infer<
  typeof ResolvedStaffAccessRightsAuthorizationSchema
>
