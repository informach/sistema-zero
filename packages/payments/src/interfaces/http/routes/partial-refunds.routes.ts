import { PartialRefundCommandSchema } from '@sistemazero/core/commerce/family-order'
import { Elysia } from 'elysia'
import type { PartialRefundService } from '../../../application/partial-refund/partial-refund.service'
import { ValidationError } from '../../../domain/shared/errors'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import { PayloadTooLargeError, TooManyRequestsError } from '../errors'
import { isOversizeBody } from '../raw-body'

/**
 * Devolução parcial por componente (proposta Família), no escopo do consumidor autenticado (só o
 * funil pela borda). Repetir a mesma chave consulta a devolução, nunca devolve de novo.
 */
export function partialRefundsRoutes(deps: {
  auth: AuthDeps
  rateLimiter: RateLimiter
  partialRefunds: PartialRefundService
}) {
  return new Elysia({ prefix: '/payments/partial-refunds' })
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
    .post('/', async ({ consumer, body }) => {
      const command = PartialRefundCommandSchema.safeParse(body)
      if (!command.success) throw new ValidationError('Pedido de devolução parcial inválido.')
      return deps.partialRefunds.request(consumer.id, command.data)
    })
}
