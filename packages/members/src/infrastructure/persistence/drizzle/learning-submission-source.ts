import { creationStorageKey } from '@sistemazero/core/creations'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { isGallerySubmission, isPintaLessonDelivery } from '@sistemazero/core/learning'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq, inArray } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { isSchoolLearningStorageContext } from '../../../domain/learning/school-learning-storage-context'
import { isSchoolOriginLearningStorageContext } from '../../../domain/learning/school-origin-learning-storage-context'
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
  context: LearningStorageContext,
  command: LearningSubmissionDeliveryCommand,
) {
  const identity: LearningStorageIdentity =
      context.kind === 'adult_account'
        ? { kind: 'adult_account', accountId: context.accountId }
        : context.scope.identity,
    project = command.project,
    owner = learningSubjectCoordinates(identity),
    audience = learningAudience(identity.kind)
  if (!isGallerySubmission(project) && !isPintaLessonDelivery(project)) return
  // C2b (revisão): quem entrega escolhe a fonte, nunca a origem do perfil. A sessão do crachá
  // entrega só o objeto canônico confirmado no C1, tanto do perfil de origem institucional quanto
  // do perfil criado pela família e ligado à escola (`link_existing`); a conta e a família seguem
  // na fonte antiga (V1) de sempre. A galeria segue fechada ao crachá.
  // Revisão do C3b: a sessão do próprio perfil em casa, quando o perfil veio da escola, entrega do
  // mesmo objeto canônico (o rascunho da aula do C3b): o V1 nunca guarda esse perfil. O perfil
  // criado pela família segue na V1, e a galeria segue fechada também em casa.
  if (isSchoolLearningStorageContext(context) || isSchoolOriginLearningStorageContext(context)) {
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
      row.accountId !== owner.accountId ||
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
