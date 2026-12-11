import { expect, test } from 'bun:test'
import type { SessionUser } from '../../src/lib/types'
import { createFamilyRenewalReviewAdminHandlers } from '../../src/server/family-renewal-review-handlers'
import type { CallOpts } from '../../src/server/gateway'

const sid = crypto.randomUUID(),
  id = crypto.randomUUID()
const session: SessionUser = {
  id,
  regularSessionId: sid,
  role: 'admin',
  status: 'active',
  email: 'test@example.invalid',
  firstName: 'QA',
  lastName: 'Equipe',
}
function request(body: unknown = {}, patch: Record<string, string> = {}) {
  return new Request('https://admin.test/api/payments/mensalidade-familia/renovacoes', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://admin.test',
      'sec-fetch-site': 'same-origin',
      'x-sz-session': sid,
      ...patch,
    },
    body: JSON.stringify(body),
  })
}
test('BFF de renovação exige sessão nominal/documento, origem e papéis sem consultar nem mutar por headers arbitrários', async () => {
  const calls: { path: string; options: CallOpts }[] = []
  let current = session
  const handlers = createFamilyRenewalReviewAdminHandlers({
    session: async () => current,
    gateway: async (path, options) => {
      calls.push({ path, options })
      return { status: 200, body: { items: [], nextCursor: null } }
    },
  })
  const cases: { patch: Record<string, string>; status: number }[] = [
    { patch: { 'x-sz-session': crypto.randomUUID() }, status: 409 },
    { patch: { origin: 'https://other.test', 'sec-fetch-site': 'cross-site' }, status: 403 },
    { patch: { 'content-type': 'text/plain' }, status: 400 },
    { patch: { 'content-encoding': 'gzip' }, status: 400 },
  ]
  for (const item of cases)
    expect((await handlers.list(request({}, item.patch))).status).toBe(item.status)
  expect((await handlers.list(request({ actorId: id }))).status).toBe(400)
  current = { ...session, role: 'staff' }
  const command = {
    operationId: crypto.randomUUID(),
    inspectionId: crypto.randomUUID(),
    inspectionHash: 'a'.repeat(64),
    requestId: crypto.randomUUID(),
    confirmed: true,
  }
  expect((await handlers.retry(request(command))).status).toBe(403)
  expect(calls.length).toBe(0)
  expect((await handlers.list(request())).status).toBe(200)
  expect(calls).toHaveLength(1)
  expect(calls[0]?.options.body).toEqual({ cursor: null, limit: 25 })
  expect(calls[0]?.path).toBe('/funnel/internal/family-renewal-reviews/renewal-reviews')
})
test('BFF rejeita confirmação de outro pedido e não repassa detalhes internos de erros', async () => {
  const body = {
    operationId: crypto.randomUUID(),
    inspectionId: crypto.randomUUID(),
    inspectionHash: 'a'.repeat(64),
    requestId: crypto.randomUUID(),
    confirmed: true,
  }
  const handlers = (result: unknown, status = 200) =>
    createFamilyRenewalReviewAdminHandlers({
      session: async () => session,
      gateway: async () => ({ status, body: result }),
    })
  const wrong = {
    operationId: crypto.randomUUID(),
    inspectionId: body.inspectionId,
    requestId: body.requestId,
    state: 'accepted',
    acceptedAt: new Date().toISOString(),
  }
  const mismatch = await handlers(wrong).retry(request(body))
  expect(mismatch.status).toBe(503)
  expect(mismatch.headers.get('cache-control')).toBe('private, no-store')
  const privateError = await handlers(
    { error: { code: 'FAMILY_ORDER_CONFLICT', message: 'segredo interno' } },
    409,
  ).retry(request(body))
  expect(privateError.status).toBe(409)
  expect(JSON.stringify(await privateError.json())).not.toContain('segredo interno')
  const valid = await handlers({ ...wrong, operationId: body.operationId }).retry(request(body))
  expect(valid.status).toBe(200)
})
