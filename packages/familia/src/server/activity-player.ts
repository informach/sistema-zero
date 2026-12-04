import 'server-only'
import { createGuardianPairRoutes } from '@sistemazero/member-shell/routes/activity-player'
import { shell } from './shell'

/** P1-11: a dupla de atividades na área dos pais (rotas finas em `app/api/familia/duplas`). */
export const guardianPairs = createGuardianPairRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
