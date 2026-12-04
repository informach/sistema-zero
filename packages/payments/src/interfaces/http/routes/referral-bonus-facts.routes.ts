import {
  REFERRAL_BONUS_FACTS_PATH,
  ReferralBonusFactsRequestSchema,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { Elysia } from 'elysia'
import type { ReferralBonusFactsReader } from '../../../domain/ports/referral-bonus-facts.port'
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

export function referralBonusFactsRoutes(deps: {
  auth: AuthDeps
  internalToken?: string
  rateLimiter: RateLimiter
  reader?: ReferralBonusFactsReader
}) {
  return new Elysia({ name: 'referral-bonus-facts' })
    .onRequest(({ request, set }) => {
      if (new URL(request.url).pathname === REFERRAL_BONUS_FACTS_PATH)
        set.headers['cache-control'] = 'private, no-store'
    })
    .post(REFERRAL_BONUS_FACTS_PATH, async ({ request, server, headers, body, set }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
      if (!deps.internalToken) throw new UnauthorizedError('Fonte interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      if (consumer.id !== 'referrals') throw new ForbiddenError('Finalidade não autorizada.')
      const limit = await deps.rateLimiter.check(consumer.id)
      if (!limit.allowed) throw new TooManyRequestsError(limit.retryAfterSeconds)
      let human = false
      request.headers.forEach((_, key) => {
        if (key === 'authorization' || key.startsWith('x-auth-')) human = true
      })
      const input = ReferralBonusFactsRequestSchema.safeParse(body)
      if (human || new URL(request.url).search || !input.success)
        throw new ValidationError('Consulta de bônus inválida.')
      try {
        if (!deps.reader) throw new Error('Fonte não configurada.')
        return await deps.reader.read(input.data)
      } catch {
        set.status = 503
        return {
          code: 'REFERRAL_BONUS_FACTS_UNAVAILABLE',
          message: 'Fatos de bônus indisponíveis.',
        }
      }
    })
}
