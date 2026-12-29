import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PARENT_REPORT_GAMES_AUTHORITY_PATH,
  ParentReportGamesAuthorityRequestSchema,
} from '@sistemazero/core/parent-report-delivery/games'
import { Elysia } from 'elysia'
import type { ParentReportGamesService } from '../../../application/internal/parent-report-games.service'
import { requireInternalFactSource } from '../internal-auth'

/** Exclusiva do produtor Hub. Não altera a admissão das rotas existentes para Members. */
export function parentReportGamesRoutes(deps: {
  service: Pick<ParentReportGamesService, 'authorize'>
  internalToken: string | undefined
}) {
  return new Elysia({ strictPath: true })
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (
        path === PARENT_REPORT_GAMES_AUTHORITY_PATH ||
        path === `${PARENT_REPORT_GAMES_AUTHORITY_PATH}/`
      )
        set.headers['cache-control'] = 'private, no-store'
      if (path === `${PARENT_REPORT_GAMES_AUTHORITY_PATH}/`)
        return new Response(null, {
          status: 404,
          headers: { 'cache-control': 'private, no-store' },
        })
    })
    .post(
      PARENT_REPORT_GAMES_AUTHORITY_PATH,
      ({ body, headers, request }) => {
        requireInternalFactSource(headers, deps.internalToken)
        if (
          headers['x-consumer-id'] !== 'hub-parent-report' ||
          request.headers.has('authorization') ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-')) ||
          new URL(request.url).search
        )
          throw new UnauthorizedError('Origem do relatório semanal inválida.')
        return deps.service.authorize(body)
      },
      { body: ParentReportGamesAuthorityRequestSchema.unwrap() },
    )
}
