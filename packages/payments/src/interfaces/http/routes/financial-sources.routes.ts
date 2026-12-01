import {
  FinancialSourceLookupRequestSchema,
  FinancialSourceObservationSchema,
  FinancialSourceReferenceSchema,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { Elysia, t } from 'elysia'
import type { FinancialSourceReader } from '../../../domain/ports/financial-source-reader.port'
import { ValidationError } from '../../../domain/shared/errors'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import { PayloadTooLargeError, TooManyRequestsError, UnauthorizedError } from '../errors'
import { assertInternalCaller } from '../internal-auth'
import { isOversizeBody } from '../raw-body'

export function financialSourcesRoutes(deps: {
  auth: AuthDeps
  internalToken?: string
  reader?: FinancialSourceReader
  rateLimiter: RateLimiter
}) {
  return new Elysia({ prefix: '/payments/internal/entitlement-sources' })
    .derive(async ({ request, server, headers, set }) => {
      set.headers['cache-control'] = 'no-store'
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
      // Unlike legacy internal reads, this authority has no token-less dev mode.
      if (!deps.internalToken)
        throw new UnauthorizedError('Autoridade financeira interna não configurada')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      const limit = await deps.rateLimiter.check(consumer.id)
      if (!limit.allowed) throw new TooManyRequestsError(limit.retryAfterSeconds)
      return { consumer }
    })
    .post(
      '/current',
      async ({ consumer, body, set }) => {
        const parsed = FinancialSourceLookupRequestSchema.safeParse(body)
        if (!parsed.success) throw new ValidationError('Fonte financeira inválida')
        if (!deps.reader) {
          set.status = 503
          return {
            code: 'FINANCIAL_SOURCE_UNAVAILABLE',
            message: 'Conferência financeira indisponível.',
          }
        }
        const observation = FinancialSourceObservationSchema.parse({
          version: 1,
          ...(await deps.reader.observe(parsed.data.source, consumer.id)),
        })
        set.headers[PAYMENTS_SOURCE_CONSUMER_HEADER] = consumer.id
        return observation
      },
      { body: t.Unknown() },
    )
    .post(
      '/observe',
      async ({ consumer, body, set }) => {
        set.headers['cache-control'] = 'no-store'
        const parsed = FinancialSourceReferenceSchema.safeParse(body)
        if (!parsed.success) throw new ValidationError('Referência financeira inválida')
        if (!deps.reader) {
          set.status = 503
          return {
            code: 'FINANCIAL_SOURCE_UNAVAILABLE',
            message: 'Conferência financeira indisponível.',
          }
        }
        const observation = await deps.reader.resolveCurrent(parsed.data, consumer.id)
        set.headers[PAYMENTS_SOURCE_CONSUMER_HEADER] = consumer.id
        return observation
      },
      { body: t.Unknown() },
    )
}
