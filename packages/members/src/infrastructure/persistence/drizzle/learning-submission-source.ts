import { creationStorageKey, isContentFingerprint } from '@sistemazero/core/creations'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { schoolLessonGalleryWorks } from '@sistemazero/core/institutions'
import {
  type GallerySubmission,
  isGallerySubmission,
  isPintaLessonDelivery,
} from '@sistemazero/core/learning'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq, inArray } from 'drizzle-orm'
import { pintaLessonSourceKey } from '../../../domain/creations/pinta-lesson-seal'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { isSchoolLearningStorageContext } from '../../../domain/learning/school-learning-storage-context'
import { isSchoolOriginLearningStorageContext } from '../../../domain/learning/school-origin-learning-storage-context'
import type { LearningSubmissionDeliveryCommand } from '../../../domain/ports/learning-submission-delivery-repository.port'
import { subjectCreationReadSelection } from './creation-source-gate'
import { readCreationRecord } from './creations.repository'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { readCommittedPintaItem } from './pinta-causal-store'
import { creations, learningCreations, lessonBlocks } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * D3 (Sistema Zero Escola): a entrega da galeria da aula de quem entrega pela escola (o crachá, ou
 * em casa o perfil que veio da escola). Cada item é um editor DESTA aula da ferramenta da galeria
 * (a régua do core, `schoolLessonGalleryWorks`), e a fonte é o objeto canônico confirmado do bloco
 * em `learning_creations`, na revisão escolhida, do próprio perfil (a conta de origem dele), vivo,
 * com o endereço derivado e a mesma impressão que a entrega grava em cada item (a que o BFF conferiu
 * nos bytes da cópia; revisão do D3). Nada da ferramenta livre nem da V1.
 */
async function assertLessonGallerySource(
  tx: Transaction,
  owner: { userId: string; accountId: string | null },
  lessonId: string,
  project: GallerySubmission,
) {
  const ids = project.items.map((item) => item.itemId).sort(),
    lessonTool = project.tool === 'studio' ? 'lesson-studio' : 'lesson-pinta'
  if (!ids.length || new Set(ids).size !== ids.length) throw new LearningConflictError()
  const blocks = await tx
    .select({
      id: lessonBlocks.id,
      lessonId: lessonBlocks.lessonId,
      kind: lessonBlocks.kind,
      content: lessonBlocks.content,
      archivedAt: lessonBlocks.archivedAt,
    })
    .from(lessonBlocks)
    .where(inArray(lessonBlocks.id, ids))
    // A mesma trava do bloco da entrega: a aula de cada trabalho não muda até gravar.
    .for('share')
  if (
    blocks.length !== ids.length ||
    blocks.some(
      (block) =>
        block.lessonId !== lessonId ||
        block.archivedAt ||
        block.kind !== project.tool ||
        schoolLessonGalleryWorks([block], project.tool).length !== 1,
    )
  )
    throw new LearningConflictError()
  const rows = await tx
    .select({
      itemId: learningCreations.itemId,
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
        eq(learningCreations.tool, lessonTool),
        inArray(learningCreations.itemId, ids),
      ),
    )
    .for('share')
  for (const item of project.items) {
    const row = rows.find((candidate) => candidate.itemId === item.itemId),
      physical = creationStorageKey(owner.userId, lessonTool, item.itemId, item.revision, 'kids')
    if (
      !row ||
      row.accountId !== owner.accountId ||
      row.deletedAt ||
      row.revision !== item.revision ||
      (lessonTool === 'lesson-pinta' && row.formatVersion !== 8) ||
      !isContentFingerprint(row.contentFingerprint) ||
      // Revisão do D3: a impressão que o BFF conferiu nos bytes da cópia (gravada na entrega) é a
      // da linha canônica do trabalho, sob a trava.
      row.contentFingerprint !== item.contentFingerprint ||
      !row.storageRef?.startsWith('subject-lesson-creations/v1/learner_profile/') ||
      !row.storageRef.endsWith(`/${physical}`)
    )
      throw new LearningConflictError()
  }
}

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
  // Virada, lote V8: em casa, com a fonte em `canonical`, o perfil de origem da escola também
  // entrega pela galeria de sempre (as criações livres dele, que agora moram no canônico). A galeria
  // da aula do D3 leva a impressão de cada trabalho; a de sempre, nenhuma: essa vai à conferência de
  // todo perfil (abaixo), que lê o canônico em `canonical` e recusa em `legacy` e `frozen`.
  const schoolOriginHomeGallery =
    isSchoolOriginLearningStorageContext(context) &&
    isGallerySubmission(project) &&
    project.items.every((item) => item.contentFingerprint === undefined)
  // C2b (revisão): quem entrega escolhe a fonte, nunca a origem do perfil. A sessão do crachá
  // entrega só o objeto canônico confirmado no C1, tanto do perfil de origem institucional quanto
  // do perfil criado pela família e ligado à escola (`link_existing`); a conta e a família seguem
  // na fonte antiga (V1) de sempre. A galeria segue fechada ao crachá.
  // Revisão do C3b: a sessão do próprio perfil em casa, quando o perfil veio da escola, entrega do
  // mesmo objeto canônico (o rascunho da aula do C3b): o V1 nunca guarda esse perfil. O perfil
  // criado pela família segue na V1, com a galeria de sempre.
  if (
    !schoolOriginHomeGallery &&
    (isSchoolLearningStorageContext(context) || isSchoolOriginLearningStorageContext(context))
  ) {
    // D3: a galeria da aula, no tablet e em casa desse perfil, entrega só os objetos canônicos
    // confirmados dos editores DESTA aula (nunca a ferramenta livre nem a V1).
    if (isGallerySubmission(project)) {
      await assertLessonGallerySource(tx, owner, command.lessonId, project)
      return
    }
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
  // Virada, lote V6: o gêmeo canônico. Com a fonte em `canonical`, a família e o adulto entregam do
  // armazenamento canônico (as mesmas conferências, as linhas e as travas de lá); em `legacy` e
  // `frozen`, o V1 como sempre. A seleção lê a linha de controle na mesma fotografia.
  const selection = await subjectCreationReadSelection(tx, identity)
  // Lote V8: a galeria de sempre do perfil de origem da escola só com a fonte em `canonical`.
  if (schoolOriginHomeGallery && selection.kind !== 'canonical') throw new LearningConflictError()
  const locked =
    selection.kind === 'canonical'
      ? await tx
          .select({ id: learningCreations.id })
          .from(learningCreations)
          .where(
            and(
              eq(learningCreations.subjectKind, identity.kind),
              eq(learningCreations.userId, owner.userId),
              eq(learningCreations.tool, tool),
              inArray(learningCreations.itemId, ids),
            ),
          )
          .for('share')
      : await tx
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
        const head = await readCommittedPintaItem(
          tx,
          { ...owner, audience },
          item,
          'archive',
          selection,
        )
        if (head.entry.coverage !== 'certified' || head.entry.sha256 !== item.causalSha256)
          throw new LearningConflictError()
      } else {
        const row = await readCreationRecord(
          tx,
          owner.userId,
          project.tool,
          item.itemId,
          audience,
          selection,
        )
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
      selection,
    )
    if (
      !row ||
      row.accountId !== owner.accountId ||
      row.deletedAt ||
      row.formatVersion !== 8 ||
      row.revision !== project.source.revision ||
      !row.storageRef ||
      (selection.kind === 'canonical'
        ? !pintaLessonSourceKey(
            row.storageRef,
            owner.userId,
            command.blockId,
            row.revision,
            audience,
          ) ||
          row.storageRef ===
            pintaLessonDraftSealedKey(owner.userId, command.blockId, row.revision, audience)
        : row.storageRef !==
          pintaLessonDraftSealedKey(owner.userId, command.blockId, row.revision, audience)) ||
      row.contentFingerprint !== command.contentFingerprint
    )
      throw new LearningConflictError()
  }
}
