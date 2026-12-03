import { randomUUID } from 'node:crypto'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import {
  beginHubActorIdentity,
  type HubActorIdentityContext,
} from '../../domain/identity/hub-actor-identity'
import type { HubActorIdentitySource } from '../../domain/ports/hub-actor-identity-source.port'

/** Prepared source. Wire only with the matching current Auth producers and qualified SQL consumers. */
export function createHubActorIdentityHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): HubActorIdentitySource {
  return {
    async resolve(input: LearningDeliveryActor) {
      const capture = beginHubActorIdentity(input, options.clock, randomUUID()),
        actor = capture.actor
      const aborted = new AbortController()
      const post = async (
        kind: 'session' | 'study' | 'origin' | 'lifecycle',
        path: string,
        body: unknown,
      ): Promise<unknown> => {
        try {
          capture.assertCurrent()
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
            },
            body: JSON.stringify(body),
            signal: AbortSignal.any([aborted.signal, AbortSignal.timeout(capture.remainingMs)]),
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
      const read = async (): Promise<HubActorIdentityContext> => {
        capture.assertCurrent()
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
