import { HubSubjectReportRequestSchema } from '@sistemazero/core/hub-subject-report'
import { Elysia } from 'elysia'
import type { HubSubjectReportService } from '../../../application/reports/subject-report.service'
import { getRawBody } from '../raw-body'
import { assertWebhookSignature } from '../webhook-auth'

/** Private Members transport. Token admission is followed by current per-subject Auth authority. */
export function subjectReportRoutes(deps: {
  service: Pick<HubSubjectReportService, 'read'>
  webhookSecret: string
  toleranceSeconds: number
}) {
  return new Elysia()
    .onBeforeHandle(({ request, headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      assertWebhookSignature({
        secret: deps.webhookSecret,
        method: request.method,
        path: new URL(request.url).pathname,
        rawBody: getRawBody(request),
        deliveryId: headers['x-delivery-id'],
        signatureHeader: headers['x-signature'],
        toleranceSeconds: deps.toleranceSeconds,
      })
    })
    .post('/hub/internal/subject-report', ({ body }) => deps.service.read(body), {
      body: HubSubjectReportRequestSchema.unwrap(),
    })
}
