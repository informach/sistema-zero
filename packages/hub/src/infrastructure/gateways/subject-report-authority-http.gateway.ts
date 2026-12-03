import { canonicalJson } from '@sistemazero/core/creations'
import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { HubSubjectSnapshotSchema } from '@sistemazero/core/hub-moderation-delivery'
import { HubSubjectReportRequestSchema } from '@sistemazero/core/hub-subject-report'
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
import {
  requireHubGeneralModerator,
  requireHubGeneralStaff,
  sameHubSubject,
} from '../../domain/identity/hub-general-context'
import type { HubActorIdentitySource } from '../../domain/ports/hub-actor-identity-source.port'
import type { HubSubjectReportAuthority } from '../../domain/ports/subject-report-repository.port'

/** Current Auth reads are clipped by the original Members purpose, never renewed at this hop. */
export function createHubSubjectReportAuthority(options: {
  actors: HubActorIdentitySource
  baseUrl?: string
  internalToken?: string
  clock?: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): HubSubjectReportAuthority {
  const clock = options.clock ?? (() => new Date()),
    doFetch = options.fetchImpl ?? fetch
  return {
    async authorize(input) {
      const request = HubSubjectReportRequestSchema.parse(input),
        hash = sha256Hex(canonicalJson(request))
      const started = clock().getTime()
      let last = started,
        deadline = Math.min(started + 2000, Date.parse(request.window.validUntil)),
        closed = false
      const checks: Array<() => number> = []
      const assertCurrent = () => {
        const at = clock().getTime()
        if (
          closed ||
          !Number.isFinite(at) ||
          at < last ||
          at >= deadline ||
          Date.parse(request.window.checkedAt) > started ||
          sha256Hex(canonicalJson(request)) !== hash
        ) {
          closed = true
          throw new HubActorIdentityUnavailableError()
        }
        try {
          for (const check of checks) check()
        } catch (error) {
          closed = true
          throw error
        }
        last = at
        return at
      }
      const read = async (path: string, body: unknown) => {
        assertCurrent()
        if (!options.baseUrl || !options.internalToken?.trim())
          throw new HubActorIdentityUnavailableError()
        const response = await doFetch(new URL(path, options.baseUrl), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(body),
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(Math.max(1, Math.floor(deadline - assertCurrent()))),
        })
        assertCurrent()
        if (response.status !== 200) throw new HubActorIdentityUnavailableError()
        const result: unknown = await response.json()
        assertCurrent()
        return result
      }
      try {
        assertCurrent()
        if (request.purpose !== 'guardian_read_progress') {
          const resolved = await options.actors.resolve({
            kind: 'adult_account',
            accountId: request.actor.userId,
            sessionId: request.actor.sessionId,
            sessionExpiresAt: request.actor.jwtExpiresAt,
          })
          const operator =
            request.purpose === 'admin_inspection'
              ? requireHubGeneralModerator(resolved)
              : requireHubGeneralStaff(resolved)
          assertCurrent()
          if (
            operator.currentUserVersion !== request.operator.userVersion ||
            operator.currentRole !== request.operator.role
          )
            throw new HubActorIdentityDeniedError()
          deadline = Math.min(deadline, Date.parse(operator.validUntil))
          checks.push(operator.assertCurrent)
        } else {
          const expected = GuardianAuthorizationRequestSchema.parse({
            actor: request.guardian.actor,
            profileId: request.subject.subjectId,
            permission: 'read_progress',
          })
          const decision = GuardianAuthorizationDecisionSchema.parse(
            await read('/auth/internal/guardian-authorization', expected),
          )
          if (
            canonicalJson(decision.actor) !== canonicalJson(expected.actor) ||
            decision.profileId !== expected.profileId ||
            decision.permission !== expected.permission
          )
            throw new HubActorIdentityUnavailableError()
          if (
            !decision.allowed ||
            decision.authorizationVersion !== request.guardian.authorizationVersion
          )
            throw new HubActorIdentityDeniedError()
          if (Date.parse(decision.validUntil) > assertCurrent() + 2000)
            throw new HubActorIdentityUnavailableError()
          deadline = Math.min(deadline, Date.parse(decision.validUntil))
        }
        assertCurrent()
        const subject = request.subject
        const lifecycleRequest = LearningEventDeliveryLifecycleRequestSchema.parse({
          purpose: 'learning_event_delivery_lifecycle',
          operationId: request.operationId,
          subjects: [
            subject.subjectKind === 'adult_account'
              ? { kind: 'adult_account', accountId: subject.subjectId }
              : { kind: 'learner_profile', profileId: subject.subjectId },
          ],
        })
        const lifecycle = LearningEventDeliveryLifecycleSchema.parse(
          await read('/auth/internal/learning-event-delivery-lifecycle', lifecycleRequest),
        )
        if (
          canonicalJson(lifecycle.request) !== canonicalJson(lifecycleRequest) ||
          lifecycle.snapshotHash !==
            sha256Hex(canonicalLearningEventDeliveryLifecycle(lifecycle)) ||
          Date.parse(lifecycle.checkedAt) > assertCurrent()
        )
          throw new HubActorIdentityUnavailableError()
        deadline = Math.min(deadline, Date.parse(lifecycle.validUntil))
        const record = lifecycle.records[0]
        if (
          request.purpose === 'guardian_read_progress' &&
          (record?.kind !== 'learner_profile' || record.profile?.status !== 'active')
        )
          throw new HubActorIdentityDeniedError()
        const factual =
          record?.kind === 'adult_account' && record.account
            ? {
                subjectKind: record.kind,
                subjectId: record.accountId,
                creatorAccountSnapshotId: record.accountId,
                subjectCreatedAt: null,
              }
            : record?.kind === 'learner_profile' && record.profile
              ? {
                  subjectKind: record.kind,
                  subjectId: record.profileId,
                  creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
                  subjectCreatedAt: record.profile.createdAt,
                }
              : null
        if (!factual || !sameHubSubject(HubSubjectSnapshotSchema.parse(factual), subject))
          throw new HubActorIdentityDeniedError()
        assertCurrent()
        return Object.freeze({
          request,
          subject,
          authorizerAccountId:
            request.purpose !== 'guardian_read_progress'
              ? request.actor.userId
              : request.guardian.actor.userId,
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
