import { beforeEach, expect, mock, test } from 'bun:test'
import {
  AssurancePolicyDocumentSchema,
  CreateAssurancePolicyCommandSchema,
  type PublishAssurancePolicyCommand,
} from '@sistemazero/core/assurance'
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
const root = await import('../../src/app/api/assurance-policies/route')
const one = await import('../../src/app/api/assurance-policies/[policyId]/route')
const publication = await import('../../src/app/api/assurance-policies/[policyId]/publish/route')
const withdrawal = await import('../../src/app/api/assurance-policies/[policyId]/withdraw/route')
const policyId = '11111111-1111-4111-8111-111111111111',
  operatorId = '22222222-2222-4222-8222-222222222222',
  requestId = '33333333-3333-4333-8333-333333333333'
const command = CreateAssurancePolicyCommandSchema.parse({
  requestId: policyId,
  purpose: 'educational_access',
  subjectKind: 'profile',
  policyVersion: 'test-v1',
  rules: {
    methods: ['declared_age'],
    allowedAgeBands: ['under_13'],
    maxValiditySeconds: 3600,
    onInconclusive: 'restricted_education',
    rationale: 'Política sintética; nenhuma aprovação operacional real.',
  },
})
const draft = AssurancePolicyDocumentSchema.parse({
  id: policyId,
  purpose: command.purpose,
  subjectKind: command.subjectKind,
  policyVersion: command.policyVersion,
  rules: command.rules,
  methods: [{ id: '44444444-4444-4444-8444-444444444444', kind: 'declared_age' }],
  bodySha256: 'a'.repeat(64),
  createdBy: operatorId,
  createdAt: '2026-11-30T12:00:00.000Z',
  state: 'draft',
  publication: null,
})
const publish: PublishAssurancePolicyCommand = {
  requestId,
  policyId,
  reviewedBodySha256: draft.bodySha256,
  expectedPublishedPolicyId: null,
  confirmation: 'reviewed_policy_rules',
}
const receipt = {
  id: '55555555-5555-4555-8555-555555555555',
  requestId,
  policyId,
  bodySha256: draft.bodySha256,
  reviewedBy: operatorId,
  reviewedAt: '2026-11-30T12:01:00.000Z',
  previousPolicyId: null,
}
function context(id = policyId) {
  return { params: Promise.resolve({ policyId: id }) }
}
function request(
  body?: unknown,
  query = 'audience=kids',
  method = body === undefined ? 'GET' : 'POST',
) {
  return new Request(`http://admin.test/api/assurance-policies?${query}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
beforeEach(() => {
  calls.length = 0
  status = 200
  responseBody = null
})

test('listagem valida filtros e resposta e repassa somente o escopo explícito', async () => {
  responseBody = { policies: [draft], nextCursor: null }
  const result = await root.GET(
    request(
      undefined,
      'audience=kids&purpose=educational_access&subjectKind=profile&state=draft&limit=10',
    ),
  )
  expect(result.status).toBe(200)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.path).toBe('/auth/admin/assurance-policies')
  expect(calls[0]?.options.query).toEqual({
    purpose: 'educational_access',
    subjectKind: 'profile',
    state: 'draft',
    limit: 10,
    after: null,
  })
  await root.GET(request())
  expect(calls[1]?.options.query).toEqual({ limit: 25, after: null })
})
test('filtros inválidos, duplicados ou parâmetros de autoridade não alcançam o gateway', async () => {
  for (const query of [
    'purpose=bogus',
    'subjectKind=bogus',
    'state=bogus',
    'limit=101',
    'limit=1e2',
    'after=bad',
    'purpose=educational_access&purpose=profile_claim',
    'role=admin',
    `actorId=${operatorId}`,
  ])
    expect((await root.GET(request(undefined, `audience=kids&${query}`))).status).toBe(400)
  expect(calls).toHaveLength(0)
})
test('a lente adulta ou ambígua não lista nem escreve políticas Kids', async () => {
  for (const query of ['', 'audience=adult', 'audience=kids&audience=adult']) {
    expect((await root.GET(request(undefined, query))).status).toBe(400)
    expect((await root.POST(request(command, query))).status).toBe(400)
  }
  expect(calls).toHaveLength(0)
})
test('criação conserva nonce e regras, sem inventar aprovação ou trocar a versão da resposta', async () => {
  status = 201
  responseBody = draft
  const result = await root.POST(request(command))
  expect(result.status).toBe(201)
  expect(calls[0]?.options.body).toEqual(command)
  responseBody = { ...draft, id: requestId }
  expect((await root.POST(request(command))).status).toBe(502)
  responseBody = { ...draft, rules: { ...draft.rules, maxValiditySeconds: 120 } }
  expect((await root.POST(request(command))).status).toBe(502)
})
test('corpos estritos e limite de bytes são verificados antes do gateway', async () => {
  expect((await root.POST(request({ ...command, approvedBy: operatorId }))).status).toBe(400)
  expect((await root.POST(request({ ...command, purpose: 'guardian_transfer' }))).status).toBe(400)
  const oversized = new Request('http://admin.test/api/assurance-policies?audience=kids', {
    method: 'POST',
    body: 'x'.repeat(32769),
  })
  expect((await root.POST(oversized)).status).toBe(413)
  expect(calls).toHaveLength(0)
})
test('revisão não aceita identificador inválido nem documento de outra política', async () => {
  expect((await one.GET(request(), context('bad'))).status).toBe(400)
  expect(calls).toHaveLength(0)
  responseBody = { document: draft, currentPolicyId: null }
  expect((await one.GET(request(), context())).status).toBe(200)
  responseBody = { document: { ...draft, id: requestId }, currentPolicyId: null }
  expect((await one.GET(request(), context())).status).toBe(502)
})
test('publicação correlaciona revisão/nonce/hash/antecessora e não aceita autoridade do corpo', async () => {
  responseBody = receipt
  expect((await publication.POST(request(publish), context())).status).toBe(200)
  expect(calls[0]?.options.body).toEqual({
    requestId,
    reviewedBodySha256: draft.bodySha256,
    expectedPublishedPolicyId: null,
    confirmation: 'reviewed_policy_rules',
  })
  expect(
    (await publication.POST(request({ ...publish, reviewedBy: operatorId }), context())).status,
  ).toBe(400)
  expect(
    (await publication.POST(request({ ...publish, policyId: requestId }), context())).status,
  ).toBe(400)
  responseBody = { ...receipt, requestId: policyId }
  expect((await publication.POST(request(publish), context())).status).toBe(502)
  responseBody = { ...receipt, previousPolicyId: requestId }
  expect((await publication.POST(request(publish), context())).status).toBe(502)
})
test('retirada exige comando estrito e só confirma documento retirado correlacionado', async () => {
  const input = { requestId, policyId, expectedBodySha256: draft.bodySha256, reason: 'retired' }
  responseBody = { ...draft, state: 'withdrawn', publication: receipt }
  expect((await withdrawal.POST(request(input), context())).status).toBe(200)
  expect(calls[0]?.options.body).toEqual({
    requestId,
    expectedBodySha256: draft.bodySha256,
    reason: 'retired',
  })
  responseBody = draft
  expect((await withdrawal.POST(request(input), context())).status).toBe(502)
})
test('erro do serviço mantém status e respostas sem contrato não viram sucesso', async () => {
  status = 403
  responseBody = { error: { code: 'FORBIDDEN', message: 'Acesso recusado.' } }
  expect((await root.GET(request())).status).toBe(403)
  status = 200
  responseBody = { policies: [{ ...draft, unexpectedApproval: true }], nextCursor: null }
  expect((await root.GET(request())).status).toBe(502)
  responseBody = {
    policies: [
      { ...draft, subjectKind: 'account', rules: { ...draft.rules, onInconclusive: 'deny' } },
    ],
    nextCursor: null,
  }
  expect((await root.GET(request(undefined, 'audience=kids&subjectKind=profile'))).status).toBe(502)
})
