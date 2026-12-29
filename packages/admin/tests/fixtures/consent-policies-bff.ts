import { beforeEach, expect, mock, test } from 'bun:test'
import type { CallOpts } from '../../src/server/gateway'

mock.module('server-only', () => ({}))
const calls: { path: string; options: CallOpts }[] = []
let status = 200
let responseBody: unknown
mock.module('../../src/server/gateway', () => ({
  gatewayFetch: async (path: string, options: CallOpts = {}) => {
    calls.push({ path, options })
    return { status, body: responseBody }
  },
}))
const root = await import('../../src/app/api/consent-policies/route')
const one = await import('../../src/app/api/consent-policies/[policyId]/route')
const publication = await import('../../src/app/api/consent-policies/[policyId]/publish/route')
const withdrawal = await import('../../src/app/api/consent-policies/[policyId]/withdraw/route')
const policyId = '11111111-aaaa-4111-8111-111111111111'
const operatorId = '22222222-aaaa-4222-8222-222222222222'
const requestId = '33333333-aaaa-4333-8333-333333333333'
const textSha256 = 'a'.repeat(64)
const createdAt = '2026-11-30T06:00:00.000Z'
const document = {
  policy: {
    id: policyId,
    purpose: 'live_camera',
    contextKind: 'workshop_session',
    policyVersion: '1',
    textVersion: '1',
    textSha256,
    state: 'draft',
  },
  textBody: 'Texto integral da autorização.',
  createdBy: operatorId,
  createdAt,
  publication: null,
}
const draft = {
  requestId: policyId,
  purpose: 'live_camera',
  contextKind: 'workshop_session',
  policyVersion: '1',
  textVersion: '1',
  textBody: document.textBody,
}
const publish = { requestId, policyId, expectedCurrentPolicyId: null, textSha256, reviewed: true }
const withdraw = { requestId, policyId, textSha256, reason: 'text_correction' }
const context = (id = policyId) => ({ params: Promise.resolve({ policyId: id }) })
function request(query = '?audience=kids', body?: unknown) {
  return new Request(`https://admin.test/api/consent-policies${query}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
beforeEach(() => {
  calls.length = 0
  status = 200
  responseBody = { policies: [document], nextCursor: null }
})

test('explicit Kids scope is required before any privileged request', async () => {
  for (const query of ['', '?audience=adult', '?audience=unassigned']) {
    expect((await root.GET(request(query))).status).toBe(400)
    expect((await root.POST(request(query, draft))).status).toBe(400)
    expect((await one.GET(request(query), context())).status).toBe(400)
    expect((await publication.POST(request(query, publish), context())).status).toBe(400)
    expect((await withdrawal.POST(request(query, withdraw), context())).status).toBe(400)
  }
  expect(calls).toHaveLength(0)
})
test('list forwards only validated pagination and explicit filters, without actor claims', async () => {
  const response = await root.GET(
    request(
      `?audience=kids&purpose=live_camera&contextKind=workshop_session&limit=10&after=${policyId}&role=superadmin&userId=${operatorId}`,
    ),
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.path).toBe('/auth/admin/consent-policies')
  expect(calls[0]?.options.query).toEqual({
    purpose: 'live_camera',
    contextKind: 'workshop_session',
    limit: 10,
    after: policyId,
  })
  await root.GET(request())
  expect(calls[1]?.options.query).toEqual({ limit: 25, after: null })
})
test('invalid filters, pagination and path IDs never reach the gateway', async () => {
  for (const query of [
    'purpose=unknown',
    'contextKind=unknown',
    'limit=101',
    'limit=1e2',
    'after=bad',
  ])
    expect((await root.GET(request(`?audience=kids&${query}`))).status).toBe(400)
  expect((await one.GET(request(), context('../auth'))).status).toBe(400)
  expect(calls).toHaveLength(0)
})
test('malformed, oversized and forged draft bodies fail before transport', async () => {
  for (const body of [
    { ...draft, createdBy: operatorId },
    { ...draft, textBody: 'a'.repeat(20_001) },
  ])
    expect((await root.POST(request('?audience=kids', body))).status).toBe(400)
  expect(
    (
      await root.POST(
        new Request('https://admin.test/api/consent-policies?audience=kids', {
          method: 'POST',
          body: '{',
        }),
      )
    ).status,
  ).toBe(400)
  expect(
    (await root.POST(request('?audience=kids', { ...draft, textBody: 'a'.repeat(132_000) })))
      .status,
  ).toBe(413)
  expect(calls).toHaveLength(0)
})
test('draft transport preserves nonce and normalized text while gateway owns actor authorization', async () => {
  responseBody = document
  status = 201
  const response = await root.POST(
    request('?audience=kids', { ...draft, textBody: `\r\n${document.textBody}\r\n` }),
  )
  expect(response.status).toBe(201)
  // Realizador (12/12/2026): o documento e o comando levam o resumo da mudança (vazio = null).
  expect(await response.json()).toEqual({ ...document, changeSummary: null })
  expect(calls[0]?.options.body).toEqual({ ...draft, changeSummary: null })
})
test('unknown success payload is rejected without leaking extra upstream fields', async () => {
  responseBody = { policies: [document], nextCursor: null, privateEmail: 'secret@example.test' }
  const response = await root.GET(request())
  expect(response.status).toBe(502)
  expect(await response.text()).not.toContain('secret@example.test')
  expect(response.headers.get('cache-control')).toBe('private, no-store')
})
test('inspection validates contract and propagates request cancellation signal', async () => {
  responseBody = { document, currentPolicyId: null, withdrawal: null }
  const input = request()
  expect((await one.GET(input, context())).status).toBe(200)
  expect(calls[0]?.options.signal).toBe(input.signal)
})
test('publication binds path and reviewed text, preserves operation ID and excludes client actor', async () => {
  responseBody = {
    id: operatorId,
    requestId,
    policyId,
    textSha256,
    reviewedBy: operatorId,
    publishedAt: createdAt,
    previousPolicyId: null,
  }
  expect(
    (await publication.POST(request('?audience=kids', { ...publish, reviewed: false }), context()))
      .status,
  ).toBe(400)
  expect(
    (
      await publication.POST(
        request('?audience=kids', { ...publish, reviewedBy: operatorId }),
        context(),
      )
    ).status,
  ).toBe(400)
  expect(
    (await publication.POST(request('?audience=kids', publish), context(operatorId))).status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
  expect((await publication.POST(request('?audience=kids', publish), context())).status).toBe(200)
  expect(calls[0]?.options.body).toEqual({
    requestId,
    textSha256,
    expectedCurrentPolicyId: null,
    reviewed: true,
  })
  expect(calls[0]?.path).toBe(`/auth/admin/consent-policies/${policyId}/publish`)
})
test('withdrawal requires a reason and leaves authorization failures authoritative', async () => {
  expect(
    (await withdrawal.POST(request('?audience=kids', { ...withdraw, reason: '' }), context()))
      .status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
  status = 403
  responseBody = { error: { code: 'FORBIDDEN', message: 'Acesso revogado.' } }
  const response = await withdrawal.POST(request('?audience=kids', withdraw), context())
  expect(response.status).toBe(403)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.options.body).toEqual({ requestId, textSha256, reason: 'text_correction' })
})
