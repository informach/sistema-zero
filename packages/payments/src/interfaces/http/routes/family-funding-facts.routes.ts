import {
  FAMILY_PAUSE_FUNDING_PATH,
  FamilyPauseFundingRequestSchema,
} from '@sistemazero/core/family-commerce/pause-return'
import { Elysia } from 'elysia'
import { ValidationError } from '../../../domain/shared/errors'
import {
  type FamilyFundingFactsReader,
  FamilyPauseFactsUnavailableError,
} from '../../../domain/subscription-pause/family-funding-facts.port'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import {
  ForbiddenError,
  PayloadTooLargeError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../errors'
import { assertInternalCaller } from '../internal-auth'
import { isOversizeBody } from '../raw-body'

/** Rota privada própria; não reutiliza identidade humana nem a leitura admin de pagamentos. */
export function familyFundingFactsRoutes(deps: {
  auth: AuthDeps
  rateLimiter: RateLimiter
  reader?: FamilyFundingFactsReader
  internalToken?: string
}) {
  return new Elysia({ name: 'family-pause-funding-facts' })
    .onRequest(({ request, set }) => {
      if (new URL(request.url).pathname === FAMILY_PAUSE_FUNDING_PATH)
        set.headers['cache-control'] = 'private, no-store'
    })
    .post(FAMILY_PAUSE_FUNDING_PATH, async ({ request, server, headers, body, set }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      if (!deps.internalToken) throw new UnauthorizedError('Fonte interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (headers['x-payments-funding-source'] !== 'funnel')
        throw new ForbiddenError('Finalidade não autorizada.')
      const limit = await deps.rateLimiter.check(consumer.id)
      if (!limit.allowed) throw new TooManyRequestsError(limit.retryAfterSeconds)
      let humanHeaders = false
      request.headers.forEach((_, key) => {
        if (key === 'authorization' || key.startsWith('x-auth-')) humanHeaders = true
      })
      if (new URL(request.url).search || humanHeaders)
        throw new ValidationError('Cabeçalhos ou consulta fora do contrato.')
      const input = FamilyPauseFundingRequestSchema.safeParse(body)
      if (!input.success) throw new ValidationError('Consulta de financiamento inválida.')
      if (consumer.id !== input.data.consumerId)
        throw new ForbiddenError('Consumidor financeiro divergente.')
      try {
        if (!deps.reader) throw new FamilyPauseFactsUnavailableError()
        return await deps.reader.read(input.data)
      } catch {
        set.status = 503
        return {
          code: 'FAMILY_PAUSE_FACTS_UNAVAILABLE',
          message: 'Não foi possível conferir o financiamento familiar.',
        }
      }
    })
}
