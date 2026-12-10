import { hubSubjectStorageIdentity } from '@sistemazero/core/hub-moderation-delivery'
import { ShowcasePublicationFactSchema } from '@sistemazero/core/hub-showcase-delivery'
import {
  AcceptedShowcasePublicationScope,
  ShowcasePublicationDeliveryUnavailableError,
} from '../../domain/learning/showcase-publication-delivery'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'

export interface ShowcasePublicationRepository {
  apply(
    scope: AcceptedShowcasePublicationScope,
  ): Promise<{ state: 'applied' | 'ignored_subject_ended' }>
}
/** Input reaches here only after Hub HMAC verification at the webhook boundary. */
export class ApplyShowcasePublicationService {
  constructor(
    private readonly deps: {
      lifecycle: LearningEventDeliveryLifecycleSource
      repository: ShowcasePublicationRepository
      clock: () => Date
    },
  ) {}
  async execute(input: unknown) {
    const fact = ShowcasePublicationFactSchema.parse(input),
      identity = hubSubjectStorageIdentity(fact.subject),
      started = this.deps.clock().getTime()
    let last = started
    const clock = () => {
      const now = this.deps.clock().getTime()
      if (!Number.isFinite(started) || !Number.isFinite(now) || now < last || now >= started + 2000)
        throw new ShowcasePublicationDeliveryUnavailableError()
      last = now
      return new Date(now)
    }
    clock()
    const lifecycle = await this.deps.lifecycle.read(
      {
        purpose: 'learning_event_delivery_lifecycle',
        operationId: fact.threadId,
        subjects: [
          identity.kind === 'adult_account'
            ? { kind: identity.kind, accountId: identity.accountId }
            : { kind: identity.kind, profileId: identity.profileId },
        ],
      },
      { deadline: started + 2000, clock },
    )
    const scope = AcceptedShowcasePublicationScope.capture(fact, lifecycle, started, clock)
    return this.deps.repository.apply(scope)
  }
}
