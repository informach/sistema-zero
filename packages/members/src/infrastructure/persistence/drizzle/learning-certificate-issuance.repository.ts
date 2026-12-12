import { ValidationError } from '@sistemazero/core/errors'
import { hasSectionProgression } from '@sistemazero/core/learning'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { learningPresentationAudience } from '@sistemazero/core/learning-identity'
import { assertLessonUnlockedFromState } from '../../../application/lesson-locking/lesson-locking'
import {
  eligibleForCertificate,
  precedingPublishedLessonIds,
} from '../../../domain/certificate/certificate'
import {
  CertificateBlockNotFoundError,
  CertificateNotEligibleError,
  CertificateRevokedError,
  LessonLockedError,
  LessonNotFoundError,
} from '../../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../../domain/course/lesson-block'
import { lessonCompletionEvents } from '../../../domain/gamification/learning-awards'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import {
  accessibleSectionBlockIds,
  calculateSectionProgress,
} from '../../../domain/learning/section-progress-calculation'
import type {
  LearningCertificateIssuance,
  LearningCertificateTarget,
  QualifiedCertificateIssue,
} from '../../../domain/ports/learning-certificate-issuance.port'
import {
  insertCertificateFact,
  learningCertificateRecord,
  readCertificateFact,
} from './certificate-store'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { awardLearningEvents } from './learning-award'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'
import { withLearningLessonRead, withLearningLessonWrite } from './learning-lesson-context'
import { readQualifiedLearningSectionFacts } from './learning-section-facts.reader'
import { recordLessonCompletion } from './lesson-state-store'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Elegibilidade e registro são conferidos na mesma transação, sob as travas nativas da aula. */
export class DrizzleLearningCertificateIssuance implements LearningCertificateIssuance {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private async inspectAt(
    tx: Transaction,
    identity: LearningStorageIdentity,
    target: LearningCertificateTarget,
    at: Date,
    presentationAudience: 'kids' | 'adult',
  ) {
    const state = await readQualifiedLearningCourseProgress(
        tx,
        identity,
        target.courseId,
        undefined,
        presentationAudience,
      ),
      lesson = await new DrizzleCourseRepository(tx).findLessonWithContent(target.lessonId)
    if (state.course.version !== target.courseVersion) throw new LearningConflictError()
    if (!lesson?.isPublished || lesson.courseId !== target.courseId) throw new LessonNotFoundError()
    const block = lesson.blocks.find((item) => item.id === target.blockId)
    if (block?.content.kind !== 'certificate') throw new CertificateBlockNotFoundError()
    const facts = await readQualifiedLearningSectionFacts(tx, identity, lesson, {
        presentationAudience,
      }),
      ordered = state.modules.flatMap((module) => module.lessons.map((item) => item.id)),
      preceding = precedingPublishedLessonIds(ordered, lesson.id)
    let unlocked = true
    try {
      assertLessonUnlockedFromState(
        state.course,
        lesson.id,
        { completedLessonIds: state.completedLessonIds, orderedPublishedLessonIds: ordered },
        false,
      )
    } catch (error) {
      // Somente o bloqueio comercial de ordem vira inelegibilidade; outros erros permanecem visíveis.
      if (!(error instanceof LessonLockedError)) throw error
      unlocked = false
    }
    const section = facts.structure.legacyLayout
        ? null
        : calculateSectionProgress({ ...facts, lesson, now: at }).view,
      eligible =
        unlocked &&
        !hasComingSoonBlock(lesson.blocks) &&
        eligibleForCertificate(preceding, state.completedLessonIds) &&
        (!section || accessibleSectionBlockIds(facts.structure, section).has(target.blockId))
    return { state, lesson, facts, eligible, config: block.content }
  }

  async inspect(input: LearningStorageContext, targetInput: LearningCertificateTarget) {
    const current = captureLearningStorageWindow(input, this.clock),
      target = structuredClone(targetInput),
      result = await withLearningLessonRead(
        this.db,
        current.context,
        target.lessonId,
        this.clock,
        async (tx, _owner, metadata) => {
          const value = await this.inspectAt(
            tx,
            metadata.identity,
            target,
            new Date(current.assertCurrent()),
            learningPresentationAudience(current.context),
          )
          return { eligible: value.eligible, config: value.config }
        },
      )
    current.assertCurrent()
    return result
  }

  async issue(input: LearningStorageContext, inputCommand: QualifiedCertificateIssue) {
    const current = captureLearningStorageWindow(input, this.clock),
      command = structuredClone(inputCommand),
      result = await withLearningLessonWrite(
        this.db,
        current.context,
        command.lessonId,
        this.clock,
        async (tx, owner) => {
          const existing = await readCertificateFact(
            tx,
            owner.userId,
            command.courseId,
            current.identity,
          )
          if (existing) {
            const certificate = learningCertificateRecord(existing, current.identity)
            if (certificate.revokedAt) throw new CertificateRevokedError()
            const lesson = await new DrizzleCourseRepository(tx).findLessonWithContent(
                command.lessonId,
              ),
              block = lesson?.blocks.find((item) => item.id === command.blockId)
            if (lesson?.courseId !== command.courseId || block?.content.kind !== 'certificate')
              throw new CertificateBlockNotFoundError()
            return { certificate, config: block.content }
          }
          const at = new Date(current.assertCurrent()),
            value = await this.inspectAt(
              tx,
              current.identity,
              command,
              at,
              learningPresentationAudience(current.context),
            )
          if (!value.eligible) throw new CertificateNotEligibleError()
          if (!command.studentName.trim() || command.studentName.trim().length > 300)
            throw new ValidationError('Nome do aluno inválido para o certificado.')
          current.assertCurrent()
          await insertCertificateFact(tx, {
            id: command.id,
            ...owner,
            subjectKind: current.identity.kind,
            courseId: command.courseId,
            courseRef: value.state.course.slug,
            courseTitle: value.state.course.title,
            serial: command.serial,
            studentName: command.studentName.trim(),
            workloadHours: value.state.course.workloadHours,
            completedAt: at,
            issuedAt: at,
            revokedAt: null,
          })
          const row = await readCertificateFact(
            tx,
            owner.userId,
            command.courseId,
            current.identity,
          )
          if (!row) throw new LearningConflictError()
          const certificate = learningCertificateRecord(row, current.identity)
          if (certificate.revokedAt) throw new CertificateRevokedError()
          if (certificate.id !== command.id) return { certificate, config: value.config }
          const newlyCompleted =
              !hasSectionProgression(value.facts.structure.sections) &&
              (await recordLessonCompletion(tx, owner, command.lessonId, command.courseId, at)),
            completed = new Set([
              ...value.state.completedLessonIds,
              ...(newlyCompleted ? [command.lessonId] : []),
            ]),
            module = value.state.modules.find((item) => item.id === value.lesson.moduleId),
            events = newlyCompleted
              ? lessonCompletionEvents({
                  lessonId: command.lessonId,
                  moduleId: value.lesson.moduleId,
                  courseId: command.courseId,
                  audience: value.state.course.audience,
                  modality: value.state.course.modality,
                  learner: value.state.course.learner,
                  unitCompleted: Boolean(
                    module?.lessons.length &&
                      module.lessons.every((item) => completed.has(item.id)),
                  ),
                  courseCompleted:
                    value.state.totalLessons > 0 &&
                    value.state.modules.every((item) =>
                      item.lessons.every((lesson) => completed.has(lesson.id)),
                    ),
                })
              : []
          await awardLearningEvents(tx, current.identity, events, at)
          current.assertCurrent()
          return { certificate, config: value.config }
        },
      )
    current.assertCurrent()
    return result
  }
}
