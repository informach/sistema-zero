import {
  canonicalRankingCohortFacts,
  RANKING_COHORT_FACTS_PATH,
  RankingCohortFactsRequestSchema,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { sha256Hex } from '@sistemazero/core/security'
import type { RankingCohortFactsAuthority } from '../../domain/ports/ranking-cohort-facts.port'
import { canonicalJson } from '../../domain/shared/stable-json'

/** Fonte dedicada, sem sessão humana, cache, redirects ou uma janela nova por batch. */
export function createRankingCohortFactsHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): RankingCohortFactsAuthority {
  return {
    async read(input, window) {
      try {
        window.assertCurrent()
        const request = RankingCohortFactsRequestSchema.parse(input)
        if (
          !options.baseUrl?.trim() ||
          !options.internalToken?.trim() ||
          request.operationId !== window.operationId ||
          request.window.checkedAt !== window.checkedAt ||
          Date.parse(request.window.validUntil) > Date.parse(window.validUntil)
        )
          return window.fail()
        const url = new URL(RANKING_COHORT_FACTS_PATH, options.baseUrl)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
          return window.fail()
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
          signal: AbortSignal.timeout(window.remainingMs),
        })
        const at = window.assertCurrent()
        if (response.status !== 200) return window.fail()
        const frame = RankingCohortFactsSchema.parse(await response.json())
        window.assertCurrent()
        if (
          canonicalJson(frame.request) !== canonicalJson(request) ||
          Date.parse(frame.checkedAt) > at ||
          frame.snapshotHash !== sha256Hex(canonicalRankingCohortFacts(frame))
        )
          return window.fail()
        window.narrow(frame.validUntil)
        return frame
      } catch {
        return window.fail()
      }
    },
  }
}
