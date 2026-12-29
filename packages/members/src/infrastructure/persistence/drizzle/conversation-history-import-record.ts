import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityRecordsSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, inArray } from 'drizzle-orm'
import {
  ConversationHistoryImportConflictError,
  type ConversationHistoryImportReceipt,
  type ImportConversationHistory,
  ImportConversationHistorySchema,
} from '../../../domain/conversations/conversation-history-import'
import { canonicalJson, stableJson } from '../../../domain/shared/stable-json'
import { verifiedConversationRedaction } from './conversation-adult-erasure-record'
import { readConversationHistoryBackup } from './conversation-history-backup-record'
import {
  conversationHistoryClassificationView,
  selectConversationHistoryIdentity,
} from './conversation-history-classification.repository'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import {
  conversationHistoryClassifications as decisions,
  conversationHistoryImports as imports,
} from './schema'

export function conversationImportCommandHash(actor: string, command: ImportConversationHistory) {
  return sha256Hex(canonicalJson({ purpose: 'import_conversation_history_v1', actor, command }))
}
export type ConversationImportResult = Omit<typeof imports.$inferSelect, 'resultHash'>
/** Versioned immutable effect projection, not a signature against an operator who can rewrite the database. */
export function conversationImportResultHash(row: ConversationImportResult) {
  return sha256Hex(
    canonicalJson({
      purpose: 'import_conversation_history_result_v1',
      id: row.id,
      sourceVersion: row.sourceVersion,
      targetVersion: row.targetVersion,
      planId: row.planId,
      conversationId: row.conversationId,
      sourceUserId: row.sourceUserId,
      subjectKind: row.subjectKind,
      creatorAccountSnapshotId: row.creatorAccountSnapshotId,
      audience: row.audience,
      scopeKey: row.scopeKey,
      classificationPlanId: row.classificationPlanId,
      classificationId: row.classificationId,
      backupId: row.backupId,
      freezeVersion: row.freezeVersion,
      sourceHash: row.sourceHash,
      targetHash: row.targetHash,
      requestHash: row.requestHash,
      identityHash: row.identityHash,
      identityRecords: HistoryIdentityRecordsSchema.parse(row.identityRecords),
      command: ImportConversationHistorySchema.parse(row.command),
      messageCount: row.messageCount,
      staffReadCount: row.staffReadCount,
      actorId: row.actorId,
      actorSessionSnapshotId: row.actorSessionSnapshotId,
      actorVersion: row.actorVersion,
      actorRole: row.actorRole,
      authorityCheckedAt: row.authorityCheckedAt.toISOString(),
      authorityValidUntil: row.authorityValidUntil.toISOString(),
      importedAt: row.importedAt.toISOString(),
    }),
  )
}
/** Historical receipt validation only. Current destination/facts may change; never restores imported data. */
export async function readConversationHistoryImport(
  tx: ConversationHistoryTransaction,
  id: string,
  clock: () => Date,
  access: 'locked' | 'snapshot' = 'locked',
) {
  const [row] = await tx.select().from(imports).where(eq(imports.id, id))
  if (!row) return null
  return validateImport(tx, row, clock, access)
}

// Os recibos são imutáveis. A verificação continua sendo a mesma do ACK, inclusive
// a retenção sob trava e a conferência de uma eventual captura de origem diferente.
export async function readPlanImports(
  tx: ConversationHistoryTransaction,
  plan: Awaited<ReturnType<typeof readConversationHistoryPlan>>,
  clock: () => Date,
  access: 'locked' | 'snapshot',
) {
  const rows = await tx
    .select()
    .from(imports)
    .where(
      inArray(
        imports.conversationId,
        plan.candidates.map((c) => c.id),
      ),
    )
  const byConversation = new Map(rows.map((row) => [row.conversationId, row]))
  return async (conversationId: string) => {
    const row = byConversation.get(conversationId)
    return row ? validateImport(tx, row, clock, access, plan) : null
  }
}
async function validateImport(
  tx: ConversationHistoryTransaction,
  row: typeof imports.$inferSelect,
  clock: () => Date,
  access: 'locked' | 'snapshot',
  currentPlan?: Awaited<ReturnType<typeof readConversationHistoryPlan>>,
) {
  const redaction = await verifiedConversationRedaction(tx, 'import', row.id)
  if (
    redaction &&
    (redaction.root.kind !== 'imported' ||
      redaction.root.legacy?.importId !== row.id ||
      redaction.root.legacy.importResultHash !== row.resultHash ||
      redaction.root.legacy.redactedImportRecordHash !== redaction.proof.redactedRecordHash ||
      redaction.root.targetAccountId !== row.sourceUserId ||
      row.subjectKind !== 'adult_account' ||
      row.creatorAccountSnapshotId !== row.sourceUserId)
  )
    throw new ConversationHistoryImportConflictError()
  const command = ImportConversationHistorySchema.parse(row.command),
    records = HistoryIdentityRecordsSchema.parse(row.identityRecords),
    record = records[0]
  if (
    row.sourceVersion !== 'teacher-conversations-v1' ||
    row.targetVersion !== 'learning-conversations-v1' ||
    command.id !== row.id ||
    command.planId !== row.planId ||
    command.conversationId !== row.conversationId ||
    command.subjectId !== row.sourceUserId ||
    command.classificationId !== row.classificationId ||
    command.backupId !== row.backupId ||
    command.expectedFreezeVersion !== row.freezeVersion ||
    command.expectedSourceHash !== row.sourceHash ||
    (row.requestHash !== conversationImportCommandHash(row.actorId, command) && !redaction) ||
    (row.resultHash !== conversationImportResultHash(row) && !redaction) ||
    records.length !== 1 ||
    !record ||
    record.id !== row.sourceUserId ||
    sha256Hex(canonicalHistoryIdentityRecords(records)) !== row.identityHash
  )
    throw new ConversationHistoryImportConflictError()
  const identity = selectConversationHistoryIdentity(row.subjectKind, record).identity,
    creator =
      identity.kind === 'learner_profile' ? identity.creatorAccountSnapshotId : identity.accountId,
    plan =
      currentPlan?.id === row.planId
        ? currentPlan
        : await readConversationHistoryPlan(tx, row.planId),
    candidate = plan.candidates.find((entry) => entry.id === row.conversationId),
    [reviewed] = await tx.select().from(decisions).where(eq(decisions.id, row.classificationId)),
    view = reviewed ? conversationHistoryClassificationView(reviewed) : null,
    backup = await readConversationHistoryBackup(tx, row.backupId, clock, access)
  if (
    creator !== row.creatorAccountSnapshotId ||
    row.scopeKey !== 'profile' ||
    !candidate ||
    plan.sourceHash !== command.expectedPlanHash ||
    candidate.sourceHash !== row.sourceHash ||
    candidate.subjectId !== row.sourceUserId ||
    candidate.audience !== row.audience ||
    candidate.messageCount !== row.messageCount ||
    candidate.staffReadCount !== row.staffReadCount ||
    !reviewed ||
    reviewed.planId !== row.classificationPlanId ||
    reviewed.conversationId !== row.conversationId ||
    reviewed.sourceUserId !== row.sourceUserId ||
    reviewed.sourceHash !== row.sourceHash ||
    view?.decision.state !== 'classified' ||
    stableJson(view.decision.identity) !== stableJson(identity) ||
    !backup ||
    backup.conversationId !== row.conversationId ||
    backup.sourceUserId !== row.sourceUserId ||
    backup.sourceHash !== row.sourceHash ||
    backup.freezeVersion !== row.freezeVersion ||
    backup.messageCount !== row.messageCount ||
    backup.staffReadCount !== row.staffReadCount
  )
    throw new ConversationHistoryImportConflictError()
  return { row, command, identity, erased: !!redaction }
}
export function conversationHistoryImportReceipt(
  qualified: NonNullable<Awaited<ReturnType<typeof readConversationHistoryImport>>>,
  state: 'recorded' | 'replayed',
): ConversationHistoryImportReceipt {
  const { row, identity } = qualified
  return {
    id: row.id,
    planId: row.planId,
    conversationId: row.conversationId,
    identity,
    audience: row.audience,
    scopeKey: 'profile',
    sourceHash: row.sourceHash,
    targetHash: row.targetHash,
    resultHash: row.resultHash,
    messageCount: row.messageCount,
    staffReadCount: row.staffReadCount,
    importedAt: row.importedAt.toISOString(),
    state,
  }
}
