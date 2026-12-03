import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../domain/course/course'
import type {
  LearningStudioBindingRepository,
  LearningStudioConfirmation,
} from '../../domain/ports/learning-studio-binding-repository.port'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'

/** Two-step admission preserves browser drafts. No creator login, payer or support preview actor. */
export class LearnerStudioBindingService {
  constructor(
    private readonly bindings: LearningStudioBindingRepository,
    private readonly sections: LearnerSectionProgressionService,
  ) {}

  async open(
    contextInput: LearningStorageContext,
    lessonInput: LessonWithContent,
    blockInput: string,
    confirmationInput?: LearningStudioConfirmation,
  ) {
    const context = LearningStorageContextSchema.parse(contextInput),
      lesson = structuredClone(lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput),
      confirmation = confirmationInput ? structuredClone(confirmationInput) : undefined,
      { facts } = await this.sections.assertBlock(context, lesson, blockId),
      block = { lessonId: lesson.id, blockId }
    const baseline = confirmation
      ? await this.bindings.confirm(context, block, confirmation, facts.publication)
      : await this.bindings.prepare(context, block, facts.publication)
    return { ...baseline, readOnly: false }
  }
}
