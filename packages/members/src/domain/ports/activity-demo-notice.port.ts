import type {
  ActivityDemoNoticeRecipient,
  ActivityDemoNoticeRequest,
} from '@sistemazero/core/activity-demo-notice'
import type { DemoNoticeRecord, DemoNoticeWindow } from '../activity-demos/notice'

export type DemoNoticeMessage = Readonly<{
  id: string
  status: string
  deliveredAt: string | null
  recipient: { name: string; email: string | null }
  templateKey: string
}>
export interface DemoNoticeRecipientSource {
  read(
    request: ActivityDemoNoticeRequest,
    window: DemoNoticeWindow,
  ): Promise<ActivityDemoNoticeRecipient>
}
export interface DemoNoticeMessaging {
  lookup(record: DemoNoticeRecord, window: DemoNoticeWindow): Promise<DemoNoticeMessage | null>
  accept(record: DemoNoticeRecord, window: DemoNoticeWindow): Promise<DemoNoticeMessage>
}
