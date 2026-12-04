import 'server-only'
import {
  createChildHelpRoutes,
  createGuardianHelpRoutes,
} from '@sistemazero/member-shell/routes/support-routing'
import { shell } from './shell'

/** P1-14: ajuda da criança, relato protegido e leitura do responsável (rotas finas em app/api). */
export const childHelp = createChildHelpRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
export const guardianHelp = createGuardianHelpRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
