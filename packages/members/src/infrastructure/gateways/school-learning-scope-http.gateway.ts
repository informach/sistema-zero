import { canonicalJson } from '@sistemazero/core/creations'
import {
  SchoolLearningScopeRequestSchema,
  SchoolLearningScopeSchema,
} from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { SchoolLearningScopeAuthority } from '../../domain/ports/school-learning-scope-authority.port'

/** No cache, redirects or lease renewal. Only private Auth supplies these facts. */
export function createSchoolLearningScopeHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
  clock?: () => Date
}): SchoolLearningScopeAuthority {
  const send = options.fetchImpl ?? fetch,
    clock = options.clock ?? (() => new Date())
  return {
    async read(input) {
      const request = SchoolLearningScopeRequestSchema.parse(input),
        started = clock().getTime()
      if (!options.baseUrl?.trim() || !options.internalToken?.trim() || !Number.isFinite(started))
        throw new LearningIdentityUnavailableError()
      try {
        const url = new URL('/auth/internal/school-learning-scope', options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol))
          throw new LearningIdentityUnavailableError()
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(2000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const scope = SchoolLearningScopeSchema.parse(await response.json()),
          now = clock().getTime()
        if (
          !Number.isFinite(now) ||
          now < started ||
          now >= started + 2000 ||
          canonicalJson(scope.request) !== canonicalJson(request)
        )
          throw new LearningIdentityUnavailableError()
        if (scope.state === 'denied') return scope
        if (Date.parse(scope.checkedAt) > now || now >= Date.parse(scope.validUntil))
          throw new LearningIdentityUnavailableError()
        return SchoolLearningScopeSchema.parse({
          ...scope,
          validUntil: new Date(
            Math.min(started + 2000, Date.parse(scope.validUntil)),
          ).toISOString(),
        })
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
