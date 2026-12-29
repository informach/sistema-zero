import type {
  ActivityDemoNoticeRecipient,
  ActivityDemoNoticeRequest,
} from '@sistemazero/core/activity-demo-notice'

/** Only the owner of the private adult work; no family/child or historical recipient fallback. */
export interface ActivityDemoNoticeRecipientReader {
  read(request: ActivityDemoNoticeRequest): Promise<ActivityDemoNoticeRecipient>
}
