import 'server-only'
import { createFamilyScholarshipsRoute } from './family-scholarships-route'
import { shell } from './shell'

export const familyScholarships = createFamilyScholarshipsRoute({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
