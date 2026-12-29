import { canonicalJson } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import {
  canonicalHubModerationDeliverySource,
  GeneralModerationEffectSchema,
  type HubModerationDeliveryPurpose,
  HubModerationDeliveryPurposeSchema,
  type HubModerationDeliveryRequest,
  HubModerationDeliveryRequestSchema,
  hubSubjectStorageIdentity,
} from '@sistemazero/core/hub-moderation-delivery'
import {
  LearnerStorageIdentitySchema,
  type LearningEventDeliveryLifecycle,
  sameLearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { captureLearningEventLifecycle } from './learning-event-lifecycle'

/** Request mínimo do recado; o texto fica exclusivamente na mensagem destinada ao autor. */
export type HubModerationMessageRequest = Readonly<{
  purpose: 'hub_moderation_message_v1'
  deliveryId: string
  sourceHash: string
  transitionId: string
}>

export class HubModerationDeliveryUnavailableError extends DomainError {
  readonly code = 'HUB_MODERATION_DELIVERY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a entrega da moderação.')
  }
}
export class HubModerationDeliveryConflictError extends DomainError {
  readonly code = 'HUB_MODERATION_DELIVERY_CONFLICT'
  constructor() {
    super('A entrega não corresponde ao aceite registrado.')
  }
}

export function qualifyHubModerationSource(
  input: HubModerationDeliveryPurpose,
  expectedInput: HubModerationDeliveryRequest,
  started: number,
  clock: () => Date,
) {
  try {
    const source = HubModerationDeliveryPurposeSchema.parse(input),
      request = HubModerationDeliveryRequestSchema.parse(expectedInput),
      now = clock().getTime()
    if (
      !Number.isFinite(started) ||
      !Number.isFinite(now) ||
      now < started ||
      JSON.stringify(source.request) !== JSON.stringify(request) ||
      Date.parse(source.checkedAt) > now ||
      now >= Math.min(started + 2000, Date.parse(source.validUntil)) ||
      source.sourceHash !== sha256Hex(canonicalHubModerationDeliverySource(source)) ||
      source.request.payloadHash !==
        sha256Hex(canonicalJson(GeneralModerationEffectSchema.parse(source.effect)))
    )
      throw new HubModerationDeliveryUnavailableError()
    return source
  } catch {
    throw new HubModerationDeliveryUnavailableError()
  }
}

/** Aceite durável + lifecycle factual. Não é Study, Own, permissão parental ou licença. */
export class AcceptedHubModerationScope {
  private last: number
  private closed = false
  private constructor(
    readonly source: HubModerationDeliveryPurpose,
    readonly subjectEnded: boolean,
    readonly deadline: number,
    private readonly clock: () => Date,
    private readonly lifecycleCurrent: () => number,
    started: number,
  ) {
    this.last = started
  }
  static capture(input: {
    source: HubModerationDeliveryPurpose
    request: HubModerationDeliveryRequest
    lifecycle: LearningEventDeliveryLifecycle
    started: number
    clock: () => Date
  }) {
    const source = qualifyHubModerationSource(
        input.source,
        input.request,
        input.started,
        input.clock,
      ),
      subject = source.effect.subject,
      expected = {
        purpose: 'learning_event_delivery_lifecycle' as const,
        operationId: source.request.deliveryId,
        subjects: [{ kind: 'learner_profile' as const, profileId: subject.subjectId }],
      },
      lifecycle = captureLearningEventLifecycle(input.lifecycle, expected, input.clock),
      record = lifecycle.facts.records[0]
    if (record?.kind !== 'learner_profile') throw new HubModerationDeliveryUnavailableError()
    const sourceIdentity = hubSubjectStorageIdentity(subject)
    const currentIdentity = record.profile
      ? LearnerStorageIdentitySchema.parse({
          kind: 'learner_profile',
          profileId: record.profileId,
          creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
          ...(record.profile.creatorAccountSnapshotId === null
            ? { provenance: record.profile.provenance }
            : {}),
        })
      : null
    const sameOrigin =
      currentIdentity !== null && sameLearningStorageIdentity(sourceIdentity, currentIdentity)
    if (
      record.profile?.status === 'active' &&
      record.profile.admissionState !== 'ready' &&
      sameOrigin &&
      record.profile.createdAt === subject.subjectCreatedAt
    )
      throw new HubModerationDeliveryUnavailableError()
    const ended =
        record.profile?.status !== 'active' ||
        !sameOrigin ||
        record.profile.createdAt !== subject.subjectCreatedAt,
      scope = new AcceptedHubModerationScope(
        source,
        ended,
        Math.min(
          input.started + 2000,
          Date.parse(source.validUntil),
          Date.parse(lifecycle.facts.validUntil),
        ),
        input.clock,
        lifecycle.assertCurrent,
        input.started,
      )
    scope.assertCurrent()
    return scope
  }
  get identity() {
    const identity = hubSubjectStorageIdentity(this.source.effect.subject)
    if (identity.kind !== 'learner_profile') throw new HubModerationDeliveryUnavailableError()
    return identity
  }

  readonly assertCurrent = () => {
    try {
      const now = this.clock().getTime()
      if (this.closed || !Number.isFinite(now) || now < this.last || now >= this.deadline)
        throw new HubModerationDeliveryUnavailableError()
      this.lifecycleCurrent()
      this.last = now
      return now
    } catch {
      this.closed = true
      throw new HubModerationDeliveryUnavailableError()
    }
  }
}
