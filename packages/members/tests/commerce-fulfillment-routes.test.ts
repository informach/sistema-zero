import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { FulfillPurchasedComponentsService } from '../src/application/commerce/fulfill-purchased-components.service'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { commerceFulfillmentRoutes } from '../src/interfaces/http/routes/commerce-fulfillment.routes'

const TOKEN = 'internal-token-0123456789'
const logger = createLogger({ level: 'error' })

function app(calls: unknown[], token: string | undefined = TOKEN) {
  const service = {
    fulfill: async (body: unknown) => {
      calls.push(body)
      return { status: 'needs_review', operationId: randomUUID(), reason: 'teste' }
    },
    selectProfiles: async (body: unknown) => {
      calls.push(body)
      return { operationId: randomUUID(), allocationIds: [], capacity: 2, allocated: 0 }
    },
  } as unknown as FulfillPurchasedComponentsService
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(commerceFulfillmentRoutes({ service, internalToken: token }))
}

const selection = {
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: randomUUID(),
  beneficiary: { kind: 'family', familyId: randomUUID() },
  profileIds: [randomUUID()],
}
const post = (target: ReturnType<typeof app>, headers: Record<string, string>) =>
  target.handle(
    new Request('http://members.test/members/internal/commerce/profile-selections', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(selection),
    }),
  )

describe('P1-05: rotas internas da entrega', () => {
  test('só o funil pelo Gateway, sem identidade do navegador e sem token ausente', async () => {
    const calls: unknown[] = []
    const ok = await post(app(calls), { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' })
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    const rejectedHeaders: Record<string, string>[] = [
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'member-shell' },
      { 'x-internal-token': 'outro-token-qualquer-0123', 'x-consumer-id': 'funnel' },
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel', 'x-auth-user-id': randomUUID() },
    ]
    for (const headers of rejectedHeaders)
      expect((await post(app(calls), headers)).status).toBe(401)
    expect((await post(app(calls, undefined), { 'x-consumer-id': 'funnel' })).status).toBe(401)
    expect(calls).toHaveLength(1)
  })
})
