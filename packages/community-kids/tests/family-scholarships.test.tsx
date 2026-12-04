import { afterEach, describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { act, cleanup, render, waitFor } from '@testing-library/react'

/**
 * "Bolsas da família" (P1-09): a rota do BFF só serve a sessão própria do responsável e remonta a
 * resposta pelo contrato; o cartão mostra programa, cobertura e período, some sem bolsa e nunca
 * mostra motivo ou justificativa.
 */
mock.module('server-only', () => ({}))
const { createFamilyScholarshipsRoute } = await import(
  '@sistemazero/member-shell/routes/family-scholarships'
)
const { FamilyScholarships, scholarshipCovers } = await import(
  '../src/app/pais/conta/_components/family-scholarships'
)

const FAMILY = randomUUID(),
  CHILD = randomUUID()
const item = {
  awardId: randomUUID(),
  programName: 'Bolsa Jornada Sistema Zero',
  covers: { journey: true, freeTools: true, game: false, library: false, profileCapacity: 1 },
  profileIds: [CHILD],
  state: 'active',
  period: { index: 1, startsAt: '2027-01-10T15:00:00.000Z', endsAt: '2027-07-10T15:00:00.000Z' },
  renewable: true,
}
const parent = {
  id: '22222222-aaaa-4222-8222-222222222222',
  status: 'active',
  kids: { kind: 'parent', sessionId: '33333333-aaaa-4333-8333-333333333333', authenticatedAt: 1 },
}
const context = (id: string = FAMILY) => ({ params: Promise.resolve({ id }) })

function route(user: unknown, reply: { status: number; body: unknown }) {
  const calls: string[] = []
  const handler = createFamilyScholarshipsRoute({
    session: { getSession: async () => user as never },
    gateway: async (path) => {
      calls.push(path)
      return reply
    },
  })
  return { calls, GET: handler.GET }
}

afterEach(() => cleanup())

describe('P1-09: bolsas da família na área dos pais', () => {
  test('erro depois da primeira página é visível e Tentar de novo reinicia a consulta completa', async () => {
    const first = 'a0000000-0000-4000-8000-000000000001'
    const second = 'a0000000-0000-4000-8000-000000000002'
    const original = globalThis.fetch
    let fail = true
    let starts = 0
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL) => {
        const path = String(input)
        if (path.includes('/bolsas'))
          return Response.json({ items: path.includes(second) ? [item] : [] })
        const next = new URL(path, 'http://kids.test').searchParams.has('cursor')
        if (next && fail)
          return Response.json(
            { error: { code: 'UNAVAILABLE', message: 'Indisponível' } },
            { status: 503 },
          )
        if (!next) starts += 1
        return Response.json({
          families: [
            {
              familyId: next ? second : first,
              version: 1,
              label: 'Família',
              createdAt: item.period.startsAt,
            },
          ],
          page: { limit: 50, nextCursor: next ? null : first },
        })
      },
      { preconnect: original.preconnect },
    )
    try {
      const view = render(<FamilyScholarships names={new Map([[CHILD, 'Lia']])} />)
      await waitFor(() => expect(view.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy())
      expect(view.container.querySelector('[data-scholarship]')).toBe(null)
      fail = false
      await act(async () => view.getByRole('button', { name: 'Tentar de novo' }).click())
      await waitFor(() => expect(view.container.textContent).toContain(item.programName))
      expect(starts).toBe(2)
    } finally {
      cleanup()
      globalThis.fetch = original
    }
  })

  test('cartão percorre o diretório manage_family e encontra a bolsa depois da primeira página', async () => {
    const ids = Array.from(
      { length: 51 },
      (_, index) => `a0000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    )
    const family = (familyId: string) => ({
      familyId,
      version: 1,
      label: 'Família gerenciável',
      createdAt: '2027-01-10T15:00:00.000Z',
    })
    const original = globalThis.fetch
    const calls: string[] = []
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL) => {
        const path = String(input)
        calls.push(path)
        const url = new URL(path, 'http://kids.test')
        const body =
          url.pathname === '/api/parents/familias/criacao'
            ? {
                families: (url.searchParams.has('cursor') ? ids.slice(50) : ids.slice(0, 50)).map(
                  family,
                ),
                page: { limit: 50, nextCursor: url.searchParams.has('cursor') ? null : ids[49] },
              }
            : {
                items: path.includes(`${ids[50]}/bolsas`)
                  ? [item]
                  : path.includes(`${ids[10]}/bolsas`)
                    ? [
                        {
                          ...item,
                          awardId: randomUUID(),
                          programName: 'Bolsa na décima primeira família',
                        },
                      ]
                    : [],
              }
        return Response.json(body)
      },
      { preconnect: original.preconnect },
    )
    try {
      const view = render(<FamilyScholarships names={new Map([[CHILD, 'Lia']])} />)
      await waitFor(() => expect(view.container.textContent).toContain(item.programName))
      expect(view.container.textContent).toContain('Bolsa na décima primeira família')
      expect(calls.filter((path) => path.includes('/bolsas'))).toHaveLength(51)
      expect(calls.filter((path) => path.includes('/criacao'))).toHaveLength(2)
      expect(calls).toContain(`/api/parents/familias/criacao?limit=50&cursor=${ids[49]}`)
      expect(
        calls.some(
          (path) => new URL(path, 'http://kids.test').pathname === '/api/parents/familias',
        ),
      ).toBe(false)
    } finally {
      cleanup()
      globalThis.fetch = original
    }
  })

  test('rota: sessão do responsável lê a família da URL; resposta pelo contrato, sem cache', async () => {
    const target = route(parent, { status: 200, body: { items: [item] } })
    const response = await target.GET(new Request('http://kids.test/x'), context())
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(target.calls).toEqual([`/members/parents/families/${FAMILY}/scholarships`])
    expect(await response.json()).toEqual({ items: [item] })
  })

  test('rota: a sessão regular do Família também porta o responsável', async () => {
    const target = route(
      { ...parent, kids: undefined, regularSessionId: '44444444-aaaa-4444-8444-444444444444' },
      { status: 200, body: { items: [item] } },
    )
    expect((await target.GET(new Request('http://kids.test/x'), context())).status).toBe(200)
    const mixed = route(
      { ...parent, regularSessionId: '44444444-aaaa-4444-8444-444444444444' },
      { status: 200, body: { items: [] } },
    )
    expect((await mixed.GET(new Request('http://kids.test/x'), context())).status).toBe(403)
    expect(mixed.calls).toEqual([])
  })

  test('rota: criança, sessão delegada, família inválida e campo restrito não passam', async () => {
    for (const user of [
      null,
      { status: 'active', kids: { kind: 'student' } },
      { ...parent, act: { sub: randomUUID() } },
      { ...parent, activeProfile: { id: randomUUID() } },
    ]) {
      const target = route(user, { status: 200, body: { items: [] } })
      expect(
        (await target.GET(new Request('http://kids.test/x'), context())).status,
      ).toBeGreaterThanOrEqual(401)
      expect(target.calls).toEqual([])
    }
    const invalid = route(parent, { status: 200, body: { items: [] } })
    expect((await invalid.GET(new Request('http://kids.test/x'), context('../outra'))).status).toBe(
      400,
    )
    const leaked = route(parent, {
      status: 200,
      body: { items: [{ ...item, reason: 'motivo restrito da equipe' }] },
    })
    const response = await leaked.GET(new Request('http://kids.test/x'), context())
    expect(response.status).toBe(503)
    expect(JSON.stringify(await response.json())).not.toContain('motivo restrito')
    expect(
      (
        await route(parent, { status: 403, body: {} }).GET(
          new Request('http://kids.test/x'),
          context(),
        )
      ).status,
    ).toBe(403)
  })

  test('cartão: mostra programa, cobertura, nome da criança e prazo; some quando não há bolsa', async () => {
    expect(scholarshipCovers(item as never)).toBe('a Jornada e as ferramentas de criação')
    const original = globalThis.fetch
    let bolsas: unknown = { items: [item] }
    let read = 0
    const OTHER = randomUUID()
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL) => {
        const url = String(input)
        // Outra família que esta conta não gere: 403 só dela, sem apagar as bolsas da primeira.
        if (url.includes(`/familias/${OTHER}/bolsas`))
          return new Response(JSON.stringify({ error: { code: 'FORBIDDEN', message: 'x' } }), {
            status: 403,
            headers: { 'content-type': 'application/json' },
          })
        if (url.includes('/bolsas')) read += 1
        const body = url.includes('/bolsas')
          ? bolsas
          : {
              families: [
                {
                  familyId: FAMILY,
                  version: 1,
                  label: 'Família de Lia',
                  createdAt: item.period.startsAt,
                },
                {
                  familyId: OTHER,
                  version: 1,
                  label: 'Outra família',
                  createdAt: item.period.startsAt,
                },
              ],
              page: { limit: 50, nextCursor: null },
            }
        return new Response(JSON.stringify(body), {
          headers: { 'content-type': 'application/json' },
        })
      },
      { preconnect: original.preconnect },
    )
    try {
      const shown = render(<FamilyScholarships names={new Map([[CHILD, 'Lia']])} />)
      await waitFor(() => {
        if (!shown.container.querySelector('[data-scholarship]')) throw new Error('sem cartão')
      })
      const text = shown.container.textContent ?? ''
      expect(text.includes('Bolsa Jornada Sistema Zero')).toBe(true)
      expect(text.includes('Cobre a Jornada e as ferramentas de criação para Lia.')).toBe(true)
      expect(text.includes('Ativa até 10/07/2027.')).toBe(true)
      expect(text.includes('A equipe pode renovar antes do fim.')).toBe(true)
      cleanup()
      bolsas = { items: [] }
      read = 0
      const empty = await act(async () => render(<FamilyScholarships names={new Map()} />))
      await waitFor(() => {
        if (read < 1) throw new Error('bolsas ainda não lidas')
      })
      await act(async () => {
        for (let tick = 0; tick < 3; tick += 1)
          await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(empty.container.textContent).toBe('')
    } finally {
      globalThis.fetch = original
    }
  })
})
