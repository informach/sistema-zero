import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Bolsas no Admin (P1-09): o BFF valida ids e filtros antes do Gateway e remonta cada resposta pelo
 * contrato do Core. Campo a mais (justificativa na lista ou família no resumo financeiro) vira 502.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const calls: { path: string; method: string; body: unknown; query: unknown }[] = []
let reply: { status: number; body: unknown } = { status: 200, body: {} }
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; query?: unknown } = {},
  ) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body, query: opts.query })
    return reply
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const awards = await import('../src/app/api/scholarships/awards/route')
const decisions = await import(
  '../src/app/api/scholarships/awards/[awardId]/decisions/[action]/route'
)
const finance = await import('../src/app/api/scholarships/finance/route')
const restricted = await import('../src/app/api/scholarships/awards/[awardId]/restricted/route')
const libraries = await import('../src/app/api/scholarships/libraries/route')

const AWARD = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const at = '2027-01-10T15:00:00.000Z'
const award = {
  id: AWARD,
  programId: '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a',
  programName: 'Bolsa Jornada',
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
  renewal: { kind: 'review', maxRenewals: 2 },
  familyId: 'c0000001-0000-4000-8000-000000000001',
  profileIds: ['c0000002-0000-4000-8000-000000000002'],
  state: 'pending',
  version: 1,
  requestedBy: 'c0000003-0000-4000-8000-000000000003',
  decidedBy: null,
  decidedAt: null,
  period: null,
  renewalsUsed: 0,
  renewable: false,
  createdAt: at,
  updatedAt: at,
}
const params = <T extends Record<string, string>>(value: T) => ({ params: Promise.resolve(value) })
const post = (url: string, body: unknown) =>
  new Request(url, { method: 'POST', body: JSON.stringify(body) })

beforeEach(() => {
  calls.length = 0
  reply = { status: 200, body: {} }
})

describe('P1-09: BFF das bolsas', () => {
  test('catálogo publicado pagina por UUID, ignora parâmetros alheios e não tem cache', async () => {
    const library = { id: AWARD, slug: 'matematica-criativa', title: 'Matemática criativa' }
    reply = { status: 200, body: { items: [library], nextCursor: AWARD } }
    const response = await libraries.GET(
      new Request(
        `http://admin.test/api/scholarships/libraries?afterId=${AWARD}&limit=20&audience=kids&actor=forjado`,
      ),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(reply.body)
    expect(calls).toEqual([
      {
        path: '/members/admin/scholarship-libraries',
        method: 'GET',
        body: undefined,
        query: { afterId: AWARD, limit: 20 },
      },
    ])
  })

  test('catálogo rejeita cursor/limite inválido antes do Gateway e campos privados do produtor', async () => {
    for (const query of ['afterId=outro', 'limit=101', 'limit=0', 'limit=1.5'])
      expect(
        (await libraries.GET(new Request(`http://admin.test/api/scholarships/libraries?${query}`)))
          .status,
      ).toBe(400)
    expect(calls).toEqual([])
    reply = {
      status: 200,
      body: {
        items: [{ id: AWARD, slug: 'matematica', title: 'Matemática', guide: 'privado' }],
        nextCursor: null,
      },
    }
    expect(
      (await libraries.GET(new Request('http://admin.test/api/scholarships/libraries'))).status,
    ).toBe(502)
    expect(calls.at(-1)?.query).toEqual({ limit: 100 })
  })

  test('lista só leva ao Gateway os filtros conhecidos e devolve a página pelo contrato', async () => {
    reply = { status: 200, body: { items: [award], nextCursor: null } }
    const response = await awards.GET(
      new Request(`http://admin.test/api/scholarships/awards?filter=pending&audience=kids&x=1`),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(calls).toEqual([
      {
        path: '/members/admin/scholarship-awards',
        method: 'GET',
        body: undefined,
        query: { filter: 'pending', programId: null, cursor: null, limit: 50 },
      },
    ])
    expect(await response.json()).toEqual({ items: [award], nextCursor: null })
  })

  test('justificativa ou campo a mais na resposta não chega à tela', async () => {
    reply = {
      status: 200,
      body: { items: [{ ...award, justification: 'texto restrito' }], nextCursor: null },
    }
    const leaked = await awards.GET(
      new Request('http://admin.test/api/scholarships/awards?filter=pending'),
    )
    expect(leaked.status).toBe(502)
    expect(JSON.stringify(await leaked.json())).not.toContain('texto restrito')
    reply = {
      status: 200,
      body: {
        generatedAt: at,
        programs: [
          {
            programId: award.programId,
            name: 'Bolsa Jornada',
            ownerKind: 'platform',
            state: 'active',
            activeAwards: 1,
            pendingAwards: 0,
            budgets: [],
            familyIds: [award.familyId],
          },
        ],
      },
    }
    expect((await finance.GET()).status).toBe(502)
  })

  test('filtro, ação ou id fora do formato param antes do Gateway', async () => {
    expect(
      (await awards.GET(new Request('http://admin.test/api/scholarships/awards?filter=tudo')))
        .status,
    ).toBe(400)
    expect(
      (
        await decisions.POST(
          post('http://admin.test/x', {}),
          params({ awardId: AWARD, action: 'delete' }),
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await decisions.POST(
          post('http://admin.test/x', {}),
          params({ awardId: '../programs', action: 'approve' }),
        )
      ).status,
    ).toBe(404)
    expect(
      (await restricted.GET(new Request('http://admin.test/x'), params({ awardId: 'nao-e-uuid' })))
        .status,
    ).toBe(404)
    expect(calls).toEqual([])
  })

  test('decisão segue com o corpo do navegador para o caminho exato; erro do Members é repassado', async () => {
    reply = {
      status: 409,
      body: { error: { code: 'SCHOLARSHIP_BUDGET_EXHAUSTED', message: 'Sem orçamento.' } },
    }
    const body = { operationId: 'c0000004-0000-4000-8000-000000000004', expectedVersion: 1 }
    const response = await decisions.POST(
      post('http://admin.test/x', body),
      params({ awardId: AWARD, action: 'approve' }),
    )
    expect(response.status).toBe(409)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'SCHOLARSHIP_BUDGET_EXHAUSTED',
    )
    expect(calls).toEqual([
      {
        path: `/members/admin/scholarship-awards/${AWARD}/approve`,
        method: 'POST',
        body,
        query: undefined,
      },
    ])
  })
})
