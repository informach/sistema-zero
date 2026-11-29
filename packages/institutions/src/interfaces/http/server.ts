import { envelope, ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { InstitutionAdminService } from '../../application/institution-admin.service'
import {
  InstitutionCodeTakenError,
  InstitutionNotFoundError,
  InstitutionValidationError,
} from '../../domain/institution'
import { InvalidInstitutionIdError } from '../../infrastructure/persistence/drizzle/tenant'
import { adminRoutes } from './admin.routes'

export interface HttpDeps {
  logger: Logger
  service: InstitutionAdminService
  requireAdminEnabled?: boolean
  internalToken?: string
  /** Token do `/metrics`. Sem ele, a rota não existe (nunca aberta). */
  metricsToken?: string
  /** Contagem para o `/metrics`. */
  countByStatus?: () => Promise<Record<string, number>>
  /** Teto de corpo no nível do Bun.serve (413 automático). */
  maxRequestBodyBytes?: number
  /** Probe de readiness (select 1). */
  readiness: () => Promise<void>
}

/** Borda HTTP do institutions: tudo chega pelo gateway (JWT e papéis lá; o token interno aqui). */
export function createServer(deps: HttpDeps) {
  const app = new Elysia({
    serve: { maxRequestBodySize: deps.maxRequestBodyBytes ?? 16 * 1024 },
  })
    .onError(({ error, set, code }) => {
      if (code === 'NOT_FOUND') {
        set.status = 404
        return envelope('NOT_FOUND', 'Página não encontrada')
      }
      if (error instanceof InstitutionNotFoundError) {
        set.status = 404
        return envelope('INSTITUTION_NOT_FOUND', error.message)
      }
      if (error instanceof InstitutionCodeTakenError) {
        set.status = 409
        return envelope('INSTITUTION_CODE_TAKEN', error.message)
      }
      if (error instanceof InstitutionValidationError) {
        set.status = 400
        return envelope('INSTITUTION_INVALID', error.message)
      }
      if (error instanceof InvalidInstitutionIdError) {
        set.status = 400
        return envelope('VALIDATION_ERROR', 'Requisição inválida')
      }
      if (error instanceof UnauthorizedError) {
        set.status = 401
        return envelope('UNAUTHORIZED', error.message)
      }
      if (error instanceof ForbiddenError) {
        set.status = 403
        return envelope('FORBIDDEN', error.message)
      }
      if (code === 'VALIDATION' || code === 'PARSE') {
        // Envelope FIXO: nunca ecoar o input recebido nem vazar a forma do schema.
        set.status = 400
        return envelope('VALIDATION_ERROR', 'Requisição inválida')
      }
      if (set.status === 200 || set.status === undefined) set.status = 500
      if (set.status === 500) {
        deps.logger.error('unhandled.error', { error: serializeError(error) })
        return envelope('INTERNAL_ERROR', 'Erro interno')
      }
      return undefined
    })
    .use(
      adminRoutes({
        service: deps.service,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
    .get('/healthz', () => ({ status: 'ok' }))
    .get('/readyz', async ({ set }) => {
      try {
        await deps.readiness()
        return { status: 'ready' }
      } catch {
        set.status = 503
        return { status: 'unavailable' }
      }
    })

  const { metricsToken, countByStatus } = deps
  if (!metricsToken || !countByStatus) return app
  return app.get('/metrics', async ({ headers, set }) => {
    const auth = headers.authorization
    const bearer = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : undefined
    const provided = headers['x-metrics-token'] ?? bearer
    if (!provided || !safeEqual(provided, metricsToken)) {
      set.status = 401
      return envelope('UNAUTHORIZED', 'Token de métricas inválido')
    }
    return { institutionsByStatus: await countByStatus() }
  })
}
