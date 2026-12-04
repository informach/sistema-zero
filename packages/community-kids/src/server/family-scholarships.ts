import 'server-only'
import { createFamilyScholarshipsRoute } from '@sistemazero/member-shell/routes/family-scholarships'
import { shell } from './shell'

export const familyScholarships = createFamilyScholarshipsRoute({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
