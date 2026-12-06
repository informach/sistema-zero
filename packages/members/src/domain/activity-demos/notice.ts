import { ActivityDemoNoticeRequestSchema } from '@sistemazero/core/activity-demo-notice'
import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ParentAuthorityUnavailableError } from '../parent-controls/errors'

export const DEMO_NOTICE_TEMPLATE = 'activity-demo-retention'
export const DEMO_NOTICE_POLICY = 'activity-demo-retention-notice-30-days-v1'
export const DEMO_NOTICE_LEAD_MS = 30 * 86_400_000
export const DemoNoticeRecordSchema = z.strictObject({
  version: z.literal(1),
  policy: z.literal(DEMO_NOTICE_POLICY),
  request: ActivityDemoNoticeRequestSchema,
  accountCreatedAt: z.iso.datetime({ precision: 6 }),
  recipient: z.strictObject({ name: z.string().min(1).max(200), email: z.email().max(320) }),
  variables: z.record(z.string(), z.string()),
  status: z.enum(['prepared', 'accepted', 'delivered']),
  messageId: IdentityUuidSchema.nullable(),
  deliveredAt: InstantSchema.nullable(),
})
export type DemoNoticeRecord = z.infer<typeof DemoNoticeRecordSchema>
/** Exact recipient normalization performed by Message.create (email channel). */
export const normalizeDemoNoticeRecipient = (recipient: { name: string; email: string }) => ({
  name: recipient.name.trim(),
  email: recipient.email.trim().toLowerCase(),
})

/** Original local execution budget, not a new data authority and never serialized as permission. */
export class DemoNoticeWindow {
  private last: number
  private deadline: number
  private closed = false
  constructor(private readonly clock: () => Date) {
    this.last = clock().getTime()
    this.deadline = this.last + 2000
    this.assertCurrent()
  }
  assertCurrent = () => {
    const now = this.clock().getTime()
    if (this.closed || !Number.isFinite(now) || now < this.last || now >= this.deadline) {
      this.closed = true
      throw new ParentAuthorityUnavailableError()
    }
    this.last = now
    return now
  }
  narrow(checkedAt: string, validUntil: string) {
    const now = this.assertCurrent(),
      checked = Date.parse(checkedAt),
      until = Date.parse(validUntil)
    if (
      !Number.isFinite(checked) ||
      !Number.isFinite(until) ||
      checked > now ||
      until <= checked ||
      until > checked + 2000
    ) {
      this.closed = true
      throw new ParentAuthorityUnavailableError()
    }
    this.deadline = Math.min(this.deadline, until)
    this.assertCurrent()
  }
  remainingMs() {
    return Math.max(1, Math.floor(this.deadline - this.assertCurrent()))
  }
}
