import { afterAll, beforeEach, expect, mock, test } from 'bun:test'

/**
 * Remoção adulta V2 no Admin (P1-02/A6): o BFF só repassa ao Auth, com a conta do CAMINHO e os
 * campos do contrato; corpo torto, campo a mais ou id fora do formato param antes do gateway.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const calls: { path: string; method: string; body: unknown }[] = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: { method?: string; body?: unknown } = {}) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body })
    return reply
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const route = await import('../src/app/api/admin/users/[id]/adult-removal/route')
const ACCOUNT = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const OTHER = '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a'
const OP = 'c0000001-0000-4000-8000-000000000001'
const reason = 'Pedido de remoção conferido pela equipe com a família.'
const post = (body: unknown, id = ACCOUNT) =>
  route.POST(
    new Request(`https://admin.test/api/admin/users/${id}/adult-removal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  )

beforeEach(() => {
  calls.length = 0
  reply = { status: 200, body: { ok: true } }
})

test('cada passo vai ao Auth com a conta do caminho e só os campos do contrato', async () => {
  expect((await post({ action: 'preflight' })).status).toBe(200)
  expect(
    (
      await post({
        action: 'capture',
        caseId: OP,
        expectedAccountVersion: 3,
        expectedAccountCreatedAt: '2026-11-29T12:00:00.000000Z',
        reason,
      })
    ).status,
  ).toBe(200)
  expect(
    (
      await post({
        action: 'confirm',
        operationId: OP,
        caseId: OP,
        expectedCaptureHash: 'a'.repeat(64),
        expectedScopeHash: 'b'.repeat(64),
        reason,
      })
    ).status,
  ).toBe(200)
  expect(calls.map((call) => [call.method, call.path])).toEqual([
    ['POST', '/auth/admin/adult-removal/preflight'],
    ['POST', '/auth/admin/adult-removal/cases'],
    ['POST', '/auth/admin/adult-removal/operations'],
  ])
  expect(calls[0]?.body).toEqual({ accountId: ACCOUNT })
  expect(calls[1]?.body).toMatchObject({
    accountId: ACCOUNT,
    caseId: OP,
    expectedAccountVersion: 3,
  })
  expect(calls[2]?.body).toMatchObject({ accountId: ACCOUNT, operationId: OP })
  const status = await route.GET(
    new Request(`https://admin.test/api/admin/users/${ACCOUNT}/adult-removal?operationId=${OP}`),
  )
  expect(status.status).toBe(200)
  expect(calls.at(-1)?.path).toBe(`/auth/admin/adult-removal/operations/${OP}`)
})

test('alvo no corpo, motivo curto, passo desconhecido e id torto não chegam ao gateway', async () => {
  for (const body of [
    { action: 'preflight', accountId: OTHER },
    {
      action: 'capture',
      caseId: OP,
      expectedAccountVersion: 0,
      expectedAccountCreatedAt: 'x',
      reason: 'curto',
    },
    { action: 'delete' },
    null,
  ])
    expect((await post(body)).status).toBe(400)
  expect((await post({ action: 'preflight' }, 'nao-e-uuid')).status).toBe(400)
  expect(
    (
      await route.GET(
        new Request('https://admin.test/api/admin/users/x/adult-removal?operationId=x'),
      )
    ).status,
  ).toBe(400)
  expect(calls).toEqual([])
})

test('recusa do Auth volta no envelope de erro', async () => {
  reply = {
    status: 409,
    body: { error: { code: 'ADULT_REMOVAL_CASE_CONFLICT', message: 'Mudou.' } },
  }
  const response = await post({ action: 'preflight' })
  expect(response.status).toBe(409)
  expect(await response.json()).toMatchObject({ error: { code: 'ADULT_REMOVAL_CASE_CONFLICT' } })
})
