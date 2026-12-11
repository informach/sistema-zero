import 'server-only'
import { gatewayFetch } from './gateway'
import { requireLocalAdminSession } from './local-admin-session'
import { createProfileMergeRevertHandlers } from './profile-merge-revert-handlers'

export const profileMergeReverts = createProfileMergeRevertHandlers({
  session: (request) =>
    requireLocalAdminSession('Sem permissão para conferir esta reversão.', {
      signal: request.signal,
    }),
  gateway: gatewayFetch,
})
