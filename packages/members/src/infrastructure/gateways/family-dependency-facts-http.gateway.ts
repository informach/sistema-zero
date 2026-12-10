import { createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  FAMILY_DEPENDENCY_FACTS_PATH,
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencyFactsReader } from '../../domain/ports/family-dependency-facts.port'
import { canonicalJson } from '../../domain/shared/stable-json'

/** Uma chamada em lote dentro do prazo original; sem cache, retry ou redirecionamento. */
export function createFamilyDependencyFactsHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): FamilyDependencyFactsReader {
  return {
    async read(input, callerSignal) {
      try {
        const request = FamilyDependencyFactsRequestSchema.parse(input)
        const window = createAuthorityWindow({
          clock: options.clock,
          parent: request.window,
          unavailable: () => new FamilyDependencyUnavailableError(),
        })
        const current = () => {
          callerSignal?.throwIfAborted()
          return window.current().getTime()
        }
        current()
        if (!options.baseUrl?.trim() || !options.internalToken?.trim())
          throw new FamilyDependencyUnavailableError()
        const url = new URL(FAMILY_DEPENDENCY_FACTS_PATH, options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
          throw new FamilyDependencyUnavailableError()
        const timeout = AbortSignal.timeout(window.remainingMs())
        const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
            'x-consumer-id': 'members',
          },
          body: JSON.stringify(request),
          signal,
        })
        current()
        if (response.status !== 200) throw new FamilyDependencyUnavailableError()
        const frame = FamilyDependencyFactsSchema.parse(
          await readJsonBodyWithLimit(response, 64 * 1024, signal),
        )
        if (canonicalJson(frame.request) !== canonicalJson(request))
          throw new FamilyDependencyUnavailableError()
        window.narrow(frame.validUntil)
        current()
        return frame
      } catch {
        throw new FamilyDependencyUnavailableError()
      }
    },
  }
}
