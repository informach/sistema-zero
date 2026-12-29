import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { FreezeConversationSourceService } from '../../src/application/teacher-threads/freeze-conversation-source.service'
import type {
  ConversationSourceFreezeReceipt,
  FreezeConversationSource,
} from '../../src/domain/conversations/conversation-source-control'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'

const at = Date.parse('2026-12-01T00:00:00.000Z')
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    proof: ResolvedStaffConversationAuthorization = {
      state: 'resolved',
      request: { actor, action: 'manage' },
      role: 'admin',
      userVersion: 0,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    },
    command: FreezeConversationSource = {
      id: randomUUID(),
      action: 'freeze',
      expectedVersion: 0,
      reason: 'Pausa planejada para preservar a fonte histórica.',
    },
    result: ConversationSourceFreezeReceipt = {
      operationId: command.id,
      source: { mode: 'frozen', version: 1, operationId: command.id },
      performedBy: actor.userId,
      createdAt: new Date(at).toISOString(),
      state: 'recorded',
    }
  return { actor, proof, command, result }
}

test('pausa administrativa não aceita autoridade no corpo, prova alheia ou negativa antes do efeito', async () => {
  const f = fixture()
  let effects = 0,
    reads = 0
  const service = new FreezeConversationSourceService(
    {
      read: async () => {
        reads++
        return f.proof
      },
    },
    {
      freeze: async () => {
        effects++
        return f.result
      },
    },
    () => new Date(at),
  )
  await expect(service.execute(f.actor, { ...f.command, proof: f.proof })).rejects.toThrow()
  expect(reads).toBe(0)
  await expect(
    service.execute({ userId: randomUUID(), sessionId: randomUUID() }, f.command),
  ).rejects.toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  const denied = new FreezeConversationSourceService(
    { read: async (request) => ({ state: 'denied', request }) },
    {
      freeze: async () => {
        effects++
        return f.result
      },
    },
    () => new Date(at),
  )
  await expect(denied.execute(f.actor, f.command)).rejects.toBeInstanceOf(ForbiddenError)
  expect(effects).toBe(0)
})

test('pausa administrativa captura conta, SID e comando antes da consulta e mantém prazo final', async () => {
  const f = fixture(),
    actor = { ...f.actor },
    command = structuredClone(f.command),
    proof = { ...f.proof, request: { actor, action: 'manage' as const } },
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at,
    observed: FreezeConversationSource | undefined
  const service = new FreezeConversationSourceService(
    {
      read: async (request) => {
        expect(request).toEqual(proof.request)
        entered.resolve()
        await release.promise
        return proof
      },
    },
    {
      freeze: async (authority, selected) => {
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
  f.actor.sessionId = randomUUID()
  f.command.reason = 'Mutação posterior não muda a operação em andamento.'
  release.resolve()
  expect(await failure).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  expect(observed).toEqual(command)
})
