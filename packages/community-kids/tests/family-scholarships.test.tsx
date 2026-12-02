import { afterEach, describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { act, cleanup, render, waitFor } from '@testing-library/react'

/**
 * "Bolsas da família" (P1-09): a rota do BFF só serve a sessão própria do responsável e remonta a
 * resposta pelo contrato; o cartão mostra programa, cobertura e período, some sem bolsa e nunca
 * mostra motivo ou justificativa.
 */
mock.module('server-only', () => ({}))
const { createFamilyScholarshipsRoute } = await import('../src/server/family-scholarships-route')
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
const parent = { status: 'active', kids: { kind: 'parent' } }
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
  test('rota: sessão do responsável lê a família da URL; resposta pelo contrato, sem cache', async () => {
    const target = route(parent, { status: 200, body: { items: [item] } })
    const response = await target.GET(new Request('http://kids.test/x'), context())
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(target.calls).toEqual([`/members/parents/families/${FAMILY}/scholarships`])
    expect(await response.json()).toEqual({ items: [item] })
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
    globalThis.fetch = (async (input: RequestInfo | URL) => {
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
              { id: FAMILY, state: 'active' },
              { id: OTHER, state: 'active' },
            ],
          }
      return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })
    }) as typeof fetch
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
