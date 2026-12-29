import { describe, expect, mock, test } from 'bun:test'
import type { ProfileMergeView } from '@sistemazero/core/profile-merge'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { createProfileMergeRoutes } from '../src/server/profile-merge'

/**
 * Lote M do Sistema Zero Escola: o BFF da junção do perfil da escola no da família. Só a própria
 * conta do responsável com o documento da mesma sessão; os corpos na régua do core; da resposta do
 * Auth só passam o status, o código, a frase e a junção validada. O Auth real confere de novo.
 */
const userId = '22222222-aaaa-4222-8222-222222222222'
const sid = '66666666-aaaa-4666-8666-666666666666'
const S = '44444444-aaaa-4444-8444-444444444444'
const F = '55555555-aaaa-4555-8555-555555555555'
const RUN = '77777777-aaaa-4777-8777-777777777777'
const parent: SessionUser = {
  id: userId,
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}

const view: ProfileMergeView = {
  runId: RUN,
  origin: 'taken_provisional',
  state: 'preview',
  source: { profileId: S, name: 'Bruno' },
  target: { profileId: F, name: 'Bruno' },
  institutionName: 'Escola Ipê Amarelo',
  preview: { peers: [], previewHash: 'a'.repeat(64), expiresAt: '2026-12-08T12:30:00.000Z' },
  steps: [],
  reason: null,
  createdAt: '2026-12-08T12:00:00.000Z',
  consentedAt: null,
  finishedAt: null,
}

type Call = { path: string; method?: string; body?: unknown }

function setup(
  replies: Record<string, GatewayResponse<unknown>>,
  session: SessionUser | null = parent,
) {
  const calls: Call[] = []
  const gatewayFetch = mock(async (path: string, opts?: { method?: string; body?: unknown }) => {
    calls.push({ path, ...opts })
    return (replies[path] ?? { status: 404, body: null }) as GatewayResponse<never>
  })
  const routes = createProfileMergeRoutes({
    getSession: async () => session,
    gatewayFetch: gatewayFetch as never,
  })
  return { routes, calls }
}

function request(method: string, body?: unknown, document: string | null = sid) {
  return new Request('https://familia.test/api/familia/juncoes', {
    method,
    headers: {
      'content-type': 'application/json',
      ...(document ? { 'x-sz-session': document } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const params = (value: Record<string, string>) => ({ params: Promise.resolve(value) })

describe('o BFF da junção', () => {
  test('sem sessão, nada vai ao Auth', async () => {
    const { routes, calls } = setup({}, null)
    const response = await routes.start.POST(
      request('POST', { sourceProfileId: S, targetProfileId: F }),
    )
    expect(response.status).toBe(401)
    expect(calls).toEqual([])
  })

  test('o documento de outra sessão recusa', async () => {
    const { routes, calls } = setup({})
    const response = await routes.start.POST(
      request('POST', { sourceProfileId: S, targetProfileId: F }, 'outra-sessao'),
    )
    expect(response.status).toBe(409)
    expect(calls).toEqual([])
  })

  test('começar devolve a junção validada', async () => {
    const { routes, calls } = setup({
      '/auth/parents/profile-merges': { status: 200, body: { merge: view } },
    })
    const response = await routes.start.POST(
      request('POST', { sourceProfileId: S, targetProfileId: F }),
    )
    expect(response.status).toBe(200)
    expect(((await response.json()) as { merge: ProfileMergeView }).merge.runId).toBe(RUN)
    expect(calls[0]?.body).toEqual({ sourceProfileId: S, targetProfileId: F })
  })

  test('a junção fora do contrato não passa', async () => {
    const { routes } = setup({
      [`/auth/parents/profile-merges/${RUN}`]: { status: 200, body: { merge: { runId: RUN } } },
    })
    const response = await routes.read.GET(request('GET'), params({ runId: RUN }))
    expect(response.status).toBe(502)
  })

  test('o consentimento leva a prévia e as escolhas; o "entre de novo" passa com o código', async () => {
    const { routes, calls } = setup({
      [`/auth/parents/profile-merges/${RUN}/consent`]: {
        status: 403,
        body: { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Entre de novo.' } },
      },
    })
    const body = {
      previewHash: 'a'.repeat(64),
      choices: { 'members:lesson:aula-1': 'school' },
      acknowledged: true,
    }
    const response = await routes.consent.POST(request('POST', body), params({ runId: RUN }))
    expect(response.status).toBe(403)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'PARENT_REAUTH_REQUIRED',
    )
    expect(calls[0]?.body).toEqual(body)
  })

  test('sem o "entendi", o consentimento nem sai', async () => {
    const { routes, calls } = setup({})
    const response = await routes.consent.POST(
      request('POST', { previewHash: 'a'.repeat(64), choices: {} }),
      params({ runId: RUN }),
    )
    expect(response.status).toBe(400)
    expect(calls).toEqual([])
  })

  test('com a junção desligada no Auth, a página do filho não recebe nenhum par', async () => {
    const { routes } = setup({})
    const response = await routes.candidates.GET(request('GET'), params({ id: F }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ candidates: [] })
  })
})
