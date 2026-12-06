import {
  ActivityDemoNoticeRecipientSchema,
  DEMO_RETENTION_RECIPIENT_PATH,
} from '@sistemazero/core/activity-demo-notice'
import { canonicalJson } from '@sistemazero/core/creations'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import type { DemoNoticeRecord, DemoNoticeWindow } from '../../domain/activity-demos/notice'
import { DEMO_NOTICE_TEMPLATE } from '../../domain/activity-demos/notice'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type {
  DemoNoticeMessage,
  DemoNoticeMessaging,
  DemoNoticeRecipientSource,
} from '../../domain/ports/activity-demo-notice.port'

const MessageSchema = z.object({
  id: z.uuid(),
  channel: z.literal('email'),
  templateKey: z.literal(DEMO_NOTICE_TEMPLATE),
  status: z.enum([
    'QUEUED',
    'SCHEDULED',
    'SENDING',
    'SENT',
    'DELIVERED',
    'READ',
    'FAILED',
    'SUPPRESSED',
  ]),
  recipient: z.object({ name: z.string(), email: z.email().nullable() }),
  deliveredAt: z.iso.datetime().nullable(),
  readAt: z.iso.datetime().nullable(),
})
export const DemoNoticeIntentStatusSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('missing') }),
  z.strictObject({ state: z.literal('found'), message: MessageSchema }),
])

export function createActivityDemoNoticeHttpGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  clock: () => Date
  fetchImpl?: (input: string | URL | Request, init?: RequestInit) => Promise<Response>
}): { recipient: DemoNoticeRecipientSource; messaging: DemoNoticeMessaging } {
  async function post(
    path: string,
    body: unknown,
    window: DemoNoticeWindow,
    idempotencyKey?: string,
  ) {
    const raw = JSON.stringify(body),
      ts = Math.floor(options.clock().getTime() / 1000)
    const signature = signHmac(
      options.hmacSecret,
      canonicalHmacMessage({ method: 'POST', path, body: raw, idempotencyKey }),
      ts,
    )
    window.assertCurrent()
    const response = await (options.fetchImpl ?? fetch)(new URL(path, options.gatewayUrl), {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        'content-type': 'application/json',
        'x-consumer-id': 'members',
        'x-signature': `t=${ts},v1=${signature}`,
        ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
      },
      body: raw,
      signal: AbortSignal.timeout(window.remainingMs()),
    })
    if (!response.ok) throw new ParentAuthorityUnavailableError()
    const result: unknown = await response.json()
    window.assertCurrent()
    return result
  }
  const message = (raw: unknown, record: DemoNoticeRecord): DemoNoticeMessage => {
    const parsed = MessageSchema.safeParse(raw)
    if (
      !parsed.success ||
      parsed.data.recipient.email !== record.recipient.email ||
      parsed.data.recipient.name !== record.recipient.name ||
      (record.messageId !== null && parsed.data.id !== record.messageId)
    )
      throw new ParentAuthorityUnavailableError()
    return {
      ...parsed.data,
      deliveredAt:
        parsed.data.deliveredAt ?? (parsed.data.status === 'READ' ? parsed.data.readAt : null),
    }
  }
  return {
    recipient: {
      async read(request, window) {
        const response = ActivityDemoNoticeRecipientSchema.parse(
          await post(DEMO_RETENTION_RECIPIENT_PATH, request, window),
        )
        if (canonicalJson(response.request) !== canonicalJson(request))
          throw new ParentAuthorityUnavailableError()
        if (response.state === 'resolved') window.narrow(response.checkedAt, response.validUntil)
        return response
      },
    },
    messaging: {
      async lookup(record, window) {
        const response = DemoNoticeIntentStatusSchema.parse(
          await post(
            '/messaging/intents/status',
            { idempotencyKey: record.request.operationId },
            window,
          ),
        )
        return response.state === 'found' ? message(response.message, record) : null
      },
      async accept(record, window) {
        return message(
          await post(
            '/messaging/send',
            {
              channel: 'email',
              templateKey: DEMO_NOTICE_TEMPLATE,
              recipient: record.recipient,
              variables: record.variables,
            },
            window,
            record.request.operationId,
          ),
          record,
        )
      },
    },
  }
}
