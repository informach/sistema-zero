import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import { studioSubmittedEvents } from '../../src/domain/gamification/learning-awards'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { GamificationRepository } from '../../src/domain/ports/gamification-repository.port'
import type {
  LearningSubmissionDeliveryCommand,
  LearningSubmissionDeliveryRepository,
} from '../../src/domain/ports/learning-submission-delivery-repository.port'
import type { StudioSubmissionRepository } from '../../src/domain/ports/studio-submission-repository.port'
import { stableJson } from '../../src/domain/shared/stable-json'
import { withPrivateLearningStorage } from '../../src/infrastructure/persistence/drizzle/private-learning-storage'
import { nativeCoordinates } from './native-learning-in-memory'

/** Dublê de transporte; atomicidade e prazo são aferidos exclusivamente no PostgreSQL real. */
export class InMemoryNativeSubmissionDelivery implements LearningSubmissionDeliveryRepository {
  private readonly receipts = new Map<
    string,
    { command: string; body: LearningSubmissionDeliveryCommand; owner: string; at: Date }
  >()
  constructor(
    private readonly store: StudioSubmissionRepository,
    private readonly courses: CourseRepository,
    private readonly clock: () => Date,
    private readonly note: (
      context: LearningStorageContext,
      command: LearningSubmissionDeliveryCommand,
    ) => Promise<void>,
    private readonly gamification: GamificationRepository,
  ) {}
  private key(context: LearningStorageContext, command: LearningSubmissionDeliveryCommand) {
    return stableJson({ owner: nativeCoordinates(context), command })
  }
  async lookup(
    context: LearningStorageContext,
    query: Parameters<LearningSubmissionDeliveryRepository['lookup']>[1],
  ) {
    const row = this.receipts.get(query.id)
    if (!row) return null
    if (
      row.owner !== stableJson(nativeCoordinates(context)) ||
      row.body.lessonId !== query.lessonId ||
      row.body.blockId !== query.blockId ||
      row.body.revision !== query.revision ||
      (query.kind !== undefined && row.body.kind !== query.kind)
    )
      throw new LearningConflictError()
    return { command: structuredClone(row.body), submittedAt: row.at }
  }
  async findReceipt(context: LearningStorageContext, command: LearningSubmissionDeliveryCommand) {
    const row = this.receipts.get(command.id)
    if (!row) return null
    if (row.command !== this.key(context, command)) throw new LearningConflictError()
    return { state: 'replayed' as const, submittedAt: row.at }
  }
  async deliver(context: LearningStorageContext, command: LearningSubmissionDeliveryCommand) {
    return withPrivateLearningStorage(async () => {
      const prior = await this.findReceipt(context, command)
      if (prior) return prior
      const at = this.clock(),
        owner = nativeCoordinates(context),
        lesson = await this.courses.findLesson(command.lessonId)
      if (!lesson) throw new Error('Aula da fixture ausente.')
      await this.note(context, command)
      await this.store.upsert(
        { ...owner, ...command, courseId: lesson.courseId, submittedAt: at },
        { revision: command.revision },
      )
      const course = await this.courses.findCourseById(lesson.courseId)
      if (course?.learner !== 'parents')
        await this.gamification.awardForSubject(context, {
          ...owner,
          audience: context.kind === 'learner_profile' ? 'kids' : 'adult',
          events: studioSubmittedEvents(command.blockId),
          now: at,
          today: localDateSaoPaulo(at),
          privileged: false,
        })
      this.receipts.set(command.id, {
        command: this.key(context, command),
        body: structuredClone(command),
        owner: stableJson(nativeCoordinates(context)),
        at,
      })
      return { state: 'recorded' as const, submittedAt: at }
    })
  }
}
