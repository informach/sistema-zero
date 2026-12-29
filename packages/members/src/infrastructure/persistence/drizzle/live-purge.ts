import { asc, eq, inArray, or, type SQL } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import type { Database } from './db'
import { queueLiveHomeCopyRetirements } from './live-home-copy-retirement.repository'
import {
  liveAccessGrants,
  liveAudit,
  liveCohorts,
  liveEnrollments,
  liveLearningAttempts,
  liveLearningProgress,
  liveMediaConnections,
  liveOccurrences,
  livePresence,
  liveReplayPositions,
  liveWorkspaceRevisions,
  liveWorkspaces,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Called inside the account-erasure transaction, after its account lock. */
export async function purgeLiveAccount(tx: Transaction, accountId: string, userIds: string[]) {
  await purgeLive(tx, accountId, userIds)
}

/**
 * Exclusão definitiva do perfil da criança (06/12/2026): o mesmo apagamento, só do perfil. Sem a
 * conta, para não levar os irmãos que o responsável mantém. Chamado sob as travas do perfil.
 */
export async function purgeLiveLearner(tx: Transaction, profileId: string) {
  return purgeLive(tx, null, [profileId])
}

async function purgeLive(
  tx: Transaction,
  accountId: string | null,
  userIds: string[],
): Promise<Record<string, number>> {
  // `accountId: null` = só os perfis; nada do que é da conta inteira.
  const ofAccount = (column: PgColumn, people: SQL) =>
    accountId === null ? people : (or(eq(column, accountId), people) as SQL)
  const enrollments = await tx
    .select()
    .from(liveEnrollments)
    .where(ofAccount(liveEnrollments.accountId, inArray(liveEnrollments.learnerId, userIds)))
  const ids = [
    ...new Set([
      ...userIds,
      ...enrollments.flatMap((row) => (row.learnerId ? [row.learnerId] : [])),
    ]),
  ]
  const counts: Record<string, number> = {}
  const cohortIds = [...new Set(enrollments.map((row) => row.cohortId))].sort()
  // Serialize against room changes; never restore a child from an older JSON snapshot.
  if (cohortIds.length)
    await tx
      .select({ id: liveCohorts.id })
      .from(liveCohorts)
      .where(inArray(liveCohorts.id, cohortIds))
      .orderBy(asc(liveCohorts.id))
      .for('update')
  if (cohortIds.length) {
    const occurrences = await tx
      .select()
      .from(liveOccurrences)
      .where(inArray(liveOccurrences.cohortId, cohortIds))
    for (const row of occurrences) {
      const document = row.document
      const before = document.participants.length + document.messages.length
      document.participants = document.participants.filter(
        (participant) => !ids.includes(participant.learnerId),
      )
      document.messages = document.messages.filter(
        (message) => !(message.authorId && ids.includes(message.authorId)),
      )
      counts.live_occurrence_entries =
        (counts.live_occurrence_entries ?? 0) +
        before -
        document.participants.length -
        document.messages.length
      if (document.guidance?.learnerId && ids.includes(document.guidance.learnerId))
        document.guidance = null
      document.version++
      await tx.update(liveOccurrences).set({ document }).where(eq(liveOccurrences.id, row.id))
    }
  }
  const workspaces = await tx
    .select({ id: liveWorkspaces.id })
    .from(liveWorkspaces)
    .where(ofAccount(liveWorkspaces.accountId, inArray(liveWorkspaces.learnerId, ids)))
    .for('update')
  if (workspaces.length) {
    const workspaceIds = workspaces.map((row) => row.id)
    counts.live_workspace_revisions = (
      await tx
        .delete(liveWorkspaceRevisions)
        .where(inArray(liveWorkspaceRevisions.workspaceId, workspaceIds))
        .returning({ id: liveWorkspaceRevisions.workspaceId })
    ).length
    counts.live_workspaces = (
      await tx
        .delete(liveWorkspaces)
        .where(inArray(liveWorkspaces.id, workspaceIds))
        .returning({ id: liveWorkspaces.id })
    ).length
  }
  // The independent media supervisor retains its own short lease for physical cleanup.
  counts.live_learning_progress = (
    await tx
      .delete(liveLearningProgress)
      .where(
        ofAccount(liveLearningProgress.accountId, inArray(liveLearningProgress.learnerId, ids)),
      )
      .returning({ id: liveLearningProgress.learnerId })
  ).length
  counts.live_learning_attempts = (
    await tx
      .delete(liveLearningAttempts)
      .where(
        ofAccount(liveLearningAttempts.accountId, inArray(liveLearningAttempts.learnerId, ids)),
      )
      .returning({ id: liveLearningAttempts.learnerId })
  ).length
  counts.live_media_connections = (
    await tx
      .delete(liveMediaConnections)
      .where(inArray(liveMediaConnections.actorId, ids))
      .returning({ id: liveMediaConnections.actorId })
  ).length
  counts.live_presence = (
    await tx
      .delete(livePresence)
      .where(ofAccount(livePresence.accountId, inArray(livePresence.actorId, ids)))
      .returning({ id: livePresence.actorId })
  ).length
  counts.live_replay_positions = (
    await tx
      .delete(liveReplayPositions)
      .where(ofAccount(liveReplayPositions.accountId, inArray(liveReplayPositions.learnerId, ids)))
      .returning({ id: liveReplayPositions.learnerId })
  ).length
  counts.live_audit = (
    await tx
      .delete(liveAudit)
      .where(inArray(liveAudit.actorId, ids))
      .returning({ id: liveAudit.actorId })
  ).length
  if (enrollments.length) {
    const enrollmentIds = enrollments.map((row) => row.id)
    // Item 10: as cópias do projeto de casa das vagas apagadas vão para a fila de retirada.
    counts.live_home_copies_queued = await queueLiveHomeCopyRetirements(
      tx,
      enrollments.filter((row) => row.document.homeCopies?.length).map((row) => row.id),
      'erased',
      new Date(),
    )
    counts.live_audit += (
      await tx
        .delete(liveAudit)
        .where(inArray(liveAudit.targetId, enrollmentIds))
        .returning({ id: liveAudit.actorId })
    ).length
    counts.live_access_grants = (
      await tx
        .delete(liveAccessGrants)
        .where(inArray(liveAccessGrants.enrollmentId, enrollmentIds))
        .returning({ id: liveAccessGrants.enrollmentId })
    ).length
    counts.live_enrollments = (
      await tx
        .delete(liveEnrollments)
        .where(inArray(liveEnrollments.id, enrollmentIds))
        .returning({ id: liveEnrollments.id })
    ).length
  }
  return counts
}
