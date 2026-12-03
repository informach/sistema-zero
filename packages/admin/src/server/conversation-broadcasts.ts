import 'server-only'
import {
  ConversationBroadcastConfirmSchema,
  ConversationBroadcastCursorSchema,
  ConversationBroadcastDetailSchema,
  ConversationBroadcastPageSchema,
  ConversationBroadcastPrepareSchema,
  ConversationRecipientPageSchema,
} from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { forwardUpstream } from './forward'
import type { CallOpts, GatewayResponse } from './gateway'

type Context = { params: Promise<{ path?: string[] }> }
const reply = (status: number, code: string) =>
  NextResponse.json(
    { error: { code } },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  )
export function createConversationBroadcastRoutes(deps: {
  fetch: (path: string, opts: CallOpts) => Promise<GatewayResponse>
}) {
  async function forward(req: Request, context: Context) {
    const { path = [] } = await context.params,
      method = req.method
    if (method !== 'GET' && method !== 'POST') return reply(404, 'NOT_FOUND')
    const recipients = path.length === 1 && path[0] === 'recipients',
      collection = path.length === 0,
      id = path[0],
      action = path[1]
    if (
      !collection &&
      !recipients &&
      (!IdentityUuidSchema.safeParse(id).success || path.length > 2)
    )
      return reply(404, 'NOT_FOUND')
    if (
      (method === 'GET' && action) ||
      (method === 'POST' &&
        (recipients || (!collection && !['confirm', 'retry', 'cancel'].includes(action ?? ''))))
    )
      return reply(404, 'NOT_FOUND')
    const params = new URL(req.url).searchParams
    let body: unknown,
      query: Record<string, string | number | undefined> = {}
    try {
      if (method === 'POST') {
        const raw = await req.json(),
          schema = collection
            ? ConversationBroadcastPrepareSchema
            : action === 'confirm'
              ? ConversationBroadcastConfirmSchema
              : z.strictObject({})
        body = schema.parse(raw)
        if ([...params.keys()].length) return reply(400, 'VALIDATION_ERROR')
      } else {
        const raw = Object.fromEntries(params)
        if (recipients)
          query = z
            .strictObject({
              q: z.string().max(200).default(''),
              after: IdentityUuidSchema.optional(),
            })
            .parse(raw)
        else if (collection) {
          const parsed = z
            .strictObject({
              state: z.enum(['draft', 'confirmed', 'cancelled']).default('confirmed'),
              limit: z.coerce.number().int().min(1).max(100).default(50),
              before: z.string().max(300).optional(),
            })
            .parse(raw)
          query = {
            ...parsed,
            before: parsed.before
              ? JSON.stringify(ConversationBroadcastCursorSchema.parse(JSON.parse(parsed.before)))
              : undefined,
          }
        } else
          query = z
            .strictObject({
              after: IdentityUuidSchema.optional(),
              limit: z.coerce.number().int().min(1).max(100).default(50),
              status: z.enum(['pending', 'delivered', 'cancelled']).optional(),
            })
            .parse(raw)
      }
    } catch {
      return reply(400, 'VALIDATION_ERROR')
    }
    try {
      const target = recipients
          ? 'recipients'
          : `broadcasts${path.length ? `/${path.join('/')}` : ''}`,
        upstream = await deps.fetch(`/members/admin/teacher-threads/${target}`, {
          method,
          body,
          query,
          signal: req.signal,
          ...(method === 'POST' && collection ? { timeoutMs: 120_000 } : {}),
        })
      if (upstream.status !== 200) {
        const response = forwardUpstream(upstream)
        response.headers.set('Cache-Control', 'private, no-store')
        return response
      }
      const schema = recipients
          ? ConversationRecipientPageSchema
          : method === 'GET' && collection
            ? ConversationBroadcastPageSchema
            : ConversationBroadcastDetailSchema,
        parsed = schema.safeParse(upstream.body)
      return parsed.success
        ? NextResponse.json(parsed.data, { headers: { 'Cache-Control': 'private, no-store' } })
        : reply(503, 'BROADCAST_UNAVAILABLE')
    } catch {
      return reply(503, 'BROADCAST_UNAVAILABLE')
    }
  }
  return { GET: forward, POST: forward }
}
