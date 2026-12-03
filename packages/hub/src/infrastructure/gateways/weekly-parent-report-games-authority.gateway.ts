import { awaitWithSignal } from '@sistemazero/core/http'
import { HubSubjectSnapshotSchema } from '@sistemazero/core/hub-moderation-delivery'
import { WeeklyParentReportGamesRequestSchema } from '@sistemazero/core/hub-subject-report/weekly-parent'
import {
  canonicalParentReportGamesAuthorization,
  PARENT_REPORT_GAMES_AUTHORITY_PATH,
  ParentReportGamesAuthorityRequestSchema,
  ParentReportGamesAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery/games'
import { sha256Hex } from '@sistemazero/core/security'
import { staffCanonical } from '@sistemazero/core/staff'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../domain/identity/hub-actor-identity'
import type { WeeklyParentReportGamesAuthority } from '../../domain/ports/weekly-parent-report-games.port'

export function createWeeklyParentReportGamesAuthority(options: {
  baseUrl?: string
  internalToken?: string
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): WeeklyParentReportGamesAuthority {
  return {
    async authorize(input) {
      const request = WeeklyParentReportGamesRequestSchema.parse(input),
        expected = staffCanonical(request),
        started = options.clock().getTime()
      let last = started,
        closed = false,
        deadline = Math.min(started + 2000, Date.parse(request.window.validUntil))
      const assertCurrent = () => {
        const at = options.clock().getTime()
        if (
          closed ||
          !Number.isFinite(started) ||
          !Number.isFinite(at) ||
          at < last ||
          at >= deadline ||
          Date.parse(request.window.checkedAt) > started ||
          staffCanonical(request) !== expected
        ) {
          closed = true
          throw new HubActorIdentityUnavailableError()
        }
        last = at
        return at
      }
      try {
        assertCurrent()
        const token = options.internalToken?.trim()
        if (!options.baseUrl || !token) throw new HubActorIdentityUnavailableError()
        const url = new URL(PARENT_REPORT_GAMES_AUTHORITY_PATH, options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol))
          throw new HubActorIdentityUnavailableError()
        const sourceRequest = ParentReportGamesAuthorityRequestSchema.parse({
            purpose: 'weekly_parent_report_games_authorization_v1',
            operationId: request.operationId,
            scope: request.scope,
            window: request.window,
          }),
          sourceExpected = staffCanonical(sourceRequest),
          signal = AbortSignal.timeout(Math.max(1, Math.floor(deadline - assertCurrent()))),
          response = await awaitWithSignal(
            () =>
              (options.fetchImpl ?? fetch)(url, {
                method: 'POST',
                headers: {
                  'content-type': 'application/json',
                  'x-internal-token': token,
                  'x-consumer-id': 'hub-parent-report',
                },
                body: JSON.stringify(sourceRequest),
                cache: 'no-store',
                redirect: 'error',
                signal,
              }),
            signal,
          )
        assertCurrent()
        if (response.status !== 200) throw new HubActorIdentityUnavailableError()
        const frame = ParentReportGamesAuthorizationSchema.parse(
          await awaitWithSignal(() => response.json(), signal),
        )
        assertCurrent()
        if (
          staffCanonical(frame.request) !== sourceExpected ||
          frame.snapshotHash !== sha256Hex(canonicalParentReportGamesAuthorization(frame))
        )
          throw new HubActorIdentityUnavailableError()
        deadline = Math.min(deadline, Date.parse(frame.validUntil))
        assertCurrent()
        if (frame.result.state !== 'authorized') throw new HubActorIdentityDeniedError()
        const subjects = Object.freeze(
          frame.result.scope.children.map((child) =>
            HubSubjectSnapshotSchema.parse({
              subjectKind: 'learner_profile',
              subjectId: child.identity.profileId,
              creatorAccountSnapshotId: child.identity.creatorAccountSnapshotId,
              subjectCreatedAt: child.generationCreatedAt,
            }),
          ),
        )
        assertCurrent()
        return Object.freeze({
          request,
          guardianId: frame.result.scope.guardian.accountId,
          subjects,
          checkedAt: new Date(started).toISOString(),
          get validUntil() {
            assertCurrent()
            return new Date(deadline).toISOString()
          },
          assertCurrent,
        })
      } catch (error) {
        closed = true
        if (error instanceof HubActorIdentityDeniedError) throw error
        throw new HubActorIdentityUnavailableError()
      }
    },
  }
}
