import 'server-only'
import { createFamilyScholarshipsRoute } from '@sistemazero/member-shell/routes/family-scholarships'
import { shell } from './shell-context'

/** Bolsas da família (P1-09), com a sessão própria do responsável (#32: vieram do Kids). */
export const familyScholarships = createFamilyScholarshipsRoute({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
