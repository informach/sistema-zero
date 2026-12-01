import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { GetConversationHistoryCaseService } from '../../src/application/teacher-threads/get-conversation-history-case.service'
import type {
  ConversationHistoryCase,
  ConversationHistoryCaseQuery,
} from '../../src/domain/conversations/conversation-history-case'
import { HistoryIdentitySourceUnavailableError } from '../../src/domain/conversations/history-identity-source'

const at = Date.parse('2026-12-01T00:00:00.000Z')
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    subjectId = randomUUID(),
    records: HistoryIdentityInspection['records'] = [
      { id: subjectId, account: null, profile: null, creation: null },
    ],
    inspection: HistoryIdentityInspection = {
      request: { actor, ids: [subjectId] },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 0,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
    },
    query: ConversationHistoryCaseQuery = {
      planId: randomUUID(),
      conversationId: randomUUID(),
      subjectId,
      expectedPlanHash: 'a'.repeat(64),
      expectedSourceHash: 'b'.repeat(64),
      limit: 10,
    },
    result: ConversationHistoryCase = {
      state: 'missing',
      planId: query.planId,
      conversationId: query.conversationId,
      capturedSourceHash: query.expectedSourceHash,
      currentSourceHash: null,
    }
  return { actor, inspection, query, result }
}

test('leitura do caso histórico recusa autoridade no corpo e fonte de outro ator antes de consultar conteúdo', async () => {
  const f = fixture()
  let reads = 0,
    requests = 0
  const service = new GetConversationHistoryCaseService(
    {
      inspect: async () => {
        requests++
        return f.inspection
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
  await expect(
    service.execute(f.actor, { ...f.query, operator: f.inspection.operator }),
  ).rejects.toThrow()
  expect(requests).toBe(0)
  await expect(
    service.execute({ userId: randomUUID(), sessionId: randomUUID() }, f.query),
  ).rejects.toBeInstanceOf(HistoryIdentitySourceUnavailableError)
  expect(reads).toBe(0)
})

test('leitura do caso histórico captura pedido antes da rede e conserva janela até a resposta privada', async () => {
  const f = fixture(),
    actor = { ...f.actor },
    query = structuredClone(f.query),
    inspection: HistoryIdentityInspection = {
      ...f.inspection,
      request: { actor, ids: [query.subjectId] },
      operator: { ...f.inspection.operator, request: { actor, action: 'manage' } },
    },
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at,
    observed: ConversationHistoryCaseQuery | undefined
  const service = new GetConversationHistoryCaseService(
    {
      inspect: async () => {
        entered.resolve()
        await release.promise
        return inspection
      },
    },
    {
      read: async (_proof, selected) => {
        observed = selected
        time = at + 2000
        return f.result
      },
    },
    () => new Date(time),
  )
  const pending = service.execute(f.actor, f.query)
  // Attach rejection handler before releasing the asynchronous source.
  const rejected = pending.then(
    () => null,
    (error: unknown) => error,
  )
  await entered.promise
  f.actor.userId = randomUUID()
  f.query.subjectId = randomUUID()
  f.query.limit = 100
  release.resolve()
  expect(await rejected).toBeInstanceOf(HistoryIdentitySourceUnavailableError)
  expect(observed).toEqual(query)
})
