import { UnauthorizedError } from '@sistemazero/core/http'
import {
  WEEKLY_PARENT_REPORT_GAMES_PATH,
  WeeklyParentReportGamesRequestSchema,
} from '@sistemazero/core/hub-subject-report/weekly-parent'
import { Elysia } from 'elysia'
import type { WeeklyParentReportGamesService } from '../../../application/reports/weekly-parent-report-games.service'
import { getRawBody } from '../raw-body'
import { assertWebhookSignature } from '../webhook-auth'

export function weeklyParentReportGamesRoutes(deps: {
  service: Pick<WeeklyParentReportGamesService, 'read'>
  parentReportHmacSecret: string | undefined
  toleranceSeconds: number
}) {
  return new Elysia({ strictPath: true })
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (
        path === WEEKLY_PARENT_REPORT_GAMES_PATH ||
        path === `${WEEKLY_PARENT_REPORT_GAMES_PATH}/`
      )
        set.headers['cache-control'] = 'private, no-store'
      if (path === `${WEEKLY_PARENT_REPORT_GAMES_PATH}/`)
        return new Response(null, {
          status: 404,
          headers: { 'cache-control': 'private, no-store' },
        })
    })
    .post(
      WEEKLY_PARENT_REPORT_GAMES_PATH,
      ({ body, request, headers }) => {
        if (
          !deps.parentReportHmacSecret?.trim() ||
          request.headers.has('authorization') ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-')) ||
          headers['x-consumer-id'] !== 'members' ||
          new URL(request.url).search
        )
          throw new UnauthorizedError('Origem do relatório semanal inválida.')
        assertWebhookSignature({
          secret: deps.parentReportHmacSecret,
          method: request.method,
          path: new URL(request.url).pathname,
          rawBody: getRawBody(request),
          deliveryId: headers['x-delivery-id'],
          signatureHeader: headers['x-signature'],
          toleranceSeconds: deps.toleranceSeconds,
        })
        return deps.service.read(body)
      },
      { body: WeeklyParentReportGamesRequestSchema.unwrap() },
    )
}
