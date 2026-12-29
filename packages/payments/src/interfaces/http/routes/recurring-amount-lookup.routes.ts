import { RecurringAmountCommandSchema } from '@sistemazero/core/commerce/family-order'
import { Elysia } from 'elysia'
import { z } from 'zod'
import { ValidationError } from '../../../domain/shared/errors'
import {
  type RecurringAmountLookupReader,
  RecurringAmountLookupUnavailableError,
  RecurringAmountLookupWindow,
} from '../../../domain/subscription/recurring-amount-lookup'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import { ForbiddenError, PayloadTooLargeError, TooManyRequestsError } from '../errors'
import { getRawBody, isOversizeBody } from '../raw-body'

export function recurringAmountLookupRoutes(deps: {
  auth: AuthDeps
  rateLimiter: RateLimiter
  reader?: RecurringAmountLookupReader
}) {
  const windows = new WeakMap<Request, RecurringAmountLookupWindow>()
  return new Elysia({ prefix: '/payments/subscriptions' })
    .onRequest(({ request, set }) => {
      if (
        request.method === 'POST' &&
        /^\/payments\/subscriptions\/[^/]+\/recurring-amount\/receipt$/.test(
          new URL(request.url).pathname,
        )
      ) {
        windows.set(request, RecurringAmountLookupWindow.capture())
        set.headers['cache-control'] = 'private, no-store'
      }
    })
    .post('/:id/recurring-amount/receipt', async ({ request, server, headers, params, body }) => {
      const window = windows.get(request)
      if (!window) throw new RecurringAmountLookupUnavailableError()
      window.assertCurrent()
      if (isOversizeBody(request) || Buffer.byteLength(getRawBody(request), 'utf8') > 1024)
        throw new PayloadTooLargeError()
      if (new URL(request.url).search) throw new ValidationError('Consulta extra não permitida.')
      if (headers.authorization || Object.keys(headers).some((key) => key.startsWith('x-auth-')))
        throw new ForbiddenError('Use somente a identidade do consumidor.')
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      window.assertCurrent()
      const limit = await deps.rateLimiter.check(consumer.id)
      if (!limit.allowed) throw new TooManyRequestsError(limit.retryAfterSeconds)
      const command = RecurringAmountCommandSchema.safeParse(body)
      if (!command.success || !z.uuid().safeParse(params.id).success)
        throw new ValidationError('Consulta de recibo inválida.')
      if (!deps.reader) throw new RecurringAmountLookupUnavailableError()
      const view = await deps.reader.read(consumer.id, params.id, command.data, window)
      window.assertCurrent()
      return view
    })
}
