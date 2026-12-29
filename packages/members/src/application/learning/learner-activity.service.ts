import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../domain/course/course'
import { LessonComingSoonError } from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import {
  isMaterialAccessCriterion,
  type LearningProgressInput,
  prepareLearningAttempt,
  prepareLearningProgress,
} from '../../domain/learning/activity-preparation'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { LearningActivityRepository } from '../../domain/ports/learning-activity-repository.port'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'

function capture(input: LearningStorageContext, lessonInput: LessonWithContent) {
  const context = LearningStorageContextSchema.parse(input),
    lesson = structuredClone(lessonInput)
  if (hasComingSoonBlock(lesson.blocks)) throw new LessonComingSoonError()
  return { context, lesson }
}

/** Authorized content comes from the server. Identity, gates and effects keep one concrete Auth window. */
export class LearnerActivityService {
  constructor(
    private readonly deps: {
      activities: LearningActivityRepository
      sections: LearnerSectionProgressionService
      clock: () => Date
    },
  ) {}

  async read(input: LearningStorageContext, lessonInput: LessonWithContent) {
    const { context, lesson } = capture(input, lessonInput)
    const { facts, sectionProgress } = await this.deps.sections.inspect(context, lesson)
    const { structure, learning } = facts
    return {
      ...structure,
      progress: {
        sectionId: structure.sections.some((section) => section.id === learning.sectionId)
          ? learning.sectionId
          : null,
        blocks: learning.blocks.filter((progress) =>
          lesson.blocks.some(
            (block) => block.id === progress.blockId && block.contentRevision === progress.revision,
          ),
        ),
      },
      sectionProgress,
    }
  }

  async navigate(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    sectionInput: string,
    opening = false,
  ) {
    const { context, lesson } = capture(input, lessonInput),
      sectionId = IdentityUuidSchema.parse(sectionInput)
    const { facts } = await this.deps.sections.assertSection(context, lesson, sectionId, {
      settle: { before: sectionId },
    })
    await this.deps.activities.navigate(context, lesson.id, sectionId, opening, facts.publication)
    return { ok: true as const }
  }

  async save(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    blockInput: string,
    commandInput: LearningProgressInput,
  ) {
    const { context, lesson } = capture(input, lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput),
      command = structuredClone(commandInput)
    const { facts } = await this.deps.sections.assertBlock(context, lesson, blockId)
    const block = lesson.blocks.find((item) => item.id === blockId)
    const prepared = prepareLearningProgress(block, command, {
      saved: facts.learning.blocks.find(
        (item) => item.blockId === blockId && item.revision === command.revision,
      ),
      materialCriterion: isMaterialAccessCriterion(lesson, facts.structure, blockId),
      at: this.deps.clock(),
    })
    if (prepared.state === 'replayed') return prepared.progress
    return this.deps.activities.save(
      context,
      {
        lessonId: lesson.id,
        progress: prepared.progress,
        expectedExperienceSequence: prepared.expectedExperienceSequence,
      },
      facts.publication,
    )
  }

  async attempt(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    blockInput: string,
    commandInput: Omit<LearningProgressInput, 'positionSeconds'> & { id: string },
  ) {
    const { context, lesson } = capture(input, lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput),
      command = { ...structuredClone(commandInput), id: IdentityUuidSchema.parse(commandInput.id) }
    const { facts } = await this.deps.sections.assertBlock(context, lesson, blockId)
    const existing = await this.deps.activities.findAttempt(context, lesson.id, command.id)
    const attempt = prepareLearningAttempt(
      lesson.blocks.find((block) => block.id === blockId),
      command,
      {
        existing,
        saved: facts.learning.blocks.find(
          (item) => item.blockId === blockId && item.revision === command.revision,
        ),
        at: this.deps.clock(),
      },
    )
    const progress = await this.deps.activities.attempt(
      context,
      lesson.id,
      attempt,
      facts.publication,
    )
    const recorded = await this.deps.activities.findAttempt(context, lesson.id, command.id)
    if (!recorded) throw new LearningConflictError()
    return {
      attempt: recorded,
      progress,
      sectionProgress: await this.deps.sections.read(context, lesson),
    }
  }
}
