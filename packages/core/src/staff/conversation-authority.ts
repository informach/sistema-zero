import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema, TEAM_ROLES } from '../identity'

/** Private Auth request from the authenticated staff boundary; never browser-supplied authority. */
export const StaffConversationRequestSchema = z
  .strictObject({
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
    action: z.enum(['read', 'reply', 'manage']),
  })
  .readonly()
export type StaffConversationRequest = z.infer<typeof StaffConversationRequestSchema>

/** Current global staff session only. Members must also authorize the resource and its attendance scope. */
export const ResolvedStaffConversationAuthorizationSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: StaffConversationRequestSchema,
    role: z.enum(TEAM_ROLES),
    userVersion: z.number().int().min(0).max(2_147_483_647),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de autoridade inconsistente.' })
  })
export const StaffConversationAuthorizationSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: StaffConversationRequestSchema }),
    ResolvedStaffConversationAuthorizationSchema,
  ])
  .readonly()
export type StaffConversationAuthorization = z.infer<typeof StaffConversationAuthorizationSchema>
export type ResolvedStaffConversationAuthorization = z.infer<
  typeof ResolvedStaffConversationAuthorizationSchema
>
