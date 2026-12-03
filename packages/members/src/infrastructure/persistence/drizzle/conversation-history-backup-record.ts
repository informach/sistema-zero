import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityRecordsSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import {
  type BackupConversationHistory,
  BackupConversationHistorySchema,
  ConversationHistoryBackupConflictError,
  type ConversationHistoryBackupReceipt,
  ConversationHistoryBackupUnavailableError,
} from '../../../domain/conversations/conversation-history-backup'
import { stableJson } from '../../../domain/shared/stable-json'
import { verifiedConversationRedaction } from './conversation-adult-erasure-record'
import { conversationHistoryClassificationView } from './conversation-history-classification.repository'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import {
  conversationHistoryBackups as backups,
  conversationHistoryClassifications as decisions,
} from './schema'

export const BACKUP_DAY_MS = 86_400_000
export function conversationBackupCommandHash(actor: string, command: BackupConversationHistory) {
  return sha256Hex(stableJson({ purpose: 'backup_conversation_history_v1', actor, command }))
}

/** Locks the retained image for importer/ACK; content is validated inside SQL, never returned. */
export async function readConversationHistoryBackup(
  tx: ConversationHistoryTransaction,
  id: string,
  clock: () => Date,
  access: 'locked' | 'snapshot' = 'locked',
) {
  const query = tx
    .select({
      id: backups.id,
      sourceVersion: backups.sourceVersion,
      planId: backups.planId,
      conversationId: backups.conversationId,
      sourceUserId: backups.sourceUserId,
      classificationPlanId: backups.classificationPlanId,
      classificationId: backups.classificationId,
      freezeVersion: backups.freezeVersion,
      sourceHash: backups.sourceHash,
      requestHash: backups.requestHash,
      command: backups.command,
      identityHash: backups.identityHash,
      identityRecords: backups.identityRecords,
      actorId: backups.actorId,
      messageCount: backups.messageCount,
      staffReadCount: backups.staffReadCount,
      createdAt: backups.createdAt,
      expiresAt: backups.expiresAt,
      purgedAt: backups.purgedAt,
      purgeReason: backups.purgeReason,
      purgeOperationId: backups.purgeOperationId,
      payloadPresent: sql<boolean>`${backups.payload} is not null`,
      payloadMatches: sql<boolean>`coalesce(
      encode(sha256(convert_to(${backups.payload}::text,'UTF8')),'hex')=${backups.sourceHash}
      and ${backups.payload}->'thread'->>'id'=${backups.conversationId}::text
      and ${backups.payload}->'thread'->>'user_id'=${backups.sourceUserId}::text
      and jsonb_array_length(${backups.payload}->'messages')=${backups.messageCount}
      and jsonb_array_length(${backups.payload}->'staffReads')=${backups.staffReadCount},false)`,
    })
    .from(backups)
    .where(eq(backups.id, id))
  const [row] = await (access === 'locked' ? query.for('update') : query)
  if (!row) return null
  const redaction = await verifiedConversationRedaction(tx, 'backup', id)
  const command = BackupConversationHistorySchema.parse(row.command),
    records = HistoryIdentityRecordsSchema.parse(row.identityRecords),
    record = records[0]
  if (
    row.sourceVersion !== 'teacher-conversations-v1' ||
    command.id !== row.id ||
    command.planId !== row.planId ||
    command.conversationId !== row.conversationId ||
    command.subjectId !== row.sourceUserId ||
    command.classificationId !== row.classificationId ||
    command.expectedSourceHash !== row.sourceHash ||
    command.expectedFreezeVersion !== row.freezeVersion ||
    (row.requestHash !== conversationBackupCommandHash(row.actorId, command) && !redaction) ||
    row.expiresAt.getTime() !== row.createdAt.getTime() + command.retentionDays * BACKUP_DAY_MS ||
    records.length !== 1 ||
    !record ||
    record.id !== row.sourceUserId ||
    sha256Hex(canonicalHistoryIdentityRecords(records)) !== row.identityHash ||
    (row.payloadPresent &&
      (!row.payloadMatches || row.purgedAt || row.purgeReason || row.purgeOperationId)) ||
    (!row.payloadPresent &&
      (!row.purgedAt ||
        !row.purgeReason ||
        (row.purgeReason === 'retention' &&
          (row.purgedAt < row.expiresAt || row.purgeOperationId !== null)) ||
        (row.purgeReason === 'erasure' && (!row.purgeOperationId || row.purgedAt < row.createdAt))))
  )
    throw new ConversationHistoryBackupConflictError()
  const [classification] = await tx
    .select()
    .from(decisions)
    .where(eq(decisions.id, row.classificationId))
  if (
    !classification ||
    classification.planId !== row.classificationPlanId ||
    classification.conversationId !== row.conversationId ||
    classification.sourceUserId !== row.sourceUserId ||
    classification.sourceHash !== row.sourceHash ||
    conversationHistoryClassificationView(classification).decision.state !== 'classified'
  )
    throw new ConversationHistoryBackupConflictError()
  const at = clock()
  if (!Number.isFinite(at.getTime())) throw new ConversationHistoryBackupUnavailableError()
  return {
    ...row,
    redacted: !!redaction,
    command,
    availability: !row.payloadPresent
      ? ('purged' as const)
      : row.expiresAt.getTime() <= at.getTime()
        ? ('expired' as const)
        : ('retained' as const),
  }
}
export type QualifiedConversationHistoryBackup = NonNullable<
  Awaited<ReturnType<typeof readConversationHistoryBackup>>
>
export function assertConversationHistoryBackupRetained(
  row: QualifiedConversationHistoryBackup | null,
  at: Date,
) {
  if (
    row?.availability !== 'retained' ||
    !Number.isFinite(at.getTime()) ||
    row.expiresAt.getTime() <= at.getTime()
  )
    throw new ConversationHistoryBackupUnavailableError()
}
export function conversationHistoryBackupReceipt(
  row: QualifiedConversationHistoryBackup,
  state: 'recorded' | 'replayed',
): ConversationHistoryBackupReceipt {
  return {
    id: row.id,
    planId: row.planId,
    conversationId: row.conversationId,
    sourceHash: row.sourceHash,
    messageCount: row.messageCount,
    staffReadCount: row.staffReadCount,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    purgedAt: row.purgedAt?.toISOString() ?? null,
    availability: row.availability,
    state,
  }
}
