import 'server-only'
import { createActivityLearningRoutes } from '@sistemazero/member-shell/routes/activity-learning'
import { shell } from './shell-context'

export const activityLearning = createActivityLearningRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
