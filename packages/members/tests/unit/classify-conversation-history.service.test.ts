import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityInspectionRequest,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { ClassifyConversationHistoryService } from '../../src/application/teacher-threads/classify-conversation-history.service'
import type { ClassifyConversationHistory } from '../../src/domain/conversations/conversation-history-classification'
import { HistoryIdentitySourceUnavailableError } from '../../src/domain/conversations/history-identity-source'
import type { ConversationHistoryClassificationRepository } from '../../src/domain/ports/conversation-history-classification-repository.port'

const at = Date.parse('2026-12-01T00:00:00.000Z')
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    subjectId = randomUUID(),
    records: HistoryIdentityInspection['records'] = [
      { id: subjectId, account: null, profile: null, creation: null },
    ],
    inspection: HistoryIdentityInspection = {
      request: { actor, ids: [subjectId] },
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 0,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
    },
    command: ClassifyConversationHistory = {
      id: randomUUID(),
      planId: randomUUID(),
      conversationId: randomUUID(),
      subjectId,
      expectedPlanHash: 'a'.repeat(64),
      expectedSourceHash: 'b'.repeat(64),
      expectedIdentityHash: inspection.snapshotHash,
      replaces: null,
      reason: 'Evidência insuficiente mantém histórico em revisão.',
      decision: { state: 'needs_review' },
    },
    result: Awaited<ReturnType<ConversationHistoryClassificationRepository['classify']>> = {
      state: 'recorded',
      classification: {
        id: command.id,
        planId: command.planId,
        conversationId: command.conversationId,
        sourceUserId: subjectId,
        sourceHash: command.expectedSourceHash,
        identityHash: inspection.snapshotHash,
        decision: { state: 'needs_review' },
        replaces: null,
        reviewedBy: actor.userId,
        createdAt: new Date(at).toISOString(),
      },
    }
  return { actor, inspection, command, result }
}

test('revisão histórica recusa autoridade no corpo e fonte trocada antes de qualquer escrita', async () => {
  const f = fixture()
  let effects = 0,
    requests = 0
  const service = new ClassifyConversationHistoryService(
    {
      inspect: async () => {
        requests++
        return f.inspection
      },
    },
    {
      classify: async () => {
        effects++
        return f.result
      },
    },
    () => new Date(at),
  )
  await expect(
    service.execute(f.actor, { ...f.command, operator: f.inspection.operator }),
  ).rejects.toThrow()
  expect(requests).toBe(0)
  const otherActor = { userId: randomUUID(), sessionId: randomUUID() }
  await expect(service.execute(otherActor, f.command)).rejects.toBeInstanceOf(
    HistoryIdentitySourceUnavailableError,
  )
  expect(effects).toBe(0)
})

test('revisão histórica captura ator e comando antes da rede e congela a evidência recebida', async () => {
  const f = fixture(),
    originalActor = { ...f.actor },
    originalCommand = structuredClone(f.command),
    entered = Promise.withResolvers<HistoryIdentityInspectionRequest>(),
    release = Promise.withResolvers<void>()
  let captured: HistoryIdentityInspection | undefined,
    capturedCommand: ClassifyConversationHistory | undefined
  const service = new ClassifyConversationHistoryService(
    {
      inspect: async (request) => {
        entered.resolve(request)
        await release.promise
        return {
          ...f.inspection,
          request: { actor: originalActor, ids: [originalCommand.subjectId] },
          operator: {
            ...f.inspection.operator,
            request: { actor: originalActor, action: 'manage' },
          },
        }
      },
    },
    {
      classify: async (source, command) => {
        captured = source
        capturedCommand = command
        return f.result
      },
    },
    () => new Date(at),
  )
  const pending = service.execute(f.actor, f.command)
  expect(await entered.promise).toEqual({ actor: originalActor, ids: [originalCommand.subjectId] })
  f.actor.userId = randomUUID()
  f.actor.sessionId = randomUUID()
  f.command.subjectId = randomUUID()
  f.command.reason = 'Outra razão não pode alterar o comando já recebido.'
  release.resolve()
  expect(await pending).toEqual(f.result)
  expect(capturedCommand).toEqual(originalCommand)
  expect(captured?.request.actor).toEqual(originalActor)
  expect(Object.isFrozen(captured?.records)).toBe(true)
  expect(Object.isFrozen(captured?.records[0])).toBe(true)
})

test('revisão histórica não executa SQL se fonte falha e não entrega resposta após expirar a janela', async () => {
  const f = fixture()
  let time = at,
    effects = 0
  const repository: ConversationHistoryClassificationRepository = {
      classify: async () => {
        effects++
        time = at + 2000
        return f.result
      },
    },
    unavailable = new ClassifyConversationHistoryService(
      {
        inspect: async () => {
          throw new HistoryIdentitySourceUnavailableError()
        },
      },
      repository,
      () => new Date(time),
    )
  await expect(unavailable.execute(f.actor, f.command)).rejects.toBeInstanceOf(
    HistoryIdentitySourceUnavailableError,
  )
  expect(effects).toBe(0)
  const service = new ClassifyConversationHistoryService(
    { inspect: async () => f.inspection },
    repository,
    () => new Date(time),
  )
  await expect(service.execute(f.actor, f.command)).rejects.toBeInstanceOf(
    HistoryIdentitySourceUnavailableError,
  )
  expect(effects).toBe(1)
})
