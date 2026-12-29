import { canonicalJson } from '@sistemazero/core/creations'
import {
  HubAccessCheckRequestSchema,
  HubAccessCheckScopeSchema,
} from '@sistemazero/core/hub-access'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../domain/identity/hub-actor-identity'
import type { HubAccessSource } from '../../domain/ports/hub-access-source.port'

/** Frame privado e prazo original; não há cache de permissão por conta. */
export function createHubAccessHttpGateway(options: {
  baseUrl?: string
  internalToken?: string
  clock?: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): HubAccessSource {
  const clock = options.clock ?? (() => new Date()),
    fetchImpl = options.fetchImpl ?? fetch
  return {
    async checkAccessForActor(actor, courseRefs, communityRefs, window, communityTargets) {
      const request = HubAccessCheckRequestSchema.parse({
          purpose: 'hub_access_check_v1',
          actor,
          courseRefs: [...new Set(courseRefs)].sort(),
          communityRefs: [...new Set(communityRefs)].sort(),
          ...(communityTargets?.length ? { communityTargets } : {}),
        }),
        started = clock().getTime()
      let deadline = Math.min(
          started + 2000,
          Date.parse(actor.sessionExpiresAt),
          window ? Date.parse(window.validUntil) : Infinity,
        ),
        last = started,
        closed = false
      const assertLease = () => {
        const at = clock().getTime()
        if (
          closed ||
          ![at, started, deadline].every(Number.isFinite) ||
          at < last ||
          at >= deadline
        ) {
          closed = true
          throw new HubActorIdentityUnavailableError()
        }
        last = at
        return at
      }
      const assertCurrent = () => {
        const at = assertLease()
        try {
          window?.assertCurrent()
        } catch {
          closed = true
          throw new HubActorIdentityUnavailableError()
        }
        return at
      }
      try {
        assertCurrent()
        if (!options.baseUrl || !options.internalToken?.trim())
          throw new HubActorIdentityUnavailableError()
        const response = await fetchImpl(
          new URL('/members/internal/hub-access-check', options.baseUrl),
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
        const scope = HubAccessCheckScopeSchema.parse(await response.json())
        assertCurrent()
        if (canonicalJson(scope.request) !== canonicalJson(request))
          throw new HubActorIdentityUnavailableError()
        if (scope.state === 'denied') throw new HubActorIdentityDeniedError()
        if (Date.parse(scope.checkedAt) > last) throw new HubActorIdentityUnavailableError()
        deadline = Math.min(deadline, Date.parse(scope.validUntil))
        assertCurrent()
        // A operação já conserva e verifica a fonte original. O recibo mede apenas seu próprio prazo, evitando um ciclo contexto→grant→contexto.
        return Object.freeze({ scope, assertCurrent: assertLease })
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
