import 'server-only'
import { createFamilyRenewalReviewAdminHandlers } from './family-renewal-review-handlers'
import { gatewayFetch } from './gateway'
import { requireLocalAdminSession } from './local-admin-session'

export const familyRenewalReviewHandlers = createFamilyRenewalReviewAdminHandlers({
  session: (request) =>
    requireLocalAdminSession('Sem permissão para conferir a renovação.', {
      allowStaff: true,
      signal: request.signal,
    }),
  gateway: gatewayFetch,
})
