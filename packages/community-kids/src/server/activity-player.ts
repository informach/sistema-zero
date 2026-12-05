import 'server-only'
import {
  createActivityPlayerRoutes,
  createGuardianPairRoutes,
} from '@sistemazero/member-shell/routes/activity-player'
import { privateActivityStorage } from '@sistemazero/member-shell/server/activity-storage'
import { shell } from './shell'

/** P1-11: player de atividades da criança e dupla na área dos pais (rotas finas em app/api). */
export const activityPlayer = createActivityPlayerRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  storage: privateActivityStorage,
})
export const guardianPairs = createGuardianPairRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
