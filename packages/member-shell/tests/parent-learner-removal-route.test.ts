import { describe, expect, test } from 'bun:test'
import type { LearnerRemovalView } from '@sistemazero/core/account-removal/learner'
import type { SessionUser } from '../src/lib/types'
import { createParentLearnerRemovalRoutes } from '../src/routes/parent-learner-removal'

/** Exclusão definitiva do perfil da criança no Família: o BFF só repassa; quem decide é o Auth. */
const parentId = '22222222-aaaa-4222-8222-222222222222'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const profileId = '44444444-aaaa-4444-8444-444444444444'
const operationId = '55555555-aaaa-4555-8555-555555555555'
const parent: SessionUser = {
  id: parentId,
  email: 'parent@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sessionId,
}
const view: LearnerRemovalView = {
  operationId,
  target: { kind: 'learner_profile', profileId },
  state: 'scheduled',
  requestedAt: '2026-12-06T12:00:00.000Z',
  eraseAfter: '2026-12-13T12:00:00.000Z',
  cancelledAt: null,
  finalizedAt: null,
}

type Gateway = Parameters<typeof createParentLearnerRemovalRoutes>[1]
function fixture(status = 200, body: unknown = { removal: view }) {
  const calls: { path: string; options: Parameters<Gateway>[1] }[] = []
  const routes = createParentLearnerRemovalRoutes(
    { getSession: async () => parent },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  )
  return { routes, calls }
}
function request(method: 'GET' | 'POST', body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://familia.test/api/familia/children/${profileId}/exclusao`, {
    method,
    headers: {
      'x-sz-session': sessionId,
      'content-type': 'application/json',
      'sec-fetch-site': 'same-origin',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const context = { params: Promise.resolve({ id: profileId }) }

describe('exclusão do perfil da criança: BFF do Família', () => {
  test('lê o estado e pede com o "entendi"; o corpo vai ao Auth sem mais nada', async () => {
    const f = fixture()
    const read = await f.routes.removal.GET(request('GET'), context)
    expect(read.status).toBe(200)
    expect(await read.json()).toEqual({ removal: view })
    const asked = await f.routes.removal.POST(
      request('POST', { operationId, acknowledged: true }),
      context,
    )
    expect(asked.status).toBe(200)
    expect(f.calls.map((call) => [call.path, call.options.method ?? 'GET'])).toEqual([
      [`/auth/parents/profiles/${profileId}/removal`, 'GET'],
      [`/auth/parents/profiles/${profileId}/removal`, 'POST'],
    ])
    expect(f.calls[1]?.options.body).toEqual({ operationId, acknowledged: true })
  })

  test('sem o "entendi", de outro site ou com corpo estranho: nada chega ao Auth', async () => {
    const f = fixture()
    expect(
      (await f.routes.removal.POST(request('POST', { operationId, acknowledged: false }), context))
        .status,
    ).toBe(400)
    expect(
      (
        await f.routes.removal.POST(
          request('POST', { operationId, acknowledged: true }, { 'sec-fetch-site': 'cross-site' }),
          context,
        )
      ).status,
    ).toBe(403)
    expect(f.calls).toHaveLength(0)
  })

  test('as recusas do Auth viram frases para a família', async () => {
    const cases = [
      [403, 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED', 'Só o responsável principal'],
      [403, 'PARENT_REAUTH_REQUIRED', 'Entre novamente'],
      [409, 'LEARNER_REMOVAL_SCHOOL_LINKED', 'escola'],
    ] as const
    for (const [status, code, text] of cases) {
      const f = fixture(status, { error: { code, message: 'interno' } })
      const response = await f.routes.removal.POST(
        request('POST', { operationId, acknowledged: true }),
        context,
      )
      expect(response.status).toBe(status)
      const body = (await response.json()) as { error: { code: string; message: string } }
      expect(body.error.code).toBe(code)
      expect(body.error.message).toContain(text)
    }
  })

  test('cancelar vai à operação certa; resposta de outra criança é recusada', async () => {
    const f = fixture(200, {
      removal: { ...view, state: 'cancelled', cancelledAt: '2026-12-07T12:00:00.000Z' },
    })
    const cancelled = await f.routes.cancel.POST(request('POST'), {
      params: Promise.resolve({ id: profileId, operationId }),
    })
    expect(cancelled.status).toBe(200)
    expect(f.calls[0]?.path).toBe(
      `/auth/parents/profiles/${profileId}/removal/${operationId}/cancel`,
    )
    const other = fixture(200, {
      removal: { ...view, target: { kind: 'learner_profile', profileId: operationId } },
    })
    expect((await other.routes.removal.GET(request('GET'), context)).status).toBe(503)
  })

  test('outro pedido, resposta ausente ou desistência ainda agendada nunca confirmam uma escrita', async () => {
    for (const removal of [null, { ...view, operationId: parentId }]) {
      const f = fixture(200, { removal })
      expect(
        (await f.routes.removal.POST(request('POST', { operationId, acknowledged: true }), context))
          .status,
      ).toBe(503)
    }
    const f = fixture()
    expect(
      (
        await f.routes.cancel.POST(request('POST'), {
          params: Promise.resolve({ id: profileId, operationId }),
        })
      ).status,
    ).toBe(503)
  })
})

test('o desligamento explícito difere de um perfil ausente e de uma falha temporária', async () => {
  for (const status of [404, 503]) {
    const f = fixture(status, { error: { code: 'LEARNER_REMOVAL_DISABLED' } })
    for (const res of [
      await f.routes.list.GET(request('GET')),
      await f.routes.removal.GET(request('GET'), context),
    ]) {
      expect((await res.json()).error.code).toBe(
        status === 404 ? 'LEARNER_REMOVAL_DISABLED' : 'SERVICE_UNAVAILABLE',
      )
    }
  }
})
