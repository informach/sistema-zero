import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  hasSectionProgression,
  type LessonLearningReport,
  PintaLessonDeliverySchema,
  pintaLessonDeliveryForOwner,
  publicInteractiveBlock,
} from '@sistemazero/core/learning'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import {
  type StaffConversationTarget,
  StaffConversationTargetSchema,
} from '../../../domain/conversations/learning-conversation'
import { captureStaffConversationWindow } from '../../../domain/conversations/staff-conversation-authorization'
import type { LessonWithContent } from '../../../domain/course/course'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../../domain/course/lesson-block'
import { calculateSectionProgress } from '../../../domain/learning/section-progress-calculation'
import type { LearningSectionFacts } from '../../../domain/ports/learning-section-facts-reader.port'
import type { StaffLearnerLessonProgressReader } from '../../../domain/ports/staff-learner-lesson-progress-reader.port'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { readLearningAttempts } from './learning-activity-store'
import { findOwnedLearningConversation } from './learning-conversation.repository'
import { readLearningEvidence, readLearningEvidenceItem } from './learning-evidence-store'
import { readQualifiedLearningSectionFacts } from './learning-section-facts.reader'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { withStaffConversationContext } from './staff-conversation-context'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Cabeçalho, sujeito e fatos da aula pertencem ao mesmo snapshot privado qualificado. */
export class DrizzleStaffLearnerLessonProgressReader implements StaffLearnerLessonProgressReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private async qualified<T>(
    authority: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    conversationInput: string,
    work: (
      tx: Transaction,
      identity: LearningStorageIdentity,
      lesson: LessonWithContent,
      facts: LearningSectionFacts,
      at: Date,
      validUntil: string,
    ) => Promise<T>,
  ) {
    const conversationId = IdentityUuidSchema.parse(conversationInput),
      target = StaffConversationTargetSchema.parse(targetInput),
      window = captureStaffConversationWindow(authority, 'read', this.clock)
    const result = await withStaffConversationContext(
      this.db,
      window.authorization,
      target,
      'read',
      this.clock,
      false,
      async (tx, identity) => {
        const row = await findOwnedLearningConversation(tx, identity, target.scope, conversationId)
        if (!row.lessonId || !row.courseId || row.contextType === 'general')
          throw new ContentNotFoundError('Esta conversa não contém uma aula para revisão.')
        const lesson = await new DrizzleCourseRepository(tx).findLessonWithContent(row.lessonId)
        if (!lesson || lesson.courseId !== row.courseId)
          throw new ContentNotFoundError('A aula desta conversa não está disponível.')
        const facts = await readQualifiedLearningSectionFacts(tx, identity, lesson, {
          historicalReport: true,
        })
        return work(
          tx,
          identity,
          lesson,
          facts,
          new Date(window.assertCurrent()),
          new Date(window.deadline).toISOString(),
        )
      },
    )
    window.assertCurrent()
    return result
  }

  read(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ) {
    return this.qualified(
      authority,
      target,
      conversationId,
      async (_tx, _identity, lesson, facts) => ({ lessonId: lesson.id, progress: facts.learning }),
    )
  }

  report(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    beforeInput?: string,
  ): Promise<LessonLearningReport> {
    const before = beforeInput === undefined ? undefined : IdentityUuidSchema.parse(beforeInput)
    return this.qualified(
      authority,
      target,
      conversationId,
      async (tx, identity, lesson, facts, at) => {
        const owner = learningSubjectCoordinates(identity),
          [attempts, evidenceRows] = await Promise.all([
            readLearningAttempts(tx, owner, lesson.id),
            readLearningEvidence(tx, owner, lesson.id, before),
          ]),
          evidence = evidenceRows.slice(0, 100),
          sectionProgress =
            !hasComingSoonBlock(lesson.blocks) && hasSectionProgression(facts.structure.sections)
              ? calculateSectionProgress({ ...facts, lesson, now: at }).view
              : undefined
        return {
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          userId: owner.userId,
          sectionId: facts.structure.sections.some(
            (section) => section.id === facts.learning.sectionId,
          )
            ? facts.learning.sectionId
            : null,
          blocks: facts.learning.blocks.filter((progress) =>
            lesson.blocks.some(
              (block) =>
                block.id === progress.blockId && block.contentRevision === progress.revision,
            ),
          ),
          attempts,
          sectionProgress,
          milestones: [...facts.records],
          evidence,
          evidenceNextCursor: evidenceRows.length > 100 ? (evidence.at(-1)?.id ?? null) : null,
          sections: facts.structure.sections,
          activities: lesson.blocks.flatMap((block) =>
            block.content.kind === 'interactive' && block.contentRevision
              ? [
                  {
                    id: block.id,
                    revision: block.contentRevision,
                    content: publicInteractiveBlock(block.content),
                  },
                ]
              : [],
          ),
        }
      },
    )
  }

  evidence(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    evidenceInput: string,
  ) {
    const evidenceId = IdentityUuidSchema.parse(evidenceInput)
    return this.qualified(authority, target, conversationId, async (tx, identity, lesson) => {
      const item = await readLearningEvidenceItem(
        tx,
        learningSubjectCoordinates(identity),
        lesson.id,
        evidenceId,
      )
      if (!item) throw new ContentNotFoundError('Evidência não encontrada.')
      return item
    })
  }

  pintaEvidence(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    evidenceInput: string,
  ) {
    const evidenceId = IdentityUuidSchema.parse(evidenceInput)
    return this.qualified(
      authority,
      target,
      conversationId,
      async (tx, identity, lesson, _facts, at, validUntil) => {
        const owner = learningSubjectCoordinates(identity),
          item = await readLearningEvidenceItem(tx, owner, lesson.id, evidenceId),
          payload = item?.payload,
          parsed = PintaLessonDeliverySchema.safeParse(
            payload && typeof payload === 'object' && 'project' in payload ? payload.project : null,
          )
        if (
          !item ||
          !parsed.success ||
          (item.blockId !== null && item.blockId !== parsed.data.source.itemId)
        )
          throw new ContentNotFoundError('Desenho da evidência não encontrado.')
        const qualifiedOwner = { userId: owner.userId, blockId: parsed.data.source.itemId },
          snapshot = pintaLessonDeliveryForOwner(parsed.data, qualifiedOwner)
        if (!snapshot) throw new ContentNotFoundError('Desenho da evidência não encontrado.')
        return { owner: qualifiedOwner, snapshot, checkedAt: at.toISOString(), validUntil }
      },
    )
  }
}
