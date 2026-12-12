import type { DomainError } from '../errors'
import { readJsonBodyWithLimit } from '../http'
import {
  beginCurrentLearningActor,
  type CurrentLearningActorContext,
  type CurrentLearningActorRequirements,
} from './current-actor'
import type { LearningDeliveryActor } from './delivery-actor'
import { OWNED_LEARNING_PROFILE_PATH } from './owned-profile'

export type CurrentLearningActorHttpOptions = {
  baseUrl: string | undefined
  internalToken: string | undefined
  consumerId: 'members' | 'hub'
  clock: () => Date
  includeTeamAccess?: true
  includeAdultSelf?: true
  includeFamilyMembership?: true
  errors?: { denied: new () => DomainError; unavailable: new () => DomainError }
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}

/** One original physical actor window for all private Auth sources and parallel reads. */
export function createCurrentLearningActorHttpSource(options: CurrentLearningActorHttpOptions) {
  return {
    async resolve(
      input: LearningDeliveryActor,
      signal?: AbortSignal,
      requirements?: CurrentLearningActorRequirements,
    ) {
      const includeFamilyMembership =
        options.includeFamilyMembership === true || requirements?.includeFamilyMembership === true
      const capture = beginCurrentLearningActor(
          input,
          options.clock,
          crypto.randomUUID(),
          options.errors,
          undefined,
          {
            includeTeamAccess: options.includeTeamAccess,
            ...(includeFamilyMembership ? { includeFamilyMembership: true } : {}),
          },
        ),
        actor = capture.actor
      const aborted = new AbortController()
      const post = async (
        kind: 'session' | 'study' | 'origin' | 'ownership' | 'lifecycle',
        path: string,
        body: unknown,
      ): Promise<unknown> => {
        try {
          capture.assertCurrent()
          if (signal?.aborted) return capture.failUnavailable()
          if (!options.baseUrl?.trim() || !options.internalToken?.trim())
            return capture.failUnavailable()
          const url = new URL(path, options.baseUrl)
          if (!['http:', 'https:'].includes(url.protocol)) return capture.failUnavailable()
          const response = await (options.fetchImpl ?? fetch)(url, {
            method: 'POST',
            cache: 'no-store',
            redirect: 'error',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': options.internalToken,
              'x-consumer-id': options.consumerId,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.any([
              aborted.signal,
              AbortSignal.timeout(capture.remainingMs),
              ...(signal ? [signal] : []),
            ]),
          })
          capture.assertCurrent()
          if (response.status !== 200) return capture.failUnavailable()
          const output: unknown = await readJsonBodyWithLimit(
            response,
            64 * 1024,
            AbortSignal.any([
              aborted.signal,
              AbortSignal.timeout(capture.remainingMs),
              ...(signal ? [signal] : []),
            ]),
          )
          capture.assertCurrent()
          return capture.observe(kind, output)
        } catch {
          aborted.abort()
          return capture.failUnavailable()
        }
      }
      const read = async (): Promise<CurrentLearningActorContext> => {
        capture.assertCurrent()
        if (actor.kind === 'owned_learner_profile') {
          const [ownership, lifecycle] = await Promise.all([
            post('ownership', OWNED_LEARNING_PROFILE_PATH, {
              purpose: 'own_learning_profile',
              ...(includeFamilyMembership ? { includeFamilyMembership: true } : {}),
              actor: {
                userId: actor.accountId,
                profileId: actor.profileId,
                sessionId: actor.sessionId,
              },
            }),
            post(
              'lifecycle',
              '/auth/internal/learning-event-delivery-lifecycle',
              capture.lifecycleRequest,
            ),
          ])
          return capture.accept({ kind: 'owned_learner_profile', ownership, lifecycle }, read)
        }
        if (actor.kind === 'adult_account') {
          const [session, lifecycle] = await Promise.all([
            post('session', '/auth/internal/own-regular-session', {
              purpose: 'own_regular_session',
              ...(includeFamilyMembership ? { includeFamilyMembership: true } : {}),
              actor: { userId: actor.accountId, sessionId: actor.sessionId },
            }),
            post(
              'lifecycle',
              '/auth/internal/learning-event-delivery-lifecycle',
              capture.lifecycleRequest,
            ),
          ])
          return capture.accept({ kind: 'adult_account', session, lifecycle }, read)
        }
        const [study, origin, lifecycle] = await Promise.all([
          post('study', '/auth/internal/learner-storage', {
            ...actor.actor,
            ...(options.includeAdultSelf ? { includeAdultSelf: true } : {}),
          }),
          post('origin', '/auth/internal/learner-legacy-access-origin-v2', {
            purpose: 'learner_legacy_access_origin_v2',
            actor: actor.actor,
            ...(options.includeTeamAccess ? { includeTeamAccess: true } : {}),
          }),
          post(
            'lifecycle',
            '/auth/internal/learning-event-delivery-lifecycle',
            capture.lifecycleRequest,
          ),
        ])
        return capture.accept({ kind: 'learner_profile', study, origin, lifecycle }, read)
      }
      return read()
    },
  }
}
