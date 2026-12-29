import { UnauthorizedError } from '@sistemazero/core/http'
import {
  ParentReportAuthorizationRequestSchema,
  ParentReportCandidatesQuerySchema,
} from '@sistemazero/core/parent-report-delivery'
import { Elysia } from 'elysia'
import type { ParentReportDeliveryService } from '../../../application/internal/parent-report-delivery.service'
import { requireInternalFactSource } from '../internal-auth'

export function parentReportDeliveryRoutes(deps: {
  service: ParentReportDeliveryService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (
        request.method === 'POST' &&
        (path === '/auth/internal/parent-report-candidates' ||
          path === '/auth/internal/parent-report-authorization')
      )
        set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      requireInternalFactSource(headers, deps.internalToken)
      if (headers['x-consumer-id'] !== 'members')
        throw new UnauthorizedError('Consumidor interno inválido.')
    })
    .post('/auth/internal/parent-report-candidates', ({ body }) => deps.service.candidates(body), {
      body: ParentReportCandidatesQuerySchema,
    })
    .post(
      '/auth/internal/parent-report-authorization',
      ({ body }) => deps.service.authorize(body),
      {
        body: ParentReportAuthorizationRequestSchema.unwrap(),
      },
    )
}
