import { expect, test } from 'bun:test'
import type { PensaActor } from '@sistemazero/core/pensa'
import { Elysia } from 'elysia'
import { AccessDeniedError } from '../src/domain/entitlement/entitlement.errors'
import { type PensaRoutesDeps, pensaRoutes } from '../src/interfaces/http/routes/pensa.routes'

test('histórico adulto independe de gerar com IA, mas recusa identidade infantil antes da leitura', async () => {
  const account = crypto.randomUUID()
  const reads: PensaActor[] = []
  // Only the list boundary is exercised. No persistence or generation provider is configured.
  const app = new Elysia()
    .onError(({ error }) => {
      if (error instanceof AccessDeniedError) return new Response(null, { status: 403 })
    })
    .use(
      pensaRoutes(
        {
          internalToken: 'test-internal',
          projects: {
            async list(actor: PensaActor) {
              reads.push(actor)
              return []
            },
          },
        } as unknown as PensaRoutesDeps,
        'adult',
      ),
    )
  const headers = {
    'x-internal-token': 'test-internal',
    'x-auth-user-id': account,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
  }
  const read = (extra: Record<string, string> = {}) =>
    app.handle(
      new Request('http://localhost/members/adult/pensa/projects', {
        headers: { ...headers, ...extra },
      }),
    )
  expect((await read()).status).toBe(200)
  expect(reads).toEqual([
    { audience: 'adult', profileId: account, accountId: account, privileged: false },
  ])
  expect((await read({ 'x-auth-account-id': crypto.randomUUID() })).status).toBe(403)
  expect((await read({ 'x-auth-kids-context': 'student' })).status).toBe(403)
  expect(reads).toHaveLength(1)
})
