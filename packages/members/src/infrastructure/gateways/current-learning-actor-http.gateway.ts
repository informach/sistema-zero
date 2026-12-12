import { randomUUID } from 'node:crypto'
import {
  type LearningDeliveryActor,
  OWNED_LEARNING_PROFILE_PATH,
} from '@sistemazero/core/learning-identity'
import {
  beginCurrentLearningActor,
  type CurrentLearningActorContext,
} from '@sistemazero/core/learning-identity/current-actor'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'

/** Prepared source. Wire only with the matching current Auth producers and qualified SQL consumers. */
export function createCurrentLearningActorHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  /** Fresh Auth proof for commerce only; child role and learning identity stay unchanged. */
  includeTeamAccess?: true
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): CurrentLearningActorAuthority {
  return {
    async resolve(input: LearningDeliveryActor, signal?: AbortSignal) {
      const capture = beginCurrentLearningActor(
          input,
          options.clock,
          randomUUID(),
          {
            denied: AccessDeniedError,
            unavailable: LearningIdentityUnavailableError,
          },
          undefined,
          { includeTeamAccess: options.includeTeamAccess },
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
              'x-consumer-id': 'members',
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
          const output: unknown = await response.json()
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
          post('study', '/auth/internal/learner-storage', actor.actor),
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
