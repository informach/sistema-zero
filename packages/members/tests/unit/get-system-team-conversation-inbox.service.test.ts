import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { GetSystemTeamConversationInboxService } from '../../src/application/teacher-threads/get-system-team-conversation-inbox.service'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import type {
  SystemTeamConversationInbox,
  SystemTeamConversationInboxQuery,
} from '../../src/domain/conversations/system-team-conversation-inbox'

const at = Date.parse('2026-12-01T00:00:00Z')
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    proof: ResolvedStaffConversationAuthorization = {
      state: 'resolved',
      request: { actor, action: 'read' },
      role: 'staff',
      userVersion: 0,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    },
    query: SystemTeamConversationInboxQuery = {
      audience: 'kids',
      subject: { kind: 'learner_profile', profileId: randomUUID() },
    },
    result: SystemTeamConversationInbox = {
      conversations: [],
      total: 0,
      unreadCount: 0,
      nextCursor: null,
    }
  return { actor, proof, query, result }
}
test('caixa da equipe recusa autoridade no corpo, prova alheia e negativa antes do reader', async () => {
  const f = fixture()
  let requests = 0,
    reads = 0
  const service = new GetSystemTeamConversationInboxService(
    {
      read: async () => {
        requests++
        return f.proof
      },
    },
    {
      read: async () => {
        reads++
        return f.result
      },
    },
    () => new Date(at),
  )
  await expect(service.execute(f.actor, { ...f.query, proof: f.proof })).rejects.toThrow()
  expect(requests).toBe(0)
  await expect(
    service.execute({ ...f.actor, sessionId: randomUUID() }, f.query),
  ).rejects.toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  const denied = new GetSystemTeamConversationInboxService(
    { read: async (request) => ({ state: 'denied', request }) },
    {
      read: async () => {
        reads++
        return f.result
      },
    },
    () => new Date(at),
  )
  await expect(denied.execute(f.actor, f.query)).rejects.toBeInstanceOf(ForbiddenError)
  expect(reads).toBe(0)
})
test('caixa da equipe captura filtro antes da rede e conserva prazo até retorno', async () => {
  const f = fixture(),
    query = structuredClone(f.query),
    actor = { ...f.actor },
    proof = { ...f.proof, request: { actor, action: 'read' as const } },
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at,
    observed: SystemTeamConversationInboxQuery | undefined
  const service = new GetSystemTeamConversationInboxService(
    {
      read: async () => {
        entered.resolve()
        await release.promise
        return proof
      },
    },
    {
      read: async (authority, selected) => {
        expect(authority.request.actor).toEqual(actor)
        observed = selected
        time = at + 2000
        return f.result
      },
    },
    () => new Date(time),
  )
  const pending = service.execute(f.actor, f.query),
    failure = pending.then(
      () => null,
      (error: unknown) => error,
    )
  await entered.promise
  f.actor.userId = randomUUID()
  f.query.audience = 'adult'
  f.query.subject = { kind: 'adult_account', accountId: randomUUID() }
  release.resolve()
  expect(await failure).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  expect(observed).toEqual({ ...query, limit: 50, unreadOnly: false })
})
