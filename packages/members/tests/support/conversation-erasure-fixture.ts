import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type { ClassifyConversationHistory } from '../../src/domain/conversations/conversation-history-classification'
import { DrizzleConversationHistoryBackupRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-backup.repository'
import { DrizzleConversationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-classification.repository'
import { DrizzleConversationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-import.repository'
import { DrizzleConversationHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-plan.repository'
import { DrizzleConversationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-activation.repository'
import { DrizzleConversationSourceControlRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-control.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleTeacherThreadRepository } from '../../src/infrastructure/persistence/drizzle/teacher-thread.repository'

/** Auth facts are labelled protocol fixtures; every historical/cutover effect uses the real SQL workflow. */
export async function importedAdultAndEqualChildFixture(
  db: Database,
  clock: () => Date,
  additionalAdultId?: string,
) {
  const accountId = randomUUID(),
    creator = accountId,
    authorizer = randomUUID(),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    marker = `ADULT_PRIVATE_${randomUUID()}`,
    proof = (): ResolvedStaffConversationAuthorization => {
      const checkedAt = clock().getTime()
      return {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(checkedAt).toISOString(),
        validUntil: new Date(checkedAt + 2000).toISOString(),
      }
    },
    record: HistoryIdentityRecord = {
      id: accountId,
      account: {
        id: accountId,
        createdAt: '2026-11-29T00:00:00.000001Z',
        status: 'active' as const,
        version: 0,
        removalMarked: false,
      },
      profile: {
        id: accountId,
        recordCreatorAccountId: creator,
        createdAt: '2026-11-29T00:00:00.000001Z',
        status: 'active' as const,
        detailsVersion: 1,
      },
      creation: {
        profileId: accountId,
        creatorAccountId: creator,
        requestId: randomUUID(),
        createdAt: '2026-11-29T00:00:00.000001Z',
      },
    },
    records: HistoryIdentityRecord[] = [record],
    inspection = (subjectId: string = accountId) => {
      const fact = records.find((record) => record.id === subjectId)
      if (!fact) throw new Error('Fato Auth correlacionado ausente')
      return HistoryIdentityInspectionSchema.parse({
        request: { actor, ids: [subjectId] },
        operator: proof(),
        records: [fact],
        snapshotHash: sha256Hex(canonicalHistoryIdentityRecords([fact])),
      })
    },
    legacy = new DrizzleTeacherThreadRepository(db)
  const adultId = await legacy.ensureThread({
      userId: accountId,
      accountId,
      audience: 'adult',
      contextType: 'general',
      contextRef: null,
      title: marker,
      now: clock(),
    }),
    childId = await legacy.ensureThread({
      userId: accountId,
      accountId: creator,
      audience: 'kids',
      contextType: 'general',
      contextRef: null,
      title: 'Conversa infantil preservada',
      now: clock(),
    })
  for (const [threadId, body] of [
    [adultId, marker],
    [childId, 'Criação infantil continua com o responsável atual.'],
  ] as const) {
    await legacy.appendMessage({
      threadId,
      authorRole: 'student',
      authorId: accountId,
      authorName: null,
      body,
      now: clock(),
    })
    await legacy.markReadByTeacher(threadId, actor.userId)
  }
  let otherAdultThread: string | null = null
  if (additionalAdultId) {
    records.push({
      id: additionalAdultId,
      account: {
        id: additionalAdultId,
        createdAt: '2026-11-29T00:00:00.000001Z',
        status: 'active',
        version: 0,
        removalMarked: false,
      },
      profile: null,
      creation: null,
    })
    otherAdultThread = await legacy.ensureThread({
      userId: additionalAdultId,
      accountId: additionalAdultId,
      audience: 'adult',
      contextType: 'general',
      contextRef: null,
      title: 'Outro adulto da mesma captura',
      now: clock(),
    })
    await legacy.appendMessage({
      threadId: otherAdultThread,
      authorRole: 'student',
      authorId: additionalAdultId,
      authorName: null,
      body: 'Outro histórico adulto qualificado.',
      now: clock(),
    })
    await legacy.markReadByTeacher(otherAdultThread, actor.userId)
  }
  const { plan } = await new DrizzleConversationHistoryPlanRepository(db, clock).capture(proof(), {
      id: randomUUID(),
      after: null,
      limit: 200,
      reason: `Captura mista: ${marker}`,
    }),
    classificationRepo = new DrizzleConversationHistoryClassificationRepository(db, clock),
    backupRepo = new DrizzleConversationHistoryBackupRepository(db, clock),
    importRepo = new DrizzleConversationHistoryImportRepository(db, clock),
    packets = []
  for (const candidate of plan.candidates) {
    const kind = candidate.id === childId ? 'learner_profile' : 'adult_account',
      classification: ClassifyConversationHistory = {
        id: randomUUID(),
        planId: plan.id,
        conversationId: candidate.id,
        subjectId: candidate.subjectId,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        expectedIdentityHash: inspection(candidate.subjectId).snapshotHash,
        replaces: null,
        reason:
          kind === 'adult_account'
            ? `Histórico adulto conferido: ${marker}`
            : 'Histórico infantil conferido na origem factual.',
        decision: { state: 'classified', basis: 'reviewed_personal_history', subjectKind: kind },
      }
    await classificationRepo.classify(inspection(candidate.subjectId), classification)
    packets.push({ candidate, classification, kind })
  }
  await new DrizzleConversationSourceControlRepository(db, clock).freeze(proof(), {
    id: randomUUID(),
    action: 'freeze',
    expectedVersion: 0,
    reason: 'Pausa real antes da importação revisada da fixture.',
  })
  const imported = []
  for (const packet of packets) {
    const reason =
        packet.kind === 'adult_account'
          ? `Imagem privada antes da remoção: ${marker}`
          : 'Imagem infantil retida para o corte revisado.',
      backup = {
        id: randomUUID(),
        planId: plan.id,
        conversationId: packet.candidate.id,
        subjectId: packet.candidate.subjectId,
        classificationId: packet.classification.id,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: packet.candidate.sourceHash,
        expectedFreezeVersion: 1,
        retentionDays: 1,
        reason,
      },
      command = { ...backup, id: randomUUID(), backupId: backup.id }
    // Import's strict command has no retentionDays.
    const { retentionDays: _retentionDays, ...importCommand } = command
    await backupRepo.create(inspection(packet.candidate.subjectId), backup)
    await importRepo.import(inspection(packet.candidate.subjectId), importCommand)
    imported.push({ ...packet, backup, importCommand })
  }
  const activate = {
    id: randomUUID(),
    action: 'activate' as const,
    expectedVersion: 1,
    plans: [{ planId: plan.id, expectedPlanHash: plan.sourceHash }],
    reason: 'Ativação real do histórico misto revisado da fixture.',
  }
  await new DrizzleConversationSourceActivationRepository(db, clock).activate(proof(), activate)
  const adult = imported.find((item) => item.candidate.id === adultId),
    child = imported.find((item) => item.kind === 'learner_profile')
  if (!adult || !child) throw new Error('Duas raízes qualificadas esperadas')
  return {
    accountId,
    creator,
    authorizer,
    actor,
    proof,
    inspection,
    markAccountRemoved: () => {
      record.account = null
    },
    marker,
    adultId,
    otherAdultThread,
    childId,
    plan,
    adult,
    child,
    backupRepo,
    importRepo,
    classificationRepo,
    activate,
  }
}
