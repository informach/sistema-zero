import { ReserveCreditCommandSchema } from '@sistemazero/core/commerce/family-order'
import { Elysia, t } from 'elysia'
import type { DrizzleCreditApplicationRepository } from '../../../infrastructure/persistence/drizzle/credit-application.repository'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import { PayloadTooLargeError, TooManyRequestsError } from '../errors'
import { isOversizeBody } from '../raw-body'

const UUID = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'

/**
 * Aplicação de crédito do consumidor autenticado (P1-05): reservar, aplicar e liberar, sempre no
 * escopo do próprio consumidor. Nenhuma cobrança externa nem `payment.paid` nasce daqui.
 */
export function creditApplicationsRoutes(deps: {
  auth: AuthDeps
  rateLimiter: RateLimiter
  credits: DrizzleCreditApplicationRepository
  clock: () => Date
}) {
  return new Elysia({ prefix: '/payments/credit-applications' })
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
    .get(
      '/balance',
      async ({ consumer, query }) => ({
        accountId: query.accountId,
        availableCents: await deps.credits.balance(consumer.id, query.accountId),
      }),
      { query: t.Object({ accountId: t.String({ pattern: UUID }) }) },
    )
    .post(
      '/',
      async ({ consumer, body, set }) => {
        const receipt = await deps.credits.reserve(
          consumer.id,
          ReserveCreditCommandSchema.parse(body),
          deps.clock(),
        )
        set.status = 201
        return receipt
      },
      {
        body: t.Object({
          operationId: t.String({ pattern: UUID }),
          accountId: t.String({ pattern: UUID }),
          orderId: t.String({ pattern: UUID }),
          amountCents: t.Integer({ minimum: 1 }),
        }),
      },
    )
    .post(
      '/:id/apply',
      ({ consumer, params }) =>
        deps.credits.transition(consumer.id, params.id, 'applied', deps.clock()),
      { params: t.Object({ id: t.String({ pattern: UUID }) }) },
    )
    .post(
      '/:id/release',
      ({ consumer, params }) =>
        deps.credits.transition(consumer.id, params.id, 'released', deps.clock()),
      { params: t.Object({ id: t.String({ pattern: UUID }) }) },
    )
}
