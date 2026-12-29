import {
  ActivityDemoNoticeRequestSchema,
  DEMO_RETENTION_RECIPIENT_PATH,
} from '@sistemazero/core/activity-demo-notice'
import { Elysia, t } from 'elysia'
import type { ActivityDemoNoticeRecipientReader } from '../../../domain/ports/activity-demo-notice-recipient.port'
import { requireInternalToken } from '../internal-auth'

export function activityDemoNoticeRecipientRoutes(deps: {
  reader: ActivityDemoNoticeRecipientReader
  internalToken: string | undefined
}) {
  return new Elysia().post(
    DEMO_RETENTION_RECIPIENT_PATH,
    async ({ body, headers, set }) => {
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      const parsed = ActivityDemoNoticeRequestSchema.safeParse(body)
      if (!parsed.success) {
        set.status = 400
        return { error: { code: 'VALIDATION_ERROR', message: 'Pedido de destinatário inválido.' } }
      }
      try {
        return await deps.reader.read(parsed.data)
      } catch {
        // Do not log database query/parameters or disclose the recipient through a failure.
        set.status = 503
        return {
          error: {
            code: 'DEMO_NOTICE_RECIPIENT_UNAVAILABLE',
            message: 'Destinatário indisponível.',
          },
        }
      }
    },
    { body: t.Unknown() },
  )
}
