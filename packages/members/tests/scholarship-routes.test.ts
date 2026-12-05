import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { ScholarshipService } from '../src/application/scholarships/scholarship.service'
import { scholarshipErrors } from '../src/domain/scholarships/scholarship-program'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { scholarshipRoutes } from '../src/interfaces/http/routes/scholarship.routes'

const token = 'bolsas-token-interno'
const userId = randomUUID(),
  sessionId = randomUUID()
const team = (role: string): Record<string, string> => ({
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: sessionId,
  'content-type': 'application/json',
})

type Service = Pick<ScholarshipService, keyof ScholarshipService>

function app(fail?: Error) {
  const calls: { method: string; args: unknown[] }[] = []
  const service = new Proxy({} as Service, {
    get: (_, method: string) => {
      return async (...args: unknown[]) => {
        calls.push({ method, args })
        if (fail) throw fail
        return { ok: method }
      }
    },
  })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(scholarshipRoutes({ service, internalToken: token, requireAdminEnabled: true }))
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  return { call, calls }
}

const decide = { operationId: randomUUID(), expectedVersion: 1 }
const program = {
  name: 'Bolsa Jornada',
  criteria: 'Critério educacional da equipe.',
  eligibility: 'Famílias diretas',
  scope: {
    benefits: {
      familyProfileCapacity: 2,
      libraryProfileCapacity: 0,
      additionalProfileCapacity: 0,
      journey: true,
      globalCommunity: true,
      freeTools: true,
      game: false,
      library: null,
      includesNewLibraryPublications: false,
      digitalCatalog: false,
    },
    libraryId: null,
    periodMonths: 6,
  },
  renewal: { kind: 'none' },
}
const budget = {
  startsOn: '2027-01-01',
  endsOn: '2028-01-01',
  placesLimit: 3,
  amountLimitCents: null,
  awardValueCents: null,
}

describe('P1-09: rotas das bolsas no Members', () => {
  test('escolha de biblioteca é paginada e exclusiva da administração', async () => {
    const { call, calls } = app()
    expect((await call('GET', '/members/admin/scholarship-libraries', team('staff'))).status).toBe(
      403,
    )
    const after = randomUUID()
    const response = await call(
      'GET',
      `/members/admin/scholarship-libraries?afterId=${after}&limit=2`,
      team('admin'),
    )
    expect(response.status).toBe(200)
    expect(calls).toEqual([
      {
        method: 'libraries',
        args: [
          { userId, sessionId },
          { afterId: after, limit: 2 },
        ],
      },
    ])
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(
      (await call('GET', '/members/admin/scholarship-libraries?limit=101', team('admin'))).status,
    ).toBe(400)
  })
  test('equipe lê, indica e retira indicação; ator é a sessão regular própria; sem cache', async () => {
    const { call, calls } = app()
    const response = await call('GET', '/members/admin/scholarship-programs', team('staff'))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const nomination = {
      operationId: randomUUID(),
      programId: randomUUID(),
      profileIds: [randomUUID()],
      justification: 'Critério educacional atendido pela equipe.',
    }
    expect(
      (await call('POST', '/members/admin/scholarship-awards', team('staff'), nomination)).status,
    ).toBe(200)
    const awardId = randomUUID()
    expect(
      (
        await call('POST', `/members/admin/scholarship-awards/${awardId}/cancel`, team('staff'), {
          ...decide,
          reason: 'Indicação feita por engano pela equipe.',
        })
      ).status,
    ).toBe(200)
    expect(calls.map((item) => item.method)).toEqual(['programs', 'nominate', 'cancel'])
    expect(calls[0]?.args[0]).toEqual({ userId, sessionId })
    expect(calls[2]?.args[1]).toBe(awardId)
  })

  test('aprovar, recusar, revogar, renovar, programa, orçamento e justificativa exigem administração', async () => {
    const { call, calls } = app()
    const awardId = randomUUID(),
      programId = randomUUID()
    for (const [method, path, body] of [
      ['POST', `/members/admin/scholarship-awards/${awardId}/approve`, decide],
      [
        'POST',
        `/members/admin/scholarship-awards/${awardId}/revoke`,
        { ...decide, reason: 'Motivo restrito da revogação.' },
      ],
      [
        'POST',
        `/members/admin/scholarship-awards/${awardId}/renew`,
        { ...decide, reason: 'Motivo restrito da renovação.' },
      ],
      [
        'POST',
        `/members/admin/scholarship-programs/${programId}/state`,
        { ...decide, state: 'active' },
      ],
      ['GET', `/members/admin/scholarship-awards/${awardId}/restricted`, undefined],
      [
        'POST',
        `/members/admin/scholarship-awards/${awardId}/reject`,
        { ...decide, reason: 'Motivo restrito da recusa da equipe.' },
      ],
      [
        'POST',
        '/members/admin/scholarship-programs',
        { operationId: randomUUID(), owner: { kind: 'platform' }, program },
      ],
      ['PATCH', `/members/admin/scholarship-programs/${programId}`, { ...decide, program }],
      ['POST', `/members/admin/scholarship-programs/${programId}/budgets`, { ...decide, budget }],
      [
        'PATCH',
        `/members/admin/scholarship-budgets/${programId}`,
        { ...decide, placesLimit: 5, amountLimitCents: null },
      ],
    ] as const)
      expect((await call(method, path, team('staff'), body)).status).toBe(403)
    expect(calls).toEqual([])
    const approved = await call(
      'POST',
      `/members/admin/scholarship-awards/${awardId}/approve`,
      team('admin'),
      decide,
    )
    expect(approved.status).toBe(200)
    expect(calls).toEqual([{ method: 'approve', args: [{ userId, sessionId }, awardId, decide] }])
  })

  test('suporte, origem sem token e corpo fora do contrato não chegam ao serviço', async () => {
    const { call, calls } = app()
    const awardId = randomUUID()
    const path = `/members/admin/scholarship-awards/${awardId}/approve`
    expect(
      (
        await call(
          'POST',
          path,
          { ...team('admin'), 'x-auth-impersonator-id': randomUUID() },
          decide,
        )
      ).status,
    ).toBe(403)
    expect(
      (await call('POST', path, { ...team('admin'), 'x-internal-token': 'outro' }, decide)).status,
    ).toBe(401)
    expect(
      (await call('POST', path, team('admin'), { ...decide, familyId: randomUUID() })).status,
    ).toBe(400)
    expect(calls).toEqual([])
  })

  test('erros das bolsas seguem a taxonomia: orçamento esgotado é 409, Auth fora é 503', async () => {
    const exhausted = await app(scholarshipErrors.budget()).call(
      'POST',
      `/members/admin/scholarship-awards/${randomUUID()}/approve`,
      team('admin'),
      decide,
    )
    expect(exhausted.status).toBe(409)
    expect(((await exhausted.json()) as { error: { code: string } }).error.code).toBe(
      'SCHOLARSHIP_BUDGET_EXHAUSTED',
    )
    const down = await app(scholarshipErrors.dependency()).call(
      'GET',
      '/members/admin/scholarship-finance',
      team('staff'),
    )
    expect(down.status).toBe(503)
  })

  test('família: só a sessão do responsável na área dos pais, com ator e família da rota', async () => {
    const { call, calls } = app()
    const familyId = randomUUID()
    const parent = {
      'x-internal-token': token,
      'x-auth-user-id': userId,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'parent',
      'x-auth-kids-session-id': sessionId,
    }
    const path = `/members/parents/families/${familyId}/scholarships`
    expect((await call('GET', path, parent)).status).toBe(200)
    expect(calls).toEqual([
      { method: 'familyScholarships', args: [{ userId, sessionId }, familyId] },
    ])
    expect((await call('GET', path, { ...parent, 'x-auth-kids-context': 'child' })).status).toBe(
      403,
    )
    expect(
      (await call('GET', path, { ...parent, 'x-auth-impersonator-id': randomUUID() })).status,
    ).toBe(403)
    expect(calls).toHaveLength(1)
  })
})
