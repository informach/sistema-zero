import { beforeEach, expect, mock, test } from 'bun:test'
import {
  CreateGuardianshipPolicyCommandSchema,
  GuardianshipPolicyDocumentSchema,
  type PublishGuardianshipPolicyCommand,
} from '@sistemazero/core/guardianship'
import type { CallOpts } from '../../src/server/gateway'

mock.module('server-only', () => ({}))
const calls: { path: string; options: CallOpts }[] = []
let status = 200,
  responseBody: unknown
mock.module('../../src/server/gateway', () => ({
  gatewayFetch: async (path: string, options: CallOpts = {}) => {
    calls.push({ path, options })
    return { status, body: responseBody }
  },
}))
const root = await import('../../src/app/api/guardianship-policies/route')
const one = await import('../../src/app/api/guardianship-policies/[policyId]/route')
const publish = await import('../../src/app/api/guardianship-policies/[policyId]/publish/route')
const withdraw = await import('../../src/app/api/guardianship-policies/[policyId]/withdraw/route')
const policyId = '11111111-1111-4111-8111-111111111111',
  actor = '22222222-2222-4222-8222-222222222222',
  requestId = '33333333-3333-4333-8333-333333333333'
const command = CreateGuardianshipPolicyCommandSchema.parse({
  requestId: policyId,
  policyVersion: 'test-v1',
  textVersion: 'text-v1',
  textBody: 'Declaração sintética para a prova de fronteira. Nenhuma aprovação operacional real.',
  rules: {
    declarationResult: 'accept_scoped_declaration',
    permissions: ['read_progress', 'organize_activities'],
    validitySeconds: null,
  },
})
const { requestId: _draftRequestId, ...draftBody } = command
const draft = GuardianshipPolicyDocumentSchema.parse({
  ...draftBody,
  id: policyId,
  bodySha256: 'a'.repeat(64),
  state: 'draft',
  createdBy: actor,
  createdAt: '2026-11-30T12:00:00.000Z',
  publication: null,
})
const receipt = {
  id: '44444444-4444-4444-8444-444444444444',
  policyId,
  requestId,
  bodySha256: draft.bodySha256,
  reviewedBy: actor,
  reviewedAt: '2026-11-30T12:01:00.000Z',
  previousPolicyId: null,
}
const publication: PublishGuardianshipPolicyCommand = {
  requestId,
  policyId,
  reviewedBodySha256: draft.bodySha256,
  expectedPublishedPolicyId: null,
  confirmation: 'reviewed_guardianship_policy',
}
function request(body?: unknown, query = 'audience=kids') {
  return new Request(`http://admin.test/api/guardianship-policies?${query}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
function context(id = policyId) {
  return { params: Promise.resolve({ policyId: id }) }
}
beforeEach(() => {
  calls.length = 0
  status = 200
  responseBody = null
})

test('lista explicita filtro/limite e conserva ausência de filtro sem inventar estado', async () => {
  responseBody = { policies: [draft], nextCursor: null }
  const result = await root.GET(request(undefined, 'audience=kids&state=draft&limit=10'))
  expect(result.status).toBe(200)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]).toMatchObject({
    path: '/auth/admin/guardianship-policies',
    options: { query: { limit: 10, after: null, state: 'draft' } },
  })
  await root.GET(request())
  expect(calls[1]?.options.query).toEqual({ limit: 25, after: null })
  responseBody = {
    policies: [{ ...draft, state: 'superseded', publication: receipt }],
    nextCursor: null,
  }
  expect((await root.GET(request(undefined, 'audience=kids&state=draft'))).status).toBe(502)
})
test('filtros, audiência ambígua e autoridade extra não chegam ao gateway', async () => {
  for (const query of [
    'audience=adult',
    'audience=kids&audience=adult',
    'state=draft',
    'audience=kids&limit=101',
    'audience=kids&limit=1e2',
    'audience=kids&state=bad',
    'audience=kids&state=draft&state=published',
    'audience=kids&after=bad',
    'audience=kids&role=admin',
    `audience=kids&actorId=${actor}`,
  ])
    expect((await root.GET(request(undefined, query))).status).toBe(400)
  expect(calls).toHaveLength(0)
})
test('criação confirma corpo canônico sem depender da ordem das permissões', async () => {
  responseBody = {
    ...draft,
    rules: { ...draft.rules, permissions: [...draft.rules.permissions].reverse() },
  }
  expect((await root.POST(request(command))).status).toBe(200)
  expect(calls[0]?.options.body).toEqual(command)
  responseBody = { ...draft, textBody: `${draft.textBody} Outro texto.` }
  expect((await root.POST(request(command))).status).toBe(502)
  responseBody = { ...draft, id: actor }
  expect((await root.POST(request(command))).status).toBe(502)
  expect((await root.POST(request({ ...command, approved: true }))).status).toBe(400)
})
test('limite e corpo estrito impedem escrita antes da fonte', async () => {
  expect((await root.POST(request({ ...command, textBody: 'A'.repeat(34 * 1024) }))).status).toBe(
    413,
  )
  expect(
    (await root.POST(request({ ...command, rules: { ...command.rules, verifiedBy: actor } })))
      .status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
})
test('inspeção correlaciona documento/corrente e não aceita outro alvo', async () => {
  responseBody = { document: draft, currentPolicyId: null }
  expect((await one.GET(request(), context())).status).toBe(200)
  responseBody = { document: draft, currentPolicyId: policyId }
  expect((await one.GET(request(), context())).status).toBe(502)
  responseBody = { document: { ...draft, id: actor }, currentPolicyId: null }
  expect((await one.GET(request(), context())).status).toBe(502)
  expect((await one.GET(request(), context('bad'))).status).toBe(400)
})
test('publicação conserva nonce/hash/CAS e recusa recibo de outro pedido', async () => {
  responseBody = receipt
  expect((await publish.POST(request(publication), context())).status).toBe(200)
  const { policyId: _id, ...body } = publication
  expect(calls[0]?.options.body).toEqual(body)
  responseBody = { ...receipt, requestId: actor }
  expect((await publish.POST(request(publication), context())).status).toBe(502)
  responseBody = { ...receipt, previousPolicyId: actor }
  expect((await publish.POST(request(publication), context())).status).toBe(502)
  expect(
    (await publish.POST(request({ ...publication, approvedBy: actor }), context())).status,
  ).toBe(400)
})
test('retirada só confirma versão retirada correlacionada e preserva motivo', async () => {
  const input = { requestId, policyId, expectedBodySha256: draft.bodySha256, reason: 'retired' }
  responseBody = { ...draft, state: 'withdrawn', publication: receipt }
  expect((await withdraw.POST(request(input), context())).status).toBe(200)
  expect(calls[0]?.options.body).toEqual({
    requestId,
    expectedBodySha256: draft.bodySha256,
    reason: 'retired',
  })
  responseBody = { ...draft, state: 'superseded', publication: receipt }
  expect((await withdraw.POST(request(input), context())).status).toBe(502)
  expect((await withdraw.POST(request({ ...input, policyId: actor }), context())).status).toBe(400)
})
test('falha da fonte conserva status e resposta sem contrato não é sucesso', async () => {
  for (const failure of [403, 409, 503]) {
    status = failure
    responseBody = { error: { code: 'GUARDIANSHIP_POLICY_CONFLICT' } }
    expect((await root.POST(request(command))).status).toBe(failure)
  }
  status = 201
  responseBody = { ok: true }
  expect((await root.POST(request(command))).status).toBe(502)
})
