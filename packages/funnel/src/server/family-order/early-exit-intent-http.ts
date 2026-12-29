import { EarlyExitIntentReadRequestSchema } from '@sistemazero/core/commerce/family-order'
import type { Database } from '../../db/client'
import { json } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import { readEarlyExitIntentSource } from './early-exit-intent-source'
export async function handleEarlyExitIntentSource(
  request: Request,
  deps: { db: Database; internalToken: string; clock?: () => Date },
) {
  const headers = { 'cache-control': 'private, no-store' },
    token = request.headers.get('x-internal-token')
  let viewerHeader = false
  request.headers.forEach((_value, name) => {
    if (name.startsWith('x-auth-')) viewerHeader = true
  })
  if (
    !deps.internalToken ||
    !token ||
    !safeEqual(token, deps.internalToken) ||
    request.headers.get('x-consumer-id') !== 'members' ||
    request.headers.has('authorization') ||
    viewerHeader ||
    new URL(request.url).search
  )
    return json(
      { error: { code: 'UNAUTHORIZED', message: 'Use o consumidor interno autorizado.' } },
      401,
      headers,
    )
  let input: ReturnType<typeof EarlyExitIntentReadRequestSchema.parse>
  try {
    input = EarlyExitIntentReadRequestSchema.parse(await request.json())
  } catch {
    return json({ error: { code: 'BAD_REQUEST', message: 'Pedido inválido.' } }, 422, headers)
  }
  try {
    return json(await readEarlyExitIntentSource(deps.db, input, deps.clock), 200, headers)
  } catch {
    return json(
      {
        error: {
          code: 'EARLY_EXIT_INTENT_UNAVAILABLE',
          message: 'Não foi possível conferir a intenção aceita.',
        },
      },
      503,
      headers,
    )
  }
}
