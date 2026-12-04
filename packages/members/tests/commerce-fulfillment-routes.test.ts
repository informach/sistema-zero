import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { FulfillPurchasedComponentsService } from '../src/application/commerce/fulfill-purchased-components.service'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { commerceFulfillmentRoutes } from '../src/interfaces/http/routes/commerce-fulfillment.routes'

const TOKEN = 'commercial-delivery-only-test-token-0123456789'
const GENERAL_TOKEN = 'members-generic-test-token-0123456789'
const logger = createLogger({ level: 'error' })

function app(calls: unknown[], token: string | null = TOKEN) {
  const service = new FulfillPurchasedComponentsService({
    clock: () => new Date(),
    // Dublê só desta borda HTTP; a autoridade SQL/HTTP integrada tem bateria própria.
    authority: {
      async checkoutScope() {
        throw new Error('Fora deste cenário de seleção.')
      },
      async selectionScope(accountId, familyId, profileIds) {
        const now = new Date()
        return {
          op: 'selection_scope',
          accountId,
          familyId,
          profileIds,
          allowed: true,
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 2_000).toISOString(),
        }
      },
    },
    purchases: {
      fulfill: async (body) => {
        calls.push(body)
        return { status: 'needs_review', operationId: randomUUID(), reason: 'teste' }
      },
      endSubscription: async (body) => {
        calls.push(body)
        return { status: 'not_delivered' as const, operationId: body.operationId }
      },
      selectProfiles: async (body) => {
        calls.push(body)
        return { operationId: randomUUID(), allocationIds: [], capacity: 2, allocated: 0 }
      },
    },
  })
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(commerceFulfillmentRoutes({ service, deliveryToken: token ?? undefined }))
}

const selection = {
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: randomUUID(),
  beneficiary: { kind: 'family', familyId: randomUUID() },
  profileIds: [randomUUID()],
}
const post = (
  target: ReturnType<typeof app>,
  headers: Record<string, string>,
  path = 'profile-selections',
) =>
  target.handle(
    new Request(`http://members.test/members/internal/commerce/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ accountId: randomUUID(), command: selection }),
    }),
  )

describe('P1-05: rotas internas da entrega', () => {
  test('só o funil pelo Gateway, sem identidade do navegador e sem token ausente', async () => {
    const calls: unknown[] = []
    const ok = await post(app(calls), { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' })
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(calls[0]).toEqual(selection)
    const rejectedHeaders: Record<string, string>[] = [
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'member-shell' },
      { 'x-internal-token': 'outro-token-qualquer-0123', 'x-consumer-id': 'funnel' },
      { 'x-internal-token': GENERAL_TOKEN, 'x-consumer-id': 'funnel' },
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel', authorization: 'Bearer forged' },
      { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel', 'x-auth-user-id': randomUUID() },
    ]
    for (const path of ['fulfillments', 'profile-selections', 'subscription-ends']) {
      for (const headers of rejectedHeaders)
        expect((await post(app(calls), headers, path)).status).toBe(401)
      for (const provided of [TOKEN, GENERAL_TOKEN]) {
        const absent = await post(
          app(calls, null),
          {
            'x-internal-token': provided,
            'x-consumer-id': 'funnel',
          },
          path,
        )
        expect(absent.status).toBe(401)
        expect(absent.headers.get('cache-control')).toBe('private, no-store')
      }
    }
    expect(calls).toHaveLength(1)
  })
})
