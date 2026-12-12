import 'server-only'
import {
  createGuardianLibraryRoutes,
  createGuardianPairRoutes,
} from '@sistemazero/member-shell/routes/activity-player'
import { privateActivityStorage } from '@sistemazero/member-shell/server/activity-storage'
import { shell } from './shell-context'

/** P1-11: a dupla de atividades na área dos pais (rotas finas em `app/api/familia/duplas`). */
export const guardianPairs = createGuardianPairRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})

/**
 * Etapa 3: bibliotecas de atividades no Aprender (catálogo de um filho, guia de mediação,
 * sugestões e "Experimentar como adulto"). Rotas finas em
 * `app/api/familia/children/[id]/bibliotecas`. O bucket privado é o mesmo do Kids.
 */
export const guardianLibraries = createGuardianLibraryRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  storage: privateActivityStorage,
})
