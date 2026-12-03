import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../domain/identity/hub-actor-identity'
import { HubSubjectSnapshotSchema } from '../../domain/identity/hub-general-context'
import type { HubModerationTargetSource } from '../../domain/ports/hub-moderation-target-source.port'

export function createHubModerationTargetHttpGateway(options: {
  baseUrl?: string
  internalToken?: string
  clock?: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): HubModerationTargetSource {
  const clock = options.clock ?? (() => new Date()),
    fetchImpl = options.fetchImpl ?? fetch
  return {
    async read(operator, subject, operationId) {
      operator.assertCurrent()
      if (
        operator.kind !== 'adult_account' ||
        !['admin', 'superadmin', 'staff'].includes(operator.currentRole)
      )
        throw new HubActorIdentityDeniedError()
      const request = LearningEventDeliveryLifecycleRequestSchema.parse({
          purpose: 'learning_event_delivery_lifecycle',
          operationId,
          subjects: [subject],
        }),
        started = clock().getTime()
      let deadline = Math.min(started + 2000, Date.parse(operator.validUntil)),
        last = started,
        closed = false
      const assertCurrent = () => {
        const at = clock().getTime()
        if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
          closed = true
          throw new HubActorIdentityUnavailableError()
        }
        try {
          operator.assertCurrent()
        } catch {
          closed = true
          throw new HubActorIdentityUnavailableError()
        }
        last = at
        return at
      }
      try {
        assertCurrent()
        if (!options.baseUrl || !options.internalToken?.trim())
          throw new HubActorIdentityUnavailableError()
        const response = await fetchImpl(
          new URL('/auth/internal/learning-event-delivery-lifecycle', options.baseUrl),
          {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': options.internalToken,
            },
            body: JSON.stringify(request),
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.timeout(Math.max(1, Math.floor(deadline - assertCurrent()))),
          },
        )
        assertCurrent()
        if (response.status !== 200) throw new HubActorIdentityUnavailableError()
        const frame = LearningEventDeliveryLifecycleSchema.parse(await response.json())
        assertCurrent()
        if (
          canonicalJson(frame.request) !== canonicalJson(request) ||
          frame.snapshotHash !== sha256Hex(canonicalLearningEventDeliveryLifecycle(frame)) ||
          Date.parse(frame.checkedAt) > last
        )
          throw new HubActorIdentityUnavailableError()
        deadline = Math.min(deadline, Date.parse(frame.validUntil))
        assertCurrent()
        const record = frame.records[0]
        const captured =
          subject.kind === 'adult_account' &&
          record?.kind === 'adult_account' &&
          record.accountId === subject.accountId &&
          record.account
            ? {
                subjectKind: 'adult_account',
                subjectId: subject.accountId,
                creatorAccountSnapshotId: subject.accountId,
                subjectCreatedAt: null,
              }
            : subject.kind === 'learner_profile' &&
                record?.kind === 'learner_profile' &&
                record.profileId === subject.profileId &&
                record.profile
              ? {
                  subjectKind: 'learner_profile',
                  subjectId: subject.profileId,
                  creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
                  subjectCreatedAt: record.profile.createdAt,
                }
              : null
        if (!captured) throw new HubActorIdentityDeniedError()
        const target = HubSubjectSnapshotSchema.parse(captured),
          active =
            record?.kind === 'adult_account'
              ? record.account?.active === true
              : record?.profile?.status === 'active' &&
                record.profile.admissionState === 'ready' &&
                record.profile.registrationKind !== 'unproven'
        assertCurrent()
        return Object.freeze({
          subject: target,
          active,
          checkedAt: new Date(started).toISOString(),
          get validUntil() {
            return new Date(deadline).toISOString()
          },
          assertCurrent,
        })
      } catch (error) {
        closed = true
        if (
          error instanceof HubActorIdentityDeniedError ||
          error instanceof HubActorIdentityUnavailableError
        )
          throw error
        throw new HubActorIdentityUnavailableError()
      }
    },
  }
}
