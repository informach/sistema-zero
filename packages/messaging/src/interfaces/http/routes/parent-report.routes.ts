import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PARENT_REPORT_ACCEPT_PATH,
  PARENT_REPORT_STATUS_PATH,
  ParentReportAcceptRequestSchema,
  ParentReportIntentLocatorSchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { Elysia } from 'elysia'
import type { AcceptParentReportService } from '../../../application/parent-report/accept-parent-report.service'
import { ParentReportAcceptanceUnavailableError } from '../../../domain/parent-report/errors'
import { ValidationError } from '../../../domain/shared/errors'
import { requireInternalToken } from '../auth'

const privatePaths: ReadonlySet<string> = new Set([
  PARENT_REPORT_ACCEPT_PATH,
  PARENT_REPORT_STATUS_PATH,
])

export function parentReportRoutes(deps: {
  service: AcceptParentReportService | undefined
  internalToken: string | undefined
}) {
  const authorized = (headers: Record<string, string | undefined>) => {
    if (!deps.internalToken) throw new UnauthorizedError('Configuração de autenticação necessária.')
    requireInternalToken(headers, deps.internalToken)
    if (
      headers.authorization !== undefined ||
      Object.keys(headers).some((name) => name.startsWith('x-auth-'))
    )
      throw new UnauthorizedError('Cabeçalhos de sessão não pertencem a esta origem.')
    if (headers['x-consumer-id'] !== 'members')
      throw new UnauthorizedError('Consumidor interno inválido.')
    return deps.service
  }
  return new Elysia({ strictPath: true })
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (privatePaths.has(path)) set.headers['cache-control'] = 'private, no-store'
      else if (privatePaths.has(path.replace(/\/+$/, ''))) {
        // O servidor pai pode registrar aliases com barra final; esta borda só aceita os paths canônicos.
        set.status = 404
        return { error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' } }
      }
    })
    .onTransform(({ request, headers }) => {
      const url = new URL(request.url)
      if (!privatePaths.has(url.pathname)) return
      authorized(headers)
      if (url.search) throw new ValidationError('Esta operação não aceita query.')
    })
    .post(
      PARENT_REPORT_ACCEPT_PATH,
      async ({ body, headers, set }) => {
        const service = authorized(headers)
        if (!service) throw new ParentReportAcceptanceUnavailableError()
        const result = await service.execute(body)
        set.status = 202
        return result
      },
      { body: ParentReportAcceptRequestSchema.unwrap() },
    )
    .post(
      PARENT_REPORT_STATUS_PATH,
      ({ body, headers }) => {
        const service = authorized(headers)
        if (!service) throw new ParentReportAcceptanceUnavailableError()
        return service.status(body)
      },
      { body: ParentReportIntentLocatorSchema },
    )
}
