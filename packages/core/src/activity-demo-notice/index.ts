import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const DEMO_RETENTION_NOTICE_PURPOSE = 'demo_retention_notice_v1'
export const DEMO_RETENTION_RECIPIENT_PATH = '/auth/internal/activity-demo-retention-recipient'
export const ActivityDemoNoticeRequestSchema = z
  .strictObject({
    purpose: z.literal(DEMO_RETENTION_NOTICE_PURPOSE),
    operationId: IdentityUuidSchema,
    accountId: IdentityUuidSchema,
    demoId: IdentityUuidSchema,
    coverageEndedAt: InstantSchema,
    retentionEligibleAt: InstantSchema,
  })
  .readonly()
export type ActivityDemoNoticeRequest = z.infer<typeof ActivityDemoNoticeRequestSchema>
export const ActivityDemoNoticeRecipientSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('denied'), request: ActivityDemoNoticeRequestSchema }),
  z
    .strictObject({
      state: z.literal('resolved'),
      request: ActivityDemoNoticeRequestSchema,
      accountCreatedAt: z.iso.datetime({ precision: 6 }),
      userVersion: z.number().int().min(0).max(2147483647),
      recipient: z.strictObject({ email: z.email().max(320), name: z.string().min(1).max(200) }),
      checkedAt: InstantSchema,
      validUntil: InstantSchema,
    })
    .superRefine((value, ctx) => {
      const start = Date.parse(value.checkedAt),
        end = Date.parse(value.validUntil)
      if (end <= start || end > start + 2000)
        ctx.addIssue({ code: 'custom', message: 'Janela do destinatário inválida.' })
    }),
])
export type ActivityDemoNoticeRecipient = z.infer<typeof ActivityDemoNoticeRecipientSchema>
