import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { MarkSystemTeamConversationsReadService } from '../../src/application/teacher-threads/mark-system-team-conversations-read.service'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import type {
  MarkSystemTeamConversationsRead,
  SystemTeamConversationsReadReceipt,
} from '../../src/domain/conversations/system-team-conversation-read'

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
    command: MarkSystemTeamConversationsRead = {
      audience: 'kids',
      items: [
        {
          subject: { kind: 'learner_profile', profileId: randomUUID() },
          conversationId: randomUUID(),
          throughSequence: 2,
        },
      ],
    },
    result: SystemTeamConversationsReadReceipt = { conversations: [] }
  return { actor, proof, command, result }
}
test('leitura em lote exige pedido limitado, sem IDs duplicados ou prova no corpo antes de consultar Auth', async () => {
  const f = fixture()
  let requests = 0,
    marks = 0
  const service = new MarkSystemTeamConversationsReadService(
      {
        read: async () => {
          requests++
          return f.proof
        },
      },
      {
        mark: async () => {
          marks++
          return f.result
        },
      },
      () => new Date(at),
    ),
    item = f.command.items[0]
  if (!item) throw new Error('Item ausente.')
  for (const command of [
    { ...f.command, authority: f.proof },
    { ...f.command, items: [] },
    { ...f.command, items: [item, item] },
    {
      ...f.command,
      items: Array.from({ length: 51 }, () => ({ ...item, conversationId: randomUUID() })),
    },
  ])
    await expect(service.execute(f.actor, command)).rejects.toThrow()
  expect(requests).toBe(0)
  await expect(
    service.execute({ ...f.actor, sessionId: randomUUID() }, f.command),
  ).rejects.toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  const denied = new MarkSystemTeamConversationsReadService(
    { read: async (request) => ({ state: 'denied', request }) },
    {
      mark: async () => {
        marks++
        return f.result
      },
    },
    () => new Date(at),
  )
  await expect(denied.execute(f.actor, f.command)).rejects.toBeInstanceOf(ForbiddenError)
  expect(marks).toBe(0)
})
test('leitura em lote captura namespace e corte antes da rede e não devolve resultado após prazo', async () => {
  const f = fixture(),
    command = structuredClone(f.command),
    actor = { ...f.actor },
    proof = { ...f.proof, request: { actor, action: 'read' as const } },
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at,
    observed: MarkSystemTeamConversationsRead | undefined
  const service = new MarkSystemTeamConversationsReadService(
    {
      read: async () => {
        entered.resolve()
        await release.promise
        return proof
      },
    },
    {
      mark: async (authority, selected) => {
        expect(authority.request.actor).toEqual(actor)
        observed = selected
        time = at + 2000
        return f.result
      },
    },
    () => new Date(time),
  )
  const pending = service.execute(f.actor, f.command),
    failure = pending.then(
      () => null,
      (error: unknown) => error,
    )
  await entered.promise
  f.actor.userId = randomUUID()
  const item = f.command.items[0]
  if (!item) throw new Error('Item ausente.')
  item.throughSequence = 100
  item.subject = { kind: 'adult_account', accountId: randomUUID() }
  release.resolve()
  expect(await failure).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  expect(observed).toEqual(command)
})
