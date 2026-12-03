import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import {
  AdultRemovalAdminPreflightSchema,
  AdultRemovalAdminRecoverySchema,
  AdultRemovalAdminStatusSchema,
} from '@sistemazero/core/account-removal/admin'
import { AdultRemovalCaseReceiptSchema } from '@sistemazero/core/account-removal/case'
import { AdultRemovalOperationReceiptSchema } from '@sistemazero/core/account-removal/confirmation'

/**
 * Remoção adulta V2 no Admin (P1-02/A6): o BFF só repassa ao Auth, com a conta do CAMINHO e os
 * campos do contrato; corpo torto, campo a mais ou id fora do formato param antes do gateway.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const calls: { path: string; method: string; body: unknown }[] = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }
const replies: { status: number; body: unknown }[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: { method?: string; body?: unknown } = {}) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body })
    return replies.shift() ?? reply
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const route = await import('../src/app/api/admin/users/[id]/adult-removal/route')
const ACCOUNT = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const OTHER = '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a'
const OP = 'c0000001-0000-4000-8000-000000000001'
const reason = 'Pedido de remoção conferido pela equipe com a família.'
const at = '2026-12-01T12:00:00.000Z',
  sha = 'a'.repeat(64),
  target = { kind: 'adult_account', accountId: ACCOUNT },
  counts = {
    profiles: 0,
    guardianships: 0,
    financialFamilies: 0,
    memberships: 0,
    adultInstitutionLinks: 0,
  },
  page = { items: [], total: 0, nextCursor: null },
  preflight = AdultRemovalAdminPreflightSchema.parse({
    executionState: 'paused',
    preflight: {
      source: 'auth-adult-removal-preflight-v1',
      request: {
        purpose: 'adult_removal_preflight',
        actor: { userId: OTHER, sessionId: OP },
        target,
        limit: 100,
        cursors: {
          profiles: null,
          guardianships: null,
          financialFamilies: null,
          memberships: null,
          adultInstitutionLinks: null,
        },
      },
      facts: {
        operator: { userId: OTHER, role: 'superadmin', userVersion: 0 },
        account: {
          accountId: ACCOUNT,
          role: 'customer',
          status: 'active',
          version: 0,
          createdAt: '2026-12-01T12:00:00.000000Z',
        },
        legacyDeletion: { prepared: false, completed: false },
        profiles: page,
        guardianships: page,
        financialFamilies: page,
        memberships: page,
        adultInstitutionLinks: page,
      },
      checkedAt: at,
      validUntil: '2026-12-01T12:00:02.000Z',
      snapshotHash: sha,
    },
  }),
  receipt = AdultRemovalCaseReceiptSchema.parse({
    id: OP,
    target,
    state: 'draft',
    captureHash: sha,
    scopeHash: sha,
    capturedAt: at,
    expiresAt: '2026-12-02T12:00:00.000Z',
    snapshotState: 'retained',
    cancelledAt: null,
    counts,
  }),
  operation = AdultRemovalOperationReceiptSchema.parse({
    operationId: OP,
    caseId: OP,
    target,
    state: 'confirmed',
    purposeHash: sha,
    confirmedAt: at,
    counts,
  }),
  statusView = AdultRemovalAdminStatusSchema.parse({
    operation,
    finalization: null,
    executionState: 'paused',
  }),
  context = (id = ACCOUNT) => ({ params: Promise.resolve({ id }) })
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
  replies.length = 0
  reply = { status: 200, body: { ok: true } }
})

test('cada passo vai ao Auth com a conta do caminho e só os campos do contrato', async () => {
  reply = { status: 200, body: preflight }
  expect((await post({ action: 'preflight' })).status).toBe(200)
  reply = { status: 200, body: receipt }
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
  reply = { status: 200, body: operation }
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
  reply = { status: 200, body: statusView }
  const status = await route.GET(
    new Request(`https://admin.test/api/admin/users/${ACCOUNT}/adult-removal?operationId=${OP}`),
    context(),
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
        context('x'),
      )
    ).status,
  ).toBe(400)
  expect(calls).toEqual([])
})

test('estado pausado é preservado; resposta de outra conta ou operação não vira acompanhamento', async () => {
  reply = { status: 200, body: statusView }
  const get = () =>
    route.GET(
      new Request(`https://admin.test/api/admin/users/${ACCOUNT}/adult-removal?operationId=${OP}`),
      context(),
    )
  const response = await get()
  expect((await response.json()).executionState).toBe('paused')
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  for (const wrong of [
    { ...statusView, operation: { ...operation, target: { ...target, accountId: OTHER } } },
    { ...statusView, operation: { ...operation, operationId: OTHER } },
    { ...statusView, executionState: 'running' },
  ]) {
    reply = { status: 200, body: wrong }
    expect((await get()).status).toBe(503)
  }
  reply = {
    status: 200,
    body: {
      ...preflight,
      preflight: {
        ...preflight.preflight,
        request: {
          ...preflight.preflight.request,
          target: { kind: 'adult_account', accountId: OTHER },
        },
        facts: { ...preflight.preflight.facts, account: null },
      },
    },
  }
  expect((await post({ action: 'preflight' })).status).toBe(503)
})

test('IDs UUID maiúsculos na entrada correlacionam com recibos canônicos', async () => {
  const uppercase = ACCOUNT.toUpperCase(),
    operationId = OP.toUpperCase(),
    accountVersion = {
      expectedAccountVersion: 0,
      expectedAccountCreatedAt: '2026-12-01T12:00:00.000000Z',
    }
  reply = { status: 200, body: preflight }
  expect((await post({ action: 'preflight' }, uppercase)).status).toBe(200)
  reply = { status: 200, body: receipt }
  expect(
    (await post({ action: 'capture', caseId: operationId, ...accountVersion, reason }, uppercase))
      .status,
  ).toBe(200)
  reply = { status: 200, body: operation }
  expect(
    (
      await post(
        {
          action: 'confirm',
          caseId: operationId,
          operationId,
          expectedCaptureHash: sha,
          expectedScopeHash: sha,
          reason,
        },
        uppercase,
      )
    ).status,
  ).toBe(200)
  reply = { status: 200, body: statusView }
  expect(
    (
      await route.GET(
        new Request(
          `https://admin.test/api/admin/users/${uppercase}/adult-removal?operationId=${operationId}`,
        ),
        context(uppercase),
      )
    ).status,
  ).toBe(200)
  expect(calls[0]?.body).toEqual({ accountId: ACCOUNT })
  expect(calls[1]?.body).toMatchObject({ caseId: OP, accountId: ACCOUNT })
  expect(calls[2]?.body).toMatchObject({ operationId: OP, caseId: OP, accountId: ACCOUNT })
})

test('recuperação por alvo preserva paginação e nunca interpreta404 como ausência de análise', async () => {
  const view = AdultRemovalAdminRecoverySchema.parse({
      operatorId: OTHER,
      target,
      executionState: 'paused',
      result: {
        state: 'cases',
        cases: [{ receipt, reason, canConfirm: true }],
        page: { limit: 1, nextCursor: null },
      },
    }),
    get = (query: string) =>
      route.GET(
        new Request(`https://admin.test/api/admin/users/${ACCOUNT}/adult-removal?${query}`),
        context(),
      )
  reply = { status: 200, body: view }
  const response = await get(`recovery=1&limit=1&cursor=${OTHER}`)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.path).toBe(
    `/auth/admin/adult-removal/targets/${ACCOUNT}/recovery?limit=1&cursor=${OTHER}`,
  )
  for (const body of [
    { ...view, target: { ...target, accountId: OTHER } },
    {
      ...view,
      result: {
        ...view.result,
        state: 'cases',
        cases: [
          {
            receipt: { ...receipt, target: { ...target, accountId: OTHER } },
            reason,
            canConfirm: true,
          },
        ],
        page: { limit: 1, nextCursor: null },
      },
    },
    { ...view, result: { state: 'cases', cases: [], page: { limit: 2, nextCursor: null } } },
  ]) {
    reply = { status: 200, body }
    expect((await get('recovery=1&limit=1')).status).toBe(503)
  }
  reply = { status: 404, body: { error: { code: 'NOT_FOUND' } } }
  expect((await get('recovery=1')).status).toBe(503)
  calls.length = 0
  for (const query of [
    'recovery=1&userId=x',
    'recovery=1&limit=0',
    'recovery=1&cursor=x',
    'recovery=1&recovery=1',
    `recovery=1&operationId=${OP}`,
  ])
    expect((await get(query)).status).toBe(400)
  expect(calls).toHaveLength(0)
})

test('cancelamento confere o alvo imutável antes do POST e exige recibo cancelled', async () => {
  const cancelled = { ...receipt, state: 'cancelled', cancelledAt: at }
  replies.push({ status: 200, body: receipt }, { status: 200, body: cancelled })
  expect(
    (await post({ action: 'cancel', caseId: OP, expectedScopeHash: sha, reason })).status,
  ).toBe(200)
  expect(calls.map((call) => [call.method, call.path])).toEqual([
    ['GET', `/auth/admin/adult-removal/cases/${OP}`],
    ['POST', `/auth/admin/adult-removal/cases/${OP}/cancel`],
  ])
  expect(calls[1]?.body).toEqual({ expectedScopeHash: sha, reason })
  calls.length = 0
  reply = { status: 200, body: { ...receipt, target: { ...target, accountId: OTHER } } }
  expect(
    (await post({ action: 'cancel', caseId: OP, expectedScopeHash: sha, reason })).status,
  ).toBe(503)
  expect(calls).toHaveLength(1)
  expect(calls[0]?.method).toBe('GET')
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

test('consulta específica do caso confere alvo e identificador; consultas misturadas são recusadas', async () => {
  const get = (query: string) =>
    route.GET(
      new Request(`https://admin.test/api/admin/users/${ACCOUNT}/adult-removal?${query}`),
      context(),
    )
  reply = { status: 200, body: receipt }
  const response = await get(`caseId=${OP}`)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.path).toBe(`/auth/admin/adult-removal/cases/${OP}`)
  for (const body of [
    { ...receipt, id: OTHER },
    { ...receipt, target: { ...target, accountId: OTHER } },
  ]) {
    reply = { status: 200, body }
    expect((await get(`caseId=${OP}`)).status).toBe(503)
  }
  calls.length = 0
  for (const query of [
    `caseId=${OP}&operationId=${OP}`,
    `caseId=${OP}&recovery=1`,
    'caseId=x',
    `caseId=${OP}&caseId=${OP}`,
  ])
    expect((await get(query)).status).toBe(400)
  expect(calls).toHaveLength(0)
})
