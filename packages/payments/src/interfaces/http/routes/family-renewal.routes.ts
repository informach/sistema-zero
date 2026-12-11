import {
  FAMILY_RENEWAL_CANCEL_PATH,
  FAMILY_RENEWAL_FACTS_PATH,
  FamilyRenewalExecutionSchema,
  FamilyRenewalFactsRequestSchema,
} from '@sistemazero/core/commerce/family-renewal'
import { Elysia } from 'elysia'
import type { CancelSubscriptionService } from '../../../application/cancel-subscription/cancel-subscription.service'
import type { FamilyRenewalFactsReader } from '../../../domain/ports/family-renewal-facts.port'
import { ValidationError } from '../../../domain/shared/errors'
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

/** No user JWT or email ownership: only the contract service can present this command. */
export function familyRenewalRoutes(deps: {
  auth: AuthDeps
  internalToken?: string
  rateLimiter: RateLimiter
  reader?: FamilyRenewalFactsReader
  cancel: Pick<CancelSubscriptionService, 'executeForFamily'>
}) {
  return new Elysia({ name: 'family-renewal-contract' })
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (path === FAMILY_RENEWAL_FACTS_PATH || path === FAMILY_RENEWAL_CANCEL_PATH)
        set.headers['cache-control'] = 'private, no-store'
    })
    .derive(async ({ request, server, headers }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
      if (!deps.internalToken) throw new UnauthorizedError('Fonte interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      if (headers['x-payments-renewal-source'] !== 'funnel')
        throw new ForbiddenError('Finalidade não autorizada.')
      const limited = await deps.rateLimiter.check(consumer.id)
      if (!limited.allowed) throw new TooManyRequestsError(limited.retryAfterSeconds)
      let human = false
      request.headers.forEach((_, key) => {
        if (key === 'authorization' || key.startsWith('x-auth-')) human = true
      })
      if (human || new URL(request.url).search)
        throw new ValidationError('Cabeçalhos ou consulta fora do contrato.')
      return { renewalConsumerId: consumer.id }
    })
    .post(FAMILY_RENEWAL_FACTS_PATH, async ({ body, renewalConsumerId, set }) => {
      const input = FamilyRenewalFactsRequestSchema.safeParse(body)
      if (!input.success) throw new ValidationError('Consulta de renovação inválida.')
      if (input.data.consumerId !== renewalConsumerId)
        throw new ForbiddenError('Consumidor financeiro divergente.')
      if (!deps.reader) {
        set.status = 503
        return { code: 'FAMILY_RENEWAL_FACTS_UNAVAILABLE', message: 'Renovação indisponível.' }
      }
      return deps.reader.read(input.data)
    })
    .post(FAMILY_RENEWAL_CANCEL_PATH, ({ body, renewalConsumerId }) => {
      const command = FamilyRenewalExecutionSchema.safeParse(body)
      if (!command.success) throw new ValidationError('Pedido de cancelamento inválido.')
      return deps.cancel.executeForFamily(renewalConsumerId, command.data)
    })
}
