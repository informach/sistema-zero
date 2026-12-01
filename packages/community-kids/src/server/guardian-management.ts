import 'server-only'
import { createLogger } from '@sistemazero/core/logging'
import { createFamilyProfileCreationRoutes } from '@sistemazero/member-shell/routes/family-profile-creation'
import { createGuardianManagementRoutes } from '@sistemazero/member-shell/routes/guardian-management'
import { createGuardianSignupRoute } from '@sistemazero/member-shell/routes/guardian-signup'
import { publicAuthPost } from '@sistemazero/member-shell/server/gateway'
import { shell } from './shell'

const logger = createLogger({ level: 'error' })
export const guardianManagement = createGuardianManagementRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  logger,
})
export const guardianSignup = createGuardianSignupRoute({
  session: shell.session,
  gateway: shell.gateway,
  publicPost: publicAuthPost,
  logger,
})
export const familyProfileCreation = createFamilyProfileCreationRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  logger,
})
