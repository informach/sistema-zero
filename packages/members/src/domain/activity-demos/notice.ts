import { ActivityDemoNoticeRequestSchema } from '@sistemazero/core/activity-demo-notice'
import {
  type AuthorityWindowClock,
  createAuthorityWindow,
  InstantSchema,
} from '@sistemazero/core/contracts'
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
  readonly #window: AuthorityWindowClock
  constructor(clock: () => Date) {
    this.#window = createAuthorityWindow({
      clock,
      unavailable: () => new ParentAuthorityUnavailableError(),
    })
    this.assertCurrent()
  }
  get authorityWindow() {
    this.assertCurrent()
    return this.#window
  }
  assertCurrent = () => this.#window.current().getTime()
  narrow(checkedAt: string, validUntil: string) {
    this.#window.narrowFrame({ checkedAt, validUntil })
  }
  remainingMs() {
    return this.#window.remainingMs()
  }
}
