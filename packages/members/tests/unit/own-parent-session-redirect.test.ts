import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { OwnParentSessionRequestSchema } from '@sistemazero/core/account-session'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createOwnParentSessionHttpGateway } from '../../src/infrastructure/gateways/own-parent-session-http.gateway'

test('OwnParent recusa 307 real sem encaminhar token ou corpo/SID ao segundo listener', async () => {
  let redirected = 0,
    first = 0
  const destination = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: async (request) => {
        redirected++
        const body = OwnParentSessionRequestSchema.parse(await request.json())
        return Response.json({ state: 'denied', request: body })
      },
    }),
    origin = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => {
        first++
        return new Response(null, {
          status: 307,
          headers: { location: new URL('/private-destination', destination.url).href },
        })
      },
    })
  try {
    const gateway = createOwnParentSessionHttpGateway({
        baseUrl: origin.url.href,
        internalToken: 'unit-private-token',
        clock: () => new Date(),
      }),
      error = await gateway
        .read({
          purpose: 'own_parent_session',
          actor: { userId: randomUUID(), sessionId: randomUUID() },
        })
        .then(
          () => null,
          (failure: unknown) => failure,
        )
    expect(first).toBe(1)
    expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(redirected).toBe(0)
  } finally {
    await origin.stop(true)
    await destination.stop(true)
  }
})
