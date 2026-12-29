import { DomainError } from '@sistemazero/core/errors'
import { hubSubjectStorageIdentity } from '@sistemazero/core/hub-moderation-delivery'
import {
  type ShowcasePublicationFact,
  ShowcasePublicationFactSchema,
} from '@sistemazero/core/hub-showcase-delivery'
import {
  LearnerStorageIdentitySchema,
  type LearningEventDeliveryLifecycle,
  sameLearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { captureLearningEventLifecycle } from './learning-event-lifecycle'

export class ShowcasePublicationDeliveryUnavailableError extends DomainError {
  readonly code = 'SHOWCASE_PUBLICATION_DELIVERY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o registro da publicação. A entrega será tentada novamente.')
  }
}
export class ShowcasePublicationDeliveryConflictError extends DomainError {
  readonly code = 'SHOWCASE_PUBLICATION_DELIVERY_CONFLICT'
  constructor() {
    super('A publicação diverge do fato já aceito.')
  }
}
/** The Hub's signed, committed event and Auth's factual lifecycle. This is never a Study session. */
export class AcceptedShowcasePublicationScope {
  #last: number
  #closed = false
  private constructor(
    readonly fact: ShowcasePublicationFact,
    readonly ended: boolean,
    readonly deadline: number,
    private readonly clock: () => Date,
    private readonly lifecycleCurrent: () => number,
    started: number,
  ) {
    this.#last = started
    Object.freeze(this)
  }
  static capture(
    factInput: unknown,
    facts: LearningEventDeliveryLifecycle,
    started: number,
    clock: () => Date,
  ) {
    const fact = ShowcasePublicationFactSchema.parse(factInput),
      identity = hubSubjectStorageIdentity(fact.subject)
    const request = {
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId: fact.threadId,
      subjects: [
        identity.kind === 'adult_account'
          ? { kind: identity.kind, accountId: identity.accountId }
          : { kind: identity.kind, profileId: identity.profileId },
      ],
    }
    const lifecycle = captureLearningEventLifecycle(facts, request, clock),
      record = lifecycle.facts.records[0]
    let ended: boolean
    if (identity.kind === 'adult_account') {
      if (record?.kind !== 'adult_account') throw new ShowcasePublicationDeliveryUnavailableError()
      ended = record.account?.active !== true
    } else {
      if (record?.kind !== 'learner_profile')
        throw new ShowcasePublicationDeliveryUnavailableError()
      const current = record.profile
        ? LearnerStorageIdentitySchema.parse({
            kind: 'learner_profile',
            profileId: record.profileId,
            creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
            ...(record.profile.creatorAccountSnapshotId === null
              ? { provenance: record.profile.provenance }
              : {}),
          })
        : null
      const same =
        current !== null &&
        sameLearningStorageIdentity(identity, current) &&
        record.profile?.createdAt === fact.subject.subjectCreatedAt
      ended = !same || record.profile?.status !== 'active'
      if (!ended && record.profile?.admissionState !== 'ready')
        throw new ShowcasePublicationDeliveryUnavailableError()
    }
    const scope = new AcceptedShowcasePublicationScope(
      fact,
      ended,
      Math.min(started + 2000, Date.parse(lifecycle.facts.validUntil)),
      clock,
      lifecycle.assertCurrent,
      started,
    )
    scope.assertCurrent()
    if (Date.parse(fact.publishedAt) > scope.assertCurrent())
      throw new ShowcasePublicationDeliveryUnavailableError()
    return scope
  }
  get identity() {
    return hubSubjectStorageIdentity(this.fact.subject)
  }
  readonly assertCurrent = () => {
    try {
      const now = this.clock().getTime()
      if (
        this.#closed ||
        !Number.isFinite(now) ||
        !Number.isFinite(this.#last) ||
        !Number.isFinite(this.deadline) ||
        now < this.#last ||
        now >= this.deadline
      )
        throw new ShowcasePublicationDeliveryUnavailableError()
      this.lifecycleCurrent()
      this.#last = now
      return now
    } catch (cause) {
      this.#closed = true
      throw cause
    }
  }
}
