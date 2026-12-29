import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  StaffConversationAuthorization,
  StaffConversationRequest,
} from '@sistemazero/core/staff'
import { HelpRoutingStaffService } from '../../src/application/support-routing/help-routing-staff.service'

// Protocol doubles only: these cases prove service authority/correlation, not PostgreSQL or Auth.
function fixture(mode: 'unavailable' | 'different-session' | 'expired' | 'allowed') {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    id = randomUUID(),
    calls: string[] = []
  let time = Date.parse('2027-02-01T13:00:00Z')
  const clock = () => new Date(time)
  const service = new HelpRoutingStaffService({
    clock,
    authority: {
      async read(request: StaffConversationRequest): Promise<StaffConversationAuthorization> {
        calls.push('authority')
        if (mode === 'unavailable') throw new Error('Auth offline')
        return {
          state: 'resolved',
          request:
            mode === 'different-session'
              ? { ...request, actor: { ...actor, sessionId: randomUUID() } }
              : request,
          role: 'staff',
          userVersion: 1,
          checkedAt: clock().toISOString(),
          validUntil: new Date(time + 1000).toISOString(),
        }
      },
    },
    targets: {
      async byId() {
        calls.push('target')
        return {
          subject: { kind: 'adult_account' as const, accountId: randomUUID() },
          scope: { audience: 'adult' as const, scopeKey: 'profile' },
        }
      },
    },
    repository: {
      async routeHistory() {
        calls.push('route')
        if (mode === 'expired') time += 1000
        return { route: null, events: [] }
      },
      async queueSummary() {
        calls.push('summary')
        if (mode === 'expired') time += 1000
        const empty = { count: 0, oldestAt: null }
        return {
          pending: empty,
          delivering: empty,
          awaitingTeam: empty,
          generatedAt: clock().toISOString(),
        }
      },
    },
  })
  return { actor, id, calls, service }
}

test('rota e resumo recusam Auth indisponível antes de consultar metadados', async () => {
  for (const method of ['route', 'summary'] as const) {
    const f = fixture('unavailable')
    await expect(
      method === 'route' ? f.service.route(f.actor, f.id) : f.service.summary(f.actor),
    ).rejects.toMatchObject({ code: 'STAFF_AUTHORITY_UNAVAILABLE' })
    expect(f.calls).toEqual(['authority'])
  }
})
test('não aceita prova de outra sessão nem resposta após a janela original', async () => {
  for (const mode of ['different-session', 'expired'] as const)
    for (const method of ['route', 'summary'] as const) {
      const f = fixture(mode)
      await expect(
        method === 'route' ? f.service.route(f.actor, f.id) : f.service.summary(f.actor),
      ).rejects.toMatchObject({ code: 'STAFF_AUTHORITY_UNAVAILABLE' })
      if (mode === 'different-session') expect(f.calls).toEqual(['authority'])
    }
})
test('rota resolve o alvo factual; resumo não cria um sujeito aluno', async () => {
  const f = fixture('allowed')
  expect(await f.service.route(f.actor, f.id)).toEqual({
    conversationId: f.id,
    route: null,
    events: [],
  })
  await f.service.summary(f.actor)
  expect(f.calls).toEqual(['authority', 'target', 'route', 'authority', 'summary'])
})
