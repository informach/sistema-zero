import 'server-only'
import { createLogger } from '@sistemazero/core/logging'
import { gatewayFetch } from './gateway'
import { createGuardianReviewAdminHandlers } from './guardian-review-handlers'
import { requireLocalAdminSession } from './local-admin-session'

export const guardianReviews = createGuardianReviewAdminHandlers({
  session: (request) =>
    requireLocalAdminSession('Use sua própria conta da equipe autorizada.', {
      signal: request.signal,
    }),
  gateway: gatewayFetch,
  logger: createLogger({ level: 'error' }),
})
