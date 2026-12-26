import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'

/**
 * P1-14 no Kids: os BFFs da ajuda da criança, que remontam as respostas pelos contratos do Core. As
 * telas estão em `recados.test.tsx`. Os recados do filho na área dos pais mudaram para o Família (`packages/familia/tests/support-routing.test.tsx`). O caso do responsável
 * abaixo confere a fábrica do member-shell (`createGuardianHelpRoutes`), que o Kids não monta mais
 * desde a fase 1 da remoção da área dos pais (05/12/2026) e o Família monta.
 */
mock.module('server-only', () => ({}))
const { createChildHelpRoutes, createGuardianHelpRoutes } = await import(
  '@sistemazero/member-shell/routes/support-routing'
)

describe('BFFs da ajuda', () => {
  const ID = randomUUID()
  const sessionOf = (user: unknown) => ({ getSession: async () => user as never })
  const student = { status: 'active', kids: { kind: 'student' }, activeProfile: { id: ID } }
  const parent = {
    id: '22222222-aaaa-4222-8222-222222222222',
    status: 'active',
    regularSessionId: '33333333-aaaa-4333-8333-333333333333',
  }

  test('criança: só a sessão de estudo; resposta fora do contrato vira indisponível', async () => {
    const calls: string[] = []
    const routes = createChildHelpRoutes({
      session: sessionOf(student),
      gateway: async (path) => {
        calls.push(path)
        return { status: 200, body: { state: 'delivered', requestId: ID, extra: 'x' } }
      },
    })
    const response = await routes.collection.POST(
      new Request('http://kids.test/api/members/help-requests', {
        method: 'POST',
        body: JSON.stringify({ any: 'thing' }),
      }),
    )
    expect(response.status).toBe(503)
    expect(calls).toEqual(['/members/help-requests'])
    const asParent = createChildHelpRoutes({
      session: sessionOf(parent),
      gateway: async () => ({ status: 200, body: {} }),
    })
    expect(
      (await asParent.collection.GET(new Request('http://kids.test/api/members/help-requests')))
        .status,
    ).toBe(403)
    // Responsável com um perfil ativo também não pede ajuda em nome da criança.
    const parentCalls: string[] = []
    const parentOnProfile = createChildHelpRoutes({
      session: sessionOf({ ...parent, activeProfile: { id: ID } }),
      gateway: async (path) => {
        parentCalls.push(path)
        return { status: 201, body: { state: 'delivered', requestId: ID } }
      },
    })
    expect(
      (
        await parentOnProfile.collection.POST(
          new Request('http://kids.test/api/members/help-requests', {
            method: 'POST',
            body: '{}',
          }),
        )
      ).status,
    ).toBe(403)
    expect(parentCalls).toEqual([])
    const support = createChildHelpRoutes({
      session: sessionOf({ ...student, act: { mode: 'readonly' } }),
      gateway: async () => ({ status: 201, body: {} }),
    })
    expect(
      (
        await support.report.POST(
          new Request('http://kids.test/api/ajuda/relato', { method: 'POST', body: '{}' }),
        )
      ).status,
    ).toBe(403)
  })

  test('relato: recibo só, sem repassar o que o Atendimento devolveu', async () => {
    const routes = createChildHelpRoutes({
      session: sessionOf(student),
      gateway: async () => ({ status: 201, body: { received: true, ticketId: 'nunca' } }),
    })
    const response = await routes.report.POST(
      new Request('http://kids.test/api/ajuda/relato', { method: 'POST', body: '{}' }),
    )
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ received: true })
  })

  test('responsável: só a sessão dele; recusa do Members chega como recusa', async () => {
    const routes = createGuardianHelpRoutes({
      session: sessionOf(parent),
      gateway: async () => ({
        status: 404,
        body: { error: { code: 'CONTENT_NOT_FOUND', message: 'Perfil não encontrado.' } },
      }),
    })
    const response = await routes.conversations.GET(
      new Request(`http://kids.test/api/parents/children/${ID}/recados`),
      { params: Promise.resolve({ id: ID }) },
    )
    expect(response.status).toBe(404)
    const asChild = createGuardianHelpRoutes({
      session: sessionOf(student),
      gateway: async () => ({ status: 200, body: {} }),
    })
    expect(
      (
        await asChild.requests.GET(new Request('http://kids.test/x'), {
          params: Promise.resolve({ id: ID }),
        })
      ).status,
    ).toBe(403)
  })
})
