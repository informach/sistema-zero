import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { ImportConversationHistoryService } from '../../src/application/teacher-threads/import-conversation-history.service'
import type {
  ConversationHistoryImportReceipt,
  ImportConversationHistory,
} from '../../src/domain/conversations/conversation-history-import'
import { HistoryIdentitySourceUnavailableError } from '../../src/domain/conversations/history-identity-source'

const at = Date.parse('2026-12-01T00:00:00.000Z')
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    subjectId = randomUUID(),
    records: HistoryIdentityInspection['records'] = [
      { id: subjectId, account: null, profile: null, creation: null },
    ],
    proof: HistoryIdentityInspection = {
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
    command: ImportConversationHistory = {
      id: randomUUID(),
      planId: randomUUID(),
      conversationId: randomUUID(),
      subjectId,
      classificationId: randomUUID(),
      backupId: randomUUID(),
      expectedPlanHash: 'a'.repeat(64),
      expectedSourceHash: 'b'.repeat(64),
      expectedFreezeVersion: 1,
      reason: 'Importação revisada do histórico preservado em backup.',
    },
    result: ConversationHistoryImportReceipt = {
      id: command.id,
      planId: command.planId,
      conversationId: command.conversationId,
      identity: { kind: 'adult_account', accountId: subjectId },
      audience: 'adult',
      scopeKey: 'profile',
      sourceHash: command.expectedSourceHash,
      targetHash: 'c'.repeat(64),
      resultHash: 'd'.repeat(64),
      messageCount: 0,
      staffReadCount: 0,
      importedAt: new Date(at).toISOString(),
      state: 'recorded',
    }
  return { actor, proof, command, result }
}

test('importação privada exige seleção de revisão e backup e não aceita autoridade no corpo ou fonte alheia', async () => {
  const f = fixture()
  let requests = 0,
    effects = 0
  const service = new ImportConversationHistoryService(
    {
      inspect: async () => {
        requests++
        return f.proof
      },
    },
    {
      import: async () => {
        effects++
        return f.result
      },
    },
    () => new Date(at),
  )
  for (const invalid of [
    { ...f.command, backupId: undefined },
    { ...f.command, classificationId: undefined },
    { ...f.command, proof: f.proof },
  ])
    await expect(service.execute(f.actor, invalid)).rejects.toThrow()
  expect(requests).toBe(0)
  await expect(
    service.execute({ userId: randomUUID(), sessionId: randomUUID() }, f.command),
  ).rejects.toBeInstanceOf(HistoryIdentitySourceUnavailableError)
  expect(effects).toBe(0)
})

test('importação privada captura seleção antes da rede e mantém autoridade até a entrega do recibo', async () => {
  const f = fixture(),
    actor = { ...f.actor },
    command = structuredClone(f.command),
    proof = {
      ...f.proof,
      request: { actor, ids: [command.subjectId] },
      operator: { ...f.proof.operator, request: { actor, action: 'manage' as const } },
    },
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let time = at,
    observed: ImportConversationHistory | undefined
  const service = new ImportConversationHistoryService(
    {
      inspect: async (request) => {
        expect(request).toEqual(proof.request)
        entered.resolve()
        await release.promise
        return proof
      },
    },
    {
      import: async (source, selected) => {
        expect(source.request.actor).toEqual(actor)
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
  f.command.backupId = randomUUID()
  f.command.reason = 'Mutação posterior não muda a operação já capturada.'
  release.resolve()
  expect(await failure).toBeInstanceOf(HistoryIdentitySourceUnavailableError)
  expect(observed).toEqual(command)
})
