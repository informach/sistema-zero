import { createHash } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { isPdfAttachment } from '@sistemazero/core/learning'
import {
  type LearningOwnReadReceipt,
  LearningOwnReadReceiptSchema,
  AccountSessionLearningStorageContextSchema as LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import {
  AttachmentNotFoundError,
  EbookBlockNotFoundError,
  LessonNotFoundError,
} from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { isRequiredMaterialItem } from '../../domain/learning/required-material-item'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningActivityRepository } from '../../domain/ports/learning-activity-repository.port'
import type { LearningCourseProgressReader } from '../../domain/ports/learning-course-progress-reader.port'
import { assertLessonUnlockedFromState } from '../lesson-locking/lesson-locking'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'
import type {
  LearningCourseAuthorization,
  LearningCourseRequest,
} from './learning-course-authorization'

export interface NativeMaterialDownload {
  courseSlug: string
  lessonId: string
  attachmentId: string
  blockId: string
  itemId: string
  expectedRevision: string
  expectedStorageRefHash: string
  readReceipt: LearningOwnReadReceipt
}

/** Resolução privada e evidência de download usam o sujeito real, nunca um actor financeiro do corpo. */
export class LearnerContentDownloadService {
  constructor(
    private readonly deps: {
      authorization: Pick<LearningCourseAuthorization, 'course'>
      courses: Pick<CourseRepository, 'findLessonWithContent'>
      progress: LearningCourseProgressReader
      sections: Pick<LearnerSectionProgressionService, 'assertBlock'>
      activities: Pick<LearningActivityRepository, 'download'>
      clock: () => Date
    },
  ) {}
  private async lesson(request: LearningCourseRequest, slug: string, lessonInput: string) {
    const lessonId = IdentityUuidSchema.parse(lessonInput),
      scope = await this.deps.authorization.course(request, { kind: 'slug', slug }),
      lesson = await this.deps.courses.findLessonWithContent(lessonId)
    if (!lesson?.isPublished || lesson.courseId !== scope.course.id) throw new LessonNotFoundError()
    if (scope.mode === 'study') {
      if (scope.liveLessonIds && !scope.liveLessonIds.has(lesson.id)) throw new ForbiddenError()
      if (hasComingSoonBlock(lesson.blocks)) throw new AttachmentNotFoundError()
      const progress = await this.deps.progress.read(scope.context, scope.course.id)
      if (progress.course.version !== scope.course.version) throw new LearningConflictError()
      assertLessonUnlockedFromState(
        scope.course,
        lesson.id,
        {
          completedLessonIds: progress.completedLessonIds,
          orderedPublishedLessonIds: progress.modules.flatMap((module) =>
            module.lessons.map((item) => item.id),
          ),
        },
        false,
      )
    }
    scope.assertCurrent()
    return { scope, lesson }
  }
  async attachment(
    request: LearningCourseRequest,
    slug: string,
    lessonId: string,
    attachmentInput: string,
  ) {
    const attachmentId = IdentityUuidSchema.parse(attachmentInput),
      { scope, lesson } = await this.lesson(request, slug, lessonId),
      attachment = lesson.attachments.find((item) => item.id === attachmentId)
    if (!attachment) throw new AttachmentNotFoundError()
    scope.assertCurrent()
    if (!scope.readReceipt) throw new LearningIdentityUnavailableError()
    return {
      label: attachment.label,
      fileType: attachment.fileType,
      sizeBytes: attachment.sizeBytes,
      storageRef: attachment.url,
      readReceipt: scope.readReceipt,
    }
  }
  async ebook(request: LearningCourseRequest, slug: string, lessonId: string, blockInput: string) {
    const blockId = IdentityUuidSchema.parse(blockInput),
      { scope, lesson } = await this.lesson(request, slug, lessonId),
      block = lesson.blocks.find((item) => item.id === blockId)
    if (block?.content.kind !== 'ebook') throw new EbookBlockNotFoundError()
    const content = block.content
    if (scope.mode === 'study')
      await this.deps.sections.assertBlock(scope.context, lesson, block.id)
    const attachment = lesson.attachments.find((item) => item.id === content.attachmentId)
    if (!attachment || !isPdfAttachment(attachment)) throw new EbookBlockNotFoundError()
    scope.assertCurrent()
    if (!scope.readReceipt) throw new LearningIdentityUnavailableError()
    return {
      title: content.title ?? null,
      storageRef: attachment.url,
      readReceipt: scope.readReceipt,
    }
  }
  async material(request: LearningCourseRequest, input: NativeMaterialDownload) {
    const command = structuredClone(input),
      receipt = LearningOwnReadReceiptSchema.parse(command.readReceipt),
      original = await request.storage.resolve(),
      actor = request.actor,
      expected =
        original.kind === 'learner_profile'
          ? {
              userId: original.scope.actor.userId,
              sessionId: original.scope.actor.sessionId,
              subject: original.scope.identity.profileId,
              kind: 'learner_profile',
              sessionKind: 'study',
            }
          : original.kind === 'owned_learner_profile'
            ? {
                userId: original.scope.session.accountId,
                sessionId: original.scope.request.actor.sessionId,
                subject: original.scope.identity.profileId,
                kind: 'learner_profile',
                sessionKind: 'regular_profile',
              }
            : {
                userId: original.accountId,
                sessionId: actor.regularSessionId,
                subject: original.accountId,
                kind: 'adult_account',
                sessionKind: 'regular',
              },
      subject =
        receipt.authority.subject.kind === 'learner_profile'
          ? receipt.authority.subject.profileId
          : receipt.authority.subject.accountId
    if (
      receipt.authority.actor.userId !== expected.userId ||
      receipt.authority.actor.sessionId !== expected.sessionId ||
      receipt.authority.subject.kind !== expected.kind ||
      subject !== expected.subject ||
      receipt.authority.sessionKind !== expected.sessionKind ||
      !actor.sessionExpiresAt ||
      Date.parse(receipt.authority.jwtExpiresAt) > Date.parse(actor.sessionExpiresAt)
    )
      throw new LearningIdentityUnavailableError()
    const at = this.deps.clock().getTime(),
      prior = original.executionWindow,
      deadline = Math.min(
        Date.parse(receipt.validUntil),
        prior ? Date.parse(prior.validUntil) : Infinity,
      )
    if (Date.parse(receipt.checkedAt) > at || at >= deadline)
      throw new LearningIdentityUnavailableError()
    const clipped = LearningStorageContextSchema.parse({
        ...original,
        executionWindow: {
          checkedAt: receipt.checkedAt,
          validUntil: new Date(deadline).toISOString(),
        },
      }),
      { scope, lesson } = await this.lesson(
        { ...request, storage: { resolve: async () => clipped } },
        command.courseSlug,
        command.lessonId,
      )
    if (scope.mode !== 'study')
      throw new ForbiddenError('A prévia não registra download como progresso de aluno.')
    const block = lesson.blocks.find((item) => item.id === command.blockId)
    if (block?.content.kind !== 'materials') throw new AttachmentNotFoundError()
    if (block.contentRevision !== command.expectedRevision) throw new LearningConflictError()
    const item = block.content.items.find((candidate) => candidate.id === command.itemId),
      attachment = lesson.attachments.find((candidate) => candidate.id === command.attachmentId)
    if (item?.kind !== 'file' || item.attachmentId !== command.attachmentId || !attachment)
      throw new AttachmentNotFoundError()
    if (
      createHash('sha256').update(attachment.url).digest('hex') !== command.expectedStorageRefHash
    )
      throw new LearningConflictError()
    const { facts } = await this.deps.sections.assertBlock(scope.context, lesson, block.id),
      required = isRequiredMaterialItem(facts.structure.sections, block.id, item.id)
    if (!required) {
      scope.assertCurrent()
      return { required: false }
    }
    const progress = await this.deps.activities.download(
      scope.context,
      {
        lessonId: lesson.id,
        blockId: block.id,
        revision: command.expectedRevision,
        itemId: item.id,
        at: this.deps.clock(),
      },
      facts.publication,
    )
    scope.assertCurrent()
    return { required: true, progress }
  }
}
