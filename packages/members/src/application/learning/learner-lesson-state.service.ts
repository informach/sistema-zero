import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../domain/course/course'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import {
  assertLessonRequirements,
  learningLessonRequirements,
} from '../../domain/learning/lesson-completion'
import type { LearningLessonStateRepository } from '../../domain/ports/learning-lesson-state-repository.port'
import type { LearningSectionFactsReader } from '../../domain/ports/learning-section-facts-reader.port'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'

/** Called with content authorized by the server. Aggregate progress and reward delivery are separate effects. */
export class LearnerLessonStateService {
  constructor(
    private readonly deps: {
      states: LearningLessonStateRepository
      facts: LearningSectionFactsReader
      sections: LearnerSectionProgressionService
    },
  ) {}

  async complete(input: LearningStorageContext, lessonInput: LessonWithContent) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput)
    const { facts, sectionProgress } = await this.deps.sections.inspect(context, lesson, {
      settle: 'all',
    })
    if (!facts.lessonCompleted)
      assertLessonRequirements(
        learningLessonRequirements(
          lesson,
          facts,
          facts.structure.legacyLayout ? undefined : sectionProgress,
        ),
      )
    const firstCompletion = await this.deps.states.complete(context, lesson.id, facts.publication)
    const state = await this.deps.states.read(context, lesson.id)
    if (!state.completedAt) throw new LearningConflictError()
    return { firstCompletion, completedAt: state.completedAt, sectionProgress }
  }

  async savePosition(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    positionSeconds: number,
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput)
    const facts = await this.deps.facts.read(context, lesson)
    const updatedAt = await this.deps.states.savePosition(
      context,
      lesson.id,
      positionSeconds,
      facts.publication,
    )
    return { lessonId: lesson.id, positionSeconds, updatedAt: updatedAt.toISOString() }
  }
}
