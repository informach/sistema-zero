import { studioArtSlotsIssue } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  LessonNotFoundError,
  PintaBlockNotFoundError,
  StudioBlockNotFoundError,
} from '../../src/domain/course/course.errors'
import { hasComingSoonBlock } from '../../src/domain/course/lesson-block'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type {
  LearningLessonAssetsQuery,
  LearningLessonAssetsReader,
} from '../../src/domain/ports/learning-lesson-assets-reader.port'
import type {
  StudioLessonBindingRepository,
  StudioLessonOwner,
} from '../../src/domain/ports/studio-lesson-binding-repository.port'
import type { StudioSubmissionRepository } from '../../src/domain/ports/studio-submission-repository.port'
import {
  assertLessonDrawingOwner,
  lessonCarryoverProject,
} from '../../src/domain/studio/lesson-project-assets'

/** Transporte HTTP isolado. A correlação SQL/namespace é comprovada nos testes do leitor Drizzle. */
export class InMemoryLearningLessonAssetsReader implements LearningLessonAssetsReader {
  constructor(
    private readonly courses: CourseRepository,
    private readonly submissions: Pick<StudioSubmissionRepository, 'getOne'>,
    private readonly bindings: Pick<StudioLessonBindingRepository, 'find'>,
  ) {}

  private async facts(context: LearningStorageContext, query: LearningLessonAssetsQuery) {
    const lesson = await this.courses.findLessonWithContent(query.lessonId)
    if (!lesson?.isPublished || lesson.courseId !== query.publication.courseId)
      throw new LessonNotFoundError()
    const course = await this.courses.findCourseById(lesson.courseId)
    if (!course) throw new LessonNotFoundError()
    const owner: StudioLessonOwner =
      context.kind === 'adult_account'
        ? {
            userId: context.accountId,
            accountId: context.accountId,
            subjectKind: context.kind,
          }
        : {
            userId: context.scope.identity.profileId,
            accountId: context.scope.identity.creatorAccountSnapshotId,
            subjectKind: 'learner_profile',
          }
    return {
      lesson,
      course,
      owner,
      block: lesson.blocks.find((block) => block.id === query.blockId),
    }
  }
  async carryover(
    context: LearningStorageContext,
    query: LearningLessonAssetsQuery,
    kind: 'studio' | 'pinta',
  ) {
    const { lesson, owner, block } = await this.facts(context, query)
    if (block?.content.kind !== kind)
      throw kind === 'studio' ? new StudioBlockNotFoundError() : new PintaBlockNotFoundError()
    const binding = kind === 'studio' ? await this.bindings.find(owner, block.id) : null,
      chain = (binding ? binding.baseline.configuration.chain : block.content.chain)?.trim()
    if (!chain) return { project: null }
    const previous = await this.courses.findPrecedingChainBlock(
      lesson.courseId,
      lesson.id,
      chain,
      kind,
      kind === 'studio' ? owner : undefined,
    )
    if (!previous) return { project: null }
    const saved = await this.submissions.getOne(owner.userId, previous.blockId)
    return {
      project: lessonCarryoverProject({
        kind,
        project: saved?.project ?? null,
        hasSubmission: saved !== null,
        owner: { userId: owner.userId, blockId: previous.blockId },
        initialProject:
          block.content.kind === 'studio'
            ? (binding?.baseline.configuration.initialProject ?? block.content.initialProject)
            : null,
      }),
    }
  }
  async artSlots(context: LearningStorageContext, query: LearningLessonAssetsQuery) {
    const { lesson, owner, block } = await this.facts(context, query)
    if (block?.content.kind !== 'studio') throw new StudioBlockNotFoundError()
    const declared = block.content.artSlots,
      slots = declared && studioArtSlotsIssue(declared) === null ? declared : [],
      fillers = await this.courses.findArtSlotFillers(
        lesson.courseId,
        slots.map((slot) => slot.name),
      )
    return {
      slots: await Promise.all(
        slots.map(async (slot) => {
          const filler = fillers.get(slot.name),
            saved = filler ? await this.submissions.getOne(owner.userId, filler.blockId) : null
          if (filler)
            assertLessonDrawingOwner(saved?.project, {
              userId: owner.userId,
              blockId: filler.blockId,
            })
          return {
            name: slot.name,
            mode: slot.mode,
            replaces: filler?.replaces ?? null,
            assetKind: filler?.assetKind ?? null,
            asset: saved?.project ?? null,
          }
        }),
      ),
    }
  }
  async showcase(context: LearningStorageContext, query: LearningLessonAssetsQuery) {
    const { lesson, course, owner, block } = await this.facts(context, query),
      base = {
        title: '',
        summary: '',
        defaultCoverUrl: null,
        chain: null,
        courseId: course.id,
        audience: course.audience,
      },
      showcase = block?.content.kind === 'studio' ? block.content.showcase : undefined
    if (
      hasComingSoonBlock(lesson.blocks) ||
      block?.content.kind !== 'studio' ||
      !showcase?.enabled ||
      !(await this.submissions.getOne(owner.userId, block.id))
    )
      return { ...base, eligible: false }
    const title = showcase.title?.trim() || lesson.title
    return {
      eligible: true,
      title,
      summary: showcase.summary?.trim() || `Concluí o projeto "${title}"! 🎉`,
      defaultCoverUrl: showcase.defaultCoverUrl ?? null,
      chain: block.content.chain?.trim() || null,
      courseId: course.id,
      audience: course.audience,
    }
  }
}
