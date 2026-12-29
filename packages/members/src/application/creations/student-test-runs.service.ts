import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import {
  type StudentTestRunInput,
  StudentTestRunInputSchema,
} from '@sistemazero/core/studio/student-test-runs'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { StudentTestRunsRepository } from '../../domain/ports/student-test-runs.port'

/** Fresh Auth authority and local lifecycle; a client test result is never proof of learning. */
export class StudentTestRunsService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      store: StudentTestRunsRepository
      clock: () => Date
    },
  ) {}
  private async current(actor: LearningDeliveryActor) {
    const source = await this.deps.actors.resolve(actor)
    source.assertCurrent()
    return LearningCreationContext.capture(source, this.deps.clock)
  }
  async save(actor: LearningDeliveryActor, input: StudentTestRunInput) {
    const run = StudentTestRunInputSchema.parse(input)
    const context = await this.current(actor)
    await this.deps.store.save(context, run)
    context.assertCurrent()
  }
  async failing(actor: LearningDeliveryActor, since: Date, limit: number) {
    const context = await this.current(actor)
    const rows = await this.deps.store.failing(context, since, limit)
    context.assertCurrent()
    return rows
  }
  async latest(actor: LearningDeliveryActor, projectId: string) {
    const context = await this.current(actor)
    const row = await this.deps.store.latest(context, projectId)
    context.assertCurrent()
    return row
  }
}
