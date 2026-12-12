import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PROFILE_MERGE_PEERS,
  PROFILE_MERGE_STAFF_CASE_POLICY,
  PROFILE_MERGE_STEPS,
  type ProfileMergeStaffCaseView,
  ProfileMergeStaffCaseViewSchema,
  type ProfileMergeStaffSummary,
} from '@sistemazero/core/profile-merge'
import { GUARDIAN_REVIEW_DOCUMENT_HEADER } from '../src/lib/guardian-review-document'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts } from '../src/server/gateway'
import { createProfileMergeRevertHandlers } from '../src/server/profile-merge-revert-handlers'
import { ServerRequest } from './server-http'

const operator: SessionUser = {
  id: randomUUID(),
  regularSessionId: randomUUID(),
  email: 'qa@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'superadmin',
  status: 'active',
}
function fixture(): ProfileMergeStaffCaseView {
  const now = Date.now(),
    preparedAt = new Date(now - 1000).toISOString()
  const summary: ProfileMergeStaffSummary = {
    runId: randomUUID(),
    origin: 'taken_provisional',
    state: 'failed',
    source: { profileId: randomUUID(), name: 'Perfil da escola' },
    target: { profileId: randomUUID(), name: 'Perfil da família' },
    institutionName: 'Escola sintética',
    inventory: PROFILE_MERGE_PEERS.map((peer) => ({ peer, moves: {}, kept: {} })),
    steps: PROFILE_MERGE_STEPS.map((step) => ({ step, state: 'pending' })),
    createdAt: preparedAt,
    consentedAt: preparedAt,
    finishedAt: preparedAt,
  }
  return ProfileMergeStaffCaseViewSchema.parse({
    policy: PROFILE_MERGE_STAFF_CASE_POLICY,
    caseId: randomUUID(),
    requestId: randomUUID(),
    operator: { userId: operator.id, sessionId: operator.regularSessionId },
    state: 'prepared',
    reason: 'recovery',
    note: 'Recuperação sintética conferida.',
    reviewed: summary,
    current: summary,
    nonce: randomUUID(),
    inspectionHash: 'a'.repeat(64),
    preparedAt,
    expiresAt: new Date(now + 14 * 60_000).toISOString(),
    confirmedAt: null,
    window: {
      checkedAt: new Date(now - 100).toISOString(),
      validUntil: new Date(now + 1900).toISOString(),
    },
  })
}
const request = (body: unknown, headers: Record<string, string> = {}) =>
  new ServerRequest('https://admin.test/api/profile-merge-reverts/prepare', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'sec-fetch-site': 'same-origin',
      [GUARDIAN_REVIEW_DOCUMENT_HEADER]: operator.regularSessionId ?? '',
      ...headers,
    },
    body: JSON.stringify(body),
  })
const prepare = (view: ProfileMergeStaffCaseView) => ({
  runId: view.current.runId,
  requestId: view.requestId,
  reason: view.reason,
  note: view.note,
})
const confirm = (view: ProfileMergeStaffCaseView) => ({
  runId: view.current.runId,
  caseId: view.caseId,
  nonce: view.nonce,
  inspectionHash: view.inspectionHash,
  acknowledged: true,
})

test('preparo, consulta e confirmação vinculam recibo, sessão e comando sem mandar identidade no corpo', async () => {
  const view = fixture(),
    calls: { path: string; options: CallOpts }[] = []
  let current = view
  const handlers = createProfileMergeRevertHandlers({
    session: async () => operator,
    gateway: async (path, options) => {
      calls.push({ path, options })
      return { status: 200, body: { case: current } }
    },
  })
  expect((await handlers.prepare(request(prepare(view)))).status).toBe(200)
  expect(calls[0]?.options.documentSessionId).toBe(operator.regularSessionId)
  expect(calls[0]?.options.body).toEqual({
    requestId: view.requestId,
    reason: view.reason,
    note: view.note,
  })
  expect(
    (await handlers.read(request({ runId: view.current.runId, caseId: view.caseId }))).status,
  ).toBe(200)
  expect(calls[1]?.options.method).toBe('GET')
  current = {
    ...view,
    state: 'confirmed',
    confirmedAt: new Date().toISOString(),
    current: { ...view.current, state: 'reverting' },
  }
  const reply = await handlers.confirm(request(confirm(view)))
  expect(reply.status).toBe(200)
  expect(reply.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[2]?.path).toBe(`/auth/admin/profile-merges/${view.current.runId}/revert`)
})

test('SID diferente, origem cruzada, identidade no corpo e tamanho excessivo não chegam ao Auth', async () => {
  const view = fixture()
  let calls = 0
  const handlers = createProfileMergeRevertHandlers({
    session: async () => operator,
    gateway: async () => {
      calls++
      return { status: 200, body: { case: view } }
    },
  })
  expect(
    (
      await handlers.prepare(
        request(prepare(view), { [GUARDIAN_REVIEW_DOCUMENT_HEADER]: randomUUID() }),
      )
    ).status,
  ).toBe(409)
  expect(
    (await handlers.prepare(request(prepare(view), { 'sec-fetch-site': 'same-site' }))).status,
  ).toBe(403)
  expect((await handlers.prepare(request({ ...prepare(view), userId: operator.id }))).status).toBe(
    400,
  )
  expect(
    (await handlers.prepare(request({ ...prepare(view), note: 'a'.repeat(13 * 1024) }))).status,
  ).toBe(413)
  expect(calls).toBe(0)
})

test('recibos de outro operador, caso, nonce, run e janela vencida são recusados', async () => {
  const view = fixture()
  const wrong: ProfileMergeStaffCaseView[] = [
    { ...view, operator: { ...view.operator, sessionId: randomUUID() } },
    { ...view, caseId: randomUUID() },
    { ...view, nonce: randomUUID() },
    { ...view, current: { ...view.current, runId: randomUUID() } },
    {
      ...view,
      window: {
        checkedAt: new Date(Date.now() - 3000).toISOString(),
        validUntil: new Date(Date.now() - 1000).toISOString(),
      },
    },
  ]
  for (const candidate of wrong) {
    const handlers = createProfileMergeRevertHandlers({
      session: async () => operator,
      gateway: async () => ({
        status: 200,
        body: { case: { ...candidate, state: 'confirmed', confirmedAt: view.preparedAt } },
      }),
    })
    expect((await handlers.confirm(request(confirm(view)))).status).toBe(503)
  }
})

test('step-up e troca da sessão são recusas explícitas; confirmação não é repetida no BFF', async () => {
  const view = fixture()
  let calls = 0
  const handlers = createProfileMergeRevertHandlers({
    session: async () => operator,
    gateway: async () => {
      calls++
      return { status: 403, body: { error: { code: 'PARENT_REAUTH_REQUIRED' } } }
    },
  })
  expect((await handlers.confirm(request(confirm(view)))).status).toBe(403)
  expect(calls).toBe(1)
})
