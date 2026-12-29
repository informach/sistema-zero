import type { StaffConversationRequest } from '@sistemazero/core/staff'
import {
  JourneyHistoryReviewContext,
  JourneyReviewApplySchema,
  JourneyReviewSelectionSchema,
} from '../../domain/gamification/journey-history-review'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'
import type { JourneyHistoryReviewRepository } from '../../domain/ports/journey-history-review.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'

export class JourneyHistoryReviewService {
  constructor(
    private readonly deps: {
      identities: HistoryIdentitySource
      lifecycle: LearningEventDeliveryLifecycleSource
      repository: JourneyHistoryReviewRepository
      clock: () => Date
    },
  ) {}
  private async capture(actor: StaffConversationRequest['actor'], input: unknown) {
    const selection = JourneyReviewSelectionSchema.parse(input)
    const id =
      selection.subject.kind === 'adult_account'
        ? selection.subject.accountId
        : selection.subject.profileId
    const request = { actor, ids: [id] }
    const [inspection, lifecycle] = await Promise.all([
      this.deps.identities.inspect(request),
      this.deps.lifecycle.read({
        purpose: 'learning_event_delivery_lifecycle',
        operationId: selection.operationId,
        subjects: [selection.subject],
      }),
    ])
    return {
      selection,
      context: JourneyHistoryReviewContext.capture({
        inspection,
        lifecycle,
        request,
        selection,
        clock: this.deps.clock,
      }),
    }
  }
  async preview(actor: StaffConversationRequest['actor'], input: unknown) {
    const { selection, context } = await this.capture(actor, input)
    return this.deps.repository.preview(context, selection)
  }
  async apply(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = JourneyReviewApplySchema.parse(input)
    const { context } = await this.capture(actor, {
      operationId: command.operationId,
      subject: command.subject,
      domains: command.domains,
    })
    return this.deps.repository.apply(context, command)
  }
}
