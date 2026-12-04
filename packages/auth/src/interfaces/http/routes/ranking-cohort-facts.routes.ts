import { UnauthorizedError } from '@sistemazero/core/http'
import {
  RANKING_COHORT_FACTS_PATH,
  RankingCohortFactsRequestSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { Elysia } from 'elysia'
import type { ReadRankingCohortFactsService } from '../../../application/internal/read-ranking-cohort-facts.service'
import { requireInternalFactSource } from '../internal-auth'

/** Apenas o produtor Members; não aceita principal humano ou contexto de navegador. */
export function rankingCohortFactsRoutes(deps: {
  service: Pick<ReadRankingCohortFactsService, 'execute'>
  internalToken: string | undefined
}) {
  return new Elysia({ strictPath: true })
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (path === RANKING_COHORT_FACTS_PATH || path === `${RANKING_COHORT_FACTS_PATH}/`)
        set.headers['cache-control'] = 'private, no-store'
      if (path === `${RANKING_COHORT_FACTS_PATH}/`)
        return new Response(null, {
          status: 404,
          headers: { 'cache-control': 'private, no-store' },
        })
    })
    .post(
      RANKING_COHORT_FACTS_PATH,
      ({ body, headers, request }) => {
        requireInternalFactSource(headers, deps.internalToken)
        if (
          headers['x-consumer-id'] !== 'members' ||
          request.headers.has('authorization') ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-')) ||
          new URL(request.url).search
        )
          throw new UnauthorizedError('Origem da seleção factual inválida.')
        return deps.service.execute(body)
      },
      { body: RankingCohortFactsRequestSchema.unwrap() },
    )
}
