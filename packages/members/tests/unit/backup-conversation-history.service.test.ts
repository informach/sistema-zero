import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { BackupConversationHistoryService } from '../../src/application/teacher-threads/backup-conversation-history.service'
import type {
  BackupConversationHistory,
  ConversationHistoryBackupReceipt,
} from '../../src/domain/conversations/conversation-history-backup'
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
    command: BackupConversationHistory = {
      id: randomUUID(),
      planId: randomUUID(),
      conversationId: randomUUID(),
      subjectId,
      classificationId: randomUUID(),
      expectedPlanHash: 'a'.repeat(64),
      expectedSourceHash: 'b'.repeat(64),
      expectedFreezeVersion: 1,
      retentionDays: 1,
      reason: 'Cópia revisada e privada com prazo de retenção explícito.',
    },
    result: ConversationHistoryBackupReceipt = {
      id: command.id,
      planId: command.planId,
      conversationId: command.conversationId,
      sourceHash: command.expectedSourceHash,
      messageCount: 0,
      staffReadCount: 0,
      createdAt: new Date(at).toISOString(),
      expiresAt: new Date(at + 86400000).toISOString(),
      purgedAt: null,
      availability: 'retained',
      state: 'recorded',
    }
  return { actor, proof, command, result }
}

test('backup privado exige retenção explícita e recusa autoridade no corpo ou fonte alheia antes do SQL', async () => {
  const f = fixture()
  let requests = 0,
    effects = 0
  const service = new BackupConversationHistoryService(
    {
      inspect: async () => {
        requests++
        return f.proof
      },
    },
    {
      create: async () => {
        effects++
        return f.result
      },
    },
    () => new Date(at),
  )
  for (const invalid of [
    { ...f.command, retentionDays: undefined },
    { ...f.command, retentionDays: 0 },
    { ...f.command, retentionDays: 31 },
    { ...f.command, proof: f.proof },
  ])
    await expect(service.execute(f.actor, invalid)).rejects.toThrow()
  expect(requests).toBe(0)
  await expect(
    service.execute({ userId: randomUUID(), sessionId: randomUUID() }, f.command),
  ).rejects.toBeInstanceOf(HistoryIdentitySourceUnavailableError)
  expect(effects).toBe(0)
})

test('backup privado captura comando antes da rede e não entrega recibo após expirar a autorização', async () => {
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
    observed: BackupConversationHistory | undefined
  const service = new BackupConversationHistoryService(
    {
      inspect: async (request) => {
        expect(request).toEqual(proof.request)
        entered.resolve()
        await release.promise
        return proof
      },
    },
    {
      create: async (inspection, selected) => {
        expect(inspection.request.actor).toEqual(actor)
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
  f.command.retentionDays = 30
  release.resolve()
  expect(await failure).toBeInstanceOf(HistoryIdentitySourceUnavailableError)
  expect(observed).toEqual(command)
})
