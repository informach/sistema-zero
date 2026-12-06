import { RecurringAmountCommandSchema } from '@sistemazero/core/commerce/family-order'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { RecurringAmountService } from '../../../application/subscription/recurring-amount.service'
import { ValidationError } from '../../../domain/shared/errors'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import { PayloadTooLargeError, TooManyRequestsError } from '../errors'
import { isOversizeBody } from '../raw-body'

/**
 * Valor das próximas cobranças da base mensal (proposta Família: a extra entra na mensalidade e
 * sai dela), no escopo do consumidor autenticado (só o funil pela borda). Repetir a mesma chave
 * confere a mudança, nunca cria outra.
 */
export function recurringAmountRoutes(deps: {
  auth: AuthDeps
  rateLimiter: RateLimiter
  recurringAmounts: RecurringAmountService
}) {
  return new Elysia({ prefix: '/payments/subscriptions' })
    .derive(async ({ request, server, headers }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      const limit = await deps.rateLimiter.check(consumer.id)
      if (!limit.allowed) throw new TooManyRequestsError(limit.retryAfterSeconds)
      return { consumer }
    })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('/:id/recurring-amount', async ({ consumer, params, body }) => {
      const command = RecurringAmountCommandSchema.safeParse(body)
      if (!command.success || !z.uuid().safeParse(params.id).success)
        throw new ValidationError('Pedido de valor recorrente inválido.')
      return deps.recurringAmounts.request(consumer.id, params.id, command.data)
    })
}
