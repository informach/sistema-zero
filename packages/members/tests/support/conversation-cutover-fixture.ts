import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type { ActivateConversationSource } from '../../src/domain/conversations/conversation-source-control'
import { DrizzleConversationHistoryBackupRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-backup.repository'
import { DrizzleConversationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-classification.repository'
import { DrizzleConversationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-import.repository'
import { DrizzleConversationHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-plan.repository'
import { DrizzleConversationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-activation.repository'
import { DrizzleConversationSourceControlRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-control.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleTeacherThreadRepository } from '../../src/infrastructure/persistence/drizzle/teacher-thread.repository'

/** Empty GUID fixtures only: production history must be reviewed/imported instead of guessed. */
export async function activateEmptyConversationSourceFixture(db: Database, clock: () => Date) {
  const checkedAt = clock().getTime()
  const proof: ResolvedStaffConversationAuthorization = {
    state: 'resolved',
    request: { actor: { userId: randomUUID(), sessionId: randomUUID() }, action: 'manage' },
    role: 'admin',
    userVersion: 1,
    checkedAt: new Date(checkedAt).toISOString(),
    validUntil: new Date(checkedAt + 2000).toISOString(),
  }
  const { plan } = await new DrizzleConversationHistoryPlanRepository(db, clock).capture(proof, {
    id: randomUUID(),
    after: null,
    limit: 1,
    reason: 'Captura vazia do banco descartável antes do teste nativo.',
  })
  if (plan.candidates.length !== 0 || plan.upperBound !== null)
    throw new Error('A fixture vazia não pode classificar ou ignorar histórico existente.')
  await new DrizzleConversationSourceControlRepository(db, clock).freeze(proof, {
    id: randomUUID(),
    action: 'freeze',
    expectedVersion: 0,
    reason: 'Pausa da fonte vazia conferida no banco descartável.',
  })
  return new DrizzleConversationSourceActivationRepository(db, clock).activate(proof, {
    id: randomUUID(),
    action: 'activate',
    expectedVersion: 1,
    plans: [{ planId: plan.id, expectedPlanHash: plan.sourceHash }],
    reason: 'Ativação da fonte vazia conferida antes da execução nativa.',
  })
}

/** Synthetic Auth protocol facts; every capture/review/backup/import/freeze is a real SQL workflow. */
export async function importedConversationSourceFixture(
  db: Database,
  clock: () => Date,
  count = 1,
  pageSize = 1,
) {
  const checkedAt = clock().getTime()
  const proof: ResolvedStaffConversationAuthorization = {
    state: 'resolved',
    request: { actor: { userId: randomUUID(), sessionId: randomUUID() }, action: 'manage' },
    role: 'admin',
    userVersion: 1,
    checkedAt: new Date(checkedAt).toISOString(),
    validUntil: new Date(checkedAt + 2000).toISOString(),
  }
  const legacy = new DrizzleTeacherThreadRepository(db)
  const records: HistoryIdentityRecord[] = []
  for (let index = 0; index < count; index++) {
    const profileId = randomUUID(),
      creator = randomUUID()
    const threadId = await legacy.ensureThread({
      userId: profileId,
      accountId: creator,
      audience: 'kids',
      contextType: 'general',
      contextRef: null,
      now: clock(),
      title: 'Conversa revisada',
    })
    await legacy.appendMessage({
      threadId,
      authorRole: 'student',
      authorId: profileId,
      authorName: null,
      body: 'Mensagem preservada na cópia.',
      now: clock(),
    })
    records.push({
      id: profileId,
      account: {
        id: profileId,
        createdAt: '2026-11-29T00:00:00.000001Z',
        status: 'active',
        version: 0,
        removalMarked: false,
      },
      profile: {
        id: profileId,
        recordCreatorAccountId: creator,
        createdAt: '2026-11-29T00:00:00.000001Z',
        status: 'active',
        detailsVersion: 1,
      },
      creation: {
        profileId,
        creatorAccountId: creator,
        requestId: randomUUID(),
        createdAt: '2026-11-29T00:00:00.000001Z',
      },
    })
  }
  const plans = new DrizzleConversationHistoryPlanRepository(db, clock)
  const classifier = new DrizzleConversationHistoryClassificationRepository(db, clock)
  const captured = []
  let after: string | null = null
  for (let index = 0; index < count; index += pageSize) {
    const { plan } = await plans.capture(proof, {
      id: randomUUID(),
      after,
      limit: pageSize,
      reason: 'Coorte de ensaio da ativação canônica.',
    })
    if (!plan.candidates.length || !plan.upperBound)
      throw new Error('Captura da fixture incompleta.')
    for (const candidate of plan.candidates) {
      const record = records.find((item) => item.id === candidate.subjectId)
      if (!record) throw new Error('Fato Auth da fixture ausente.')
      const inspection: HistoryIdentityInspection = {
        request: { actor: proof.request.actor, ids: [record.id] },
        operator: proof,
        records: [record],
        snapshotHash: sha256Hex(canonicalHistoryIdentityRecords([record])),
      }
      const command = {
        id: randomUUID(),
        planId: plan.id,
        conversationId: candidate.id,
        subjectId: candidate.subjectId,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        expectedIdentityHash: inspection.snapshotHash,
        replaces: null,
        reason: 'Histórico pessoal conferido na fonte original desta fixture.',
        decision: {
          state: 'classified' as const,
          basis: 'reviewed_personal_history' as const,
          subjectKind: 'learner_profile' as const,
        },
      }
      await classifier.classify(inspection, command)
      captured.push({ plan, candidate, inspection, command })
    }
    after = plan.upperBound
  }
  await new DrizzleConversationSourceControlRepository(db, clock).freeze(proof, {
    id: randomUUID(),
    action: 'freeze',
    expectedVersion: 0,
    reason: 'Pausa da fonte antes da importação revisada desta fixture.',
  })
  for (const item of captured) {
    const backupCommand = {
      id: randomUUID(),
      planId: item.plan.id,
      conversationId: item.candidate.id,
      subjectId: item.candidate.subjectId,
      classificationId: item.command.id,
      expectedPlanHash: item.plan.sourceHash,
      expectedSourceHash: item.candidate.sourceHash,
      expectedFreezeVersion: 1,
      retentionDays: 1,
      reason: 'Backup privado antes do corte revisado desta fixture.',
    }
    await new DrizzleConversationHistoryBackupRepository(db, clock).create(
      item.inspection,
      backupCommand,
    )
    await new DrizzleConversationHistoryImportRepository(db, clock).import(item.inspection, {
      id: randomUUID(),
      planId: item.plan.id,
      conversationId: item.candidate.id,
      subjectId: item.candidate.subjectId,
      classificationId: item.command.id,
      backupId: backupCommand.id,
      expectedPlanHash: item.plan.sourceHash,
      expectedSourceHash: item.candidate.sourceHash,
      expectedFreezeVersion: 1,
      reason: 'Importação canônica revisada antes da ativação da fixture.',
    })
  }
  const activate: ActivateConversationSource = {
    id: randomUUID(),
    action: 'activate',
    expectedVersion: 1,
    plans: captured
      .filter((item, i, items) => i === 0 || items[i - 1]?.plan.id !== item.plan.id)
      .map((item) => ({
        planId: item.plan.id,
        expectedPlanHash: item.plan.sourceHash,
      })),
    reason: 'Ativação dos consumidores após conferência integral da fonte.',
  }
  return { proof, captured, classifier, activate }
}
