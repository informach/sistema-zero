import { HubModerationDeliveryRequestSchema } from '@sistemazero/core/hub-moderation-delivery'
import {
  AcceptedHubModerationScope,
  HubModerationDeliveryUnavailableError,
  qualifyHubModerationSource,
} from '../../domain/learning/hub-moderation-delivery'
import type {
  HubModerationDeliveryRepository,
  HubModerationDeliverySource,
} from '../../domain/ports/hub-moderation-delivery.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'

export class ApplyHubModerationDeliveryService {
  constructor(
    private readonly deps: {
      source: HubModerationDeliverySource
      lifecycle: LearningEventDeliveryLifecycleSource
      repository: HubModerationDeliveryRepository
      clock: () => Date
    },
  ) {}
  async execute(input: unknown) {
    const request = HubModerationDeliveryRequestSchema.parse(input),
      started = this.deps.clock().getTime()
    let observed = started,
      closed = false
    const clock = () => {
      const at = this.deps.clock().getTime()
      if (
        closed ||
        !Number.isFinite(started) ||
        !Number.isFinite(at) ||
        at < observed ||
        at >= started + 2000
      ) {
        closed = true
        throw new HubModerationDeliveryUnavailableError()
      }
      observed = at
      return new Date(at)
    }
    clock()
    const previous = await this.deps.repository.accepted(request, {
      deadline: started + 2000,
      clock,
    })
    if (previous) return previous
    const source = qualifyHubModerationSource(
        await this.deps.source.read(request, { deadline: started + 2000, clock }),
        request,
        started,
        clock,
      ),
      lifecycle = await this.deps.lifecycle.read(
        {
          purpose: 'learning_event_delivery_lifecycle',
          operationId: request.deliveryId,
          subjects: [{ kind: 'learner_profile', profileId: source.effect.subject.subjectId }],
        },
        { deadline: Math.min(started + 2000, Date.parse(source.validUntil)), clock },
      ),
      scope = AcceptedHubModerationScope.capture({
        source,
        request,
        lifecycle,
        started,
        clock,
      })
    return this.deps.repository.apply(scope)
  }
}
