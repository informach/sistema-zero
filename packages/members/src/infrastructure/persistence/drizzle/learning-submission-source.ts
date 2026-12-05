import { creationStorageKey } from '@sistemazero/core/creations'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { isGallerySubmission, isPintaLessonDelivery } from '@sistemazero/core/learning'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, inArray } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LearningSubmissionDeliveryCommand } from '../../../domain/ports/learning-submission-delivery-repository.port'
import { readCreationRecord } from './creations.repository'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { readCommittedPintaItem } from './pinta-causal-store'
import { creations, learningCreations } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** A fonte atual é conferida sob as mesmas travas da entrega; o arquivo copiado não é uma autorização. */
export async function assertLearningSubmissionSource(
  tx: Transaction,
  identity: LearningStorageIdentity,
  command: LearningSubmissionDeliveryCommand,
) {
  const project = command.project,
    owner = learningSubjectCoordinates(identity),
    audience = learningAudience(identity.kind)
  if (!isGallerySubmission(project) && !isPintaLessonDelivery(project)) return
  // C2b: o perfil de origem institucional (o crachá da escola) não tem a fonte antiga (V1): o
  // desenho da aula é o objeto canônico confirmado no C1. A galeria segue fechada para ele.
  if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null) {
    if (!isPintaLessonDelivery(project)) throw new LearningConflictError()
    const physical = creationStorageKey(
      owner.userId,
      'lesson-pinta',
      command.blockId,
      project.source.revision,
      'kids',
    )
    const [row] = await tx
      .select({
        revision: learningCreations.revision,
        formatVersion: learningCreations.formatVersion,
        storageRef: learningCreations.storageRef,
        contentFingerprint: learningCreations.contentFingerprint,
        deletedAt: learningCreations.deletedAt,
        accountId: learningCreations.accountId,
      })
      .from(learningCreations)
      .where(
        and(
          eq(learningCreations.subjectKind, 'learner_profile'),
          eq(learningCreations.userId, owner.userId),
          eq(learningCreations.tool, 'lesson-pinta'),
          eq(learningCreations.itemId, command.blockId),
        ),
      )
      .for('share')
    if (
      !row ||
      row.accountId !== null ||
      row.deletedAt ||
      row.formatVersion !== 8 ||
      row.revision !== project.source.revision ||
      !row.storageRef?.startsWith('subject-lesson-creations/v1/learner_profile/') ||
      !row.storageRef.endsWith(`/${physical}`) ||
      row.contentFingerprint !== command.contentFingerprint
    )
      throw new LearningConflictError()
    return
  }
  const ids = isGallerySubmission(project)
      ? project.items.map((item) => item.itemId).sort()
      : [command.blockId],
    tool = isGallerySubmission(project) ? project.tool : 'lesson-pinta'
  const locked = await tx
    .select({ id: creations.id })
    .from(creations)
    .where(
      and(
        eq(creations.userId, owner.userId),
        eq(creations.audience, audience),
        eq(creations.tool, tool),
        inArray(creations.itemId, ids),
      ),
    )
    .for('share')
  if (locked.length !== ids.length) throw new LearningConflictError()
  if (isGallerySubmission(project)) {
    for (const item of project.items) {
      if (item.causalSha256) {
        if (project.tool !== 'pinta') throw new LearningConflictError()
        const head = await readCommittedPintaItem(tx, { ...owner, audience }, item, 'archive')
        if (head.entry.coverage !== 'certified' || head.entry.sha256 !== item.causalSha256)
          throw new LearningConflictError()
      } else {
        const row = await readCreationRecord(tx, owner.userId, project.tool, item.itemId, audience)
        if (
          !row ||
          row.accountId !== owner.accountId ||
          row.deletedAt ||
          !row.storageRef ||
          row.revision !== item.revision ||
          row.studioSealReceipt
        )
          throw new LearningConflictError()
      }
    }
  } else {
    const row = await readCreationRecord(
      tx,
      owner.userId,
      'lesson-pinta',
      command.blockId,
      audience,
    )
    if (
      !row ||
      row.accountId !== owner.accountId ||
      row.deletedAt ||
      row.formatVersion !== 8 ||
      row.revision !== project.source.revision ||
      row.storageRef !==
        pintaLessonDraftSealedKey(owner.userId, command.blockId, row.revision, audience) ||
      row.contentFingerprint !== command.contentFingerprint
    )
      throw new LearningConflictError()
  }
}
