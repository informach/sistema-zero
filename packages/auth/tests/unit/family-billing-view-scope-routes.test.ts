import { expect, test } from 'bun:test'
import type { FamilyCommerceAuthorityRequest } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyCommerceAuthorityRoutes } from '../../src/interfaces/http/routes/family-authority.routes'

// Mesa da família, lote 6: a cobrança vista por qualquer adulto atual da família. A rota é só
// S2S (o Payments pelo Gateway, HMAC): nenhum cabeçalho de usuário, de sessão ou de suporte entra.
const token = 'billing-view-internal-token'
const accountId = '11111111-1111-4111-8111-111111111111'
const partnerId = '22222222-2222-4222-8222-222222222222'
const familyId = '33333333-3333-4333-8333-333333333333'
const now = new Date('2026-12-16T12:00:00Z')

function app(family: 'current' | 'none' = 'current') {
  const seen: FamilyCommerceAuthorityRequest[] = []
  const logger = createLogger({ level: 'error' })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger })
      set.status = result.status
      return result.body
    })
    .use(
      familyCommerceAuthorityRoutes({
        authority: {
          async answer(request, at) {
            seen.push(request)
            if (request.op !== 'billing_view_scope') throw new Error('Operação inesperada.')
            return {
              op: 'billing_view_scope',
              accountId: request.accountId,
              checkedAt: at.toISOString(),
              validUntil: new Date(at.getTime() + 2_000).toISOString(),
              family:
                family === 'current'
                  ? {
                      familyId,
                      familyVersion: 1,
                      principalAccountId: accountId,
                      adultAccountIds: [accountId, partnerId],
                      adultFirstNames: { [accountId]: 'Ana', [partnerId]: 'Bia' },
                      callerCanManageBilling: request.accountId === accountId,
                    }
                  : null,
            }
          },
        },
        clock: () => now,
        internalToken: token,
      }),
    )
  return { server, seen }
}
const post = (
  server: { handle(request: Request): Promise<Response> },
  headers: Record<string, string>,
  body: unknown,
) =>
  server.handle(
    new Request('http://auth.test/auth/internal/family-commerce-authority', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

test('o segundo adulto recebe a família, os primeiros nomes e que não cobra', async () => {
  const { server, seen } = app()
  const response = await post(
    server,
    { 'x-internal-token': token },
    { op: 'billing_view_scope', accountId: partnerId },
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toMatchObject({
    op: 'billing_view_scope',
    accountId: partnerId,
    family: { familyId, adultFirstNames: { [partnerId]: 'Bia' }, callerCanManageBilling: false },
  })
  expect(seen).toEqual([{ op: 'billing_view_scope', accountId: partnerId }])
})

test('ex-membro ou conta sem família: a recusa é `family: null`', async () => {
  const response = await post(
    app('none').server,
    { 'x-internal-token': token },
    { op: 'billing_view_scope', accountId },
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ family: null })
})

test('suporte, sessão de usuário, token ausente e corpo fora do contrato não chegam à leitura', async () => {
  const body = { op: 'billing_view_scope', accountId }
  for (const headers of [
    {},
    { 'x-internal-token': 'outro' },
    // A sessão de suporte (ator da equipe) e a identidade do navegador nunca passam aqui.
    { 'x-internal-token': token, 'x-auth-impersonator-id': partnerId },
    { 'x-internal-token': token, 'x-auth-user-id': accountId },
    { 'x-internal-token': token, authorization: 'Bearer qualquer' },
  ] as Record<string, string>[]) {
    const { server, seen } = app()
    expect((await post(server, headers, body)).status).toBe(401)
    expect(seen).toEqual([])
  }
  for (const broken of [
    { ...body, adultAccountIds: [accountId] },
    { ...body, accountId: 'nao-e-uuid' },
    { ...body, regularSessionId: 'nao-e-uuid' },
    { op: 'billing_view_scope' },
  ]) {
    const { server, seen } = app()
    expect((await post(server, { 'x-internal-token': token }, broken)).status).toBe(400)
    expect(seen).toEqual([])
  }
})
