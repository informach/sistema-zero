import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  ParentReportAcceptanceAuthorityRequestSchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { Elysia } from 'elysia'
import type { AuthorizeParentReportAcceptanceService } from '../../../application/parent-report/authorize-parent-report-acceptance.service'
import { ParentReportDeliveryUnavailableError } from '../../../domain/parent-controls/parent-report-delivery.errors'
import { assertInternalCaller } from '../auth'

export function parentReportAcceptanceRoutes(deps: {
  service: Pick<AuthorizeParentReportAcceptanceService, 'execute'> | undefined
  internalToken: string | undefined
}) {
  return new Elysia()
    .onRequest(({ request, set }) => {
      if (
        request.method === 'POST' &&
        new URL(request.url).pathname === PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH
      )
        set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers, request }) => {
      if (!deps.internalToken?.trim()) throw new ParentReportDeliveryUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (
        headers['x-consumer-id'] !== 'messaging' ||
        'authorization' in headers ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Use a finalidade privada da mensageria.')
      if (new URL(request.url).search) throw new UnauthorizedError('Use somente o comando privado.')
    })
    .post(
      PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
      ({ body, request }) => {
        if (new URL(request.url).pathname !== PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH)
          return new Response(null, { status: 404 })
        if (!deps.service) throw new ParentReportDeliveryUnavailableError()
        return deps.service.execute(body)
      },
      { body: ParentReportAcceptanceAuthorityRequestSchema.unwrap() },
    )
}
