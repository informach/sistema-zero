import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { ReconcileConversationHistoryService } from '../../src/application/teacher-threads/reconcile-conversation-history.service'
import type {
  ConversationHistoryReconciliation,
  ReconcileConversationHistory,
} from '../../src/domain/conversations/conversation-history-reconciliation'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'

const at = Date.parse('2026-12-01T00:00:00Z')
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
    query: ReconcileConversationHistory = {
      planId: randomUUID(),
      expectedPlanHash: 'a'.repeat(64),
      expectedFreezeVersion: 1,
    },
    result: ConversationHistoryReconciliation = {
      planId: query.planId,
      planHash: query.expectedPlanHash,
      checkedAt: new Date(at).toISOString(),
      source: { mode: 'legacy', version: 0, operationId: null },
      range: {
        after: null,
        through: null,
        uncapturedIds: [],
        uncapturedTruncated: false,
        hasMore: false,
      },
      items: [],
      cohortMatches: false,
      wholeSourceMatches: false,
      activationAllowed: false,
    }
  return { actor, proof, query, result }
}
test('reconciliação exige consulta estrita e prova atual do mesmo ator antes de ler dados', async () => {
  const f = fixture()
  let requests = 0,
    reads = 0
  const service = new ReconcileConversationHistoryService(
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
  await expect(service.execute(f.actor, { ...f.query, authority: f.proof })).rejects.toThrow()
  expect(requests).toBe(0)
  await expect(
    service.execute({ ...f.actor, sessionId: randomUUID() }, f.query),
  ).rejects.toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  const denied = new ReconcileConversationHistoryService(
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
test('reconciliação captura ator e consulta antes da rede e mantém prazo até retorno', async () => {
  const f = fixture(),
    actor = { ...f.actor },
    query = structuredClone(f.query),
    proof = { ...f.proof, request: { actor, action: 'manage' as const } },
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at,
    observed: ReconcileConversationHistory | undefined
  const service = new ReconcileConversationHistoryService(
    {
      read: async (request) => {
        expect(request).toEqual(proof.request)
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
  f.query.planId = randomUUID()
  f.query.expectedFreezeVersion = 2
  release.resolve()
  expect(await failure).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  expect(observed).toEqual(query)
})
