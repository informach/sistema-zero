import 'server-only'
import { createChildSchoolRoutes, readChildrenSchools, readChildSchool } from './child-school'
import { createSchoolTicketRoutes } from './school-ticket'
import { shell } from './shell'

/**
 * Lote F (Família com escola): as rotas do bilhete e da escola do filho compostas com o shell deste
 * app. As fábricas moram em `school-ticket.ts` e `child-school.ts` (testadas sem o shell).
 */
export const schoolTicketRoutes = createSchoolTicketRoutes({
  getSession: () => shell.session.getSession(),
  gatewayFetch: (path, opts) => shell.gateway.gatewayFetch(path, opts),
})

export const childSchoolRoutes = createChildSchoolRoutes({
  gatewayFetch: (path) => shell.gateway.gatewayFetch(path),
})

/** A escola de um filho no Server Component (só leitura; `null` = não deu para ler). */
export function readChildSchoolReadonly(profileId: string) {
  return readChildSchool((path) => shell.gateway.gatewayFetchReadonly(path), profileId)
}

/** A escola de cada filho no Server Component (só leitura). */
export function readChildrenSchoolsReadonly(profileIds: readonly string[]) {
  return readChildrenSchools((path) => shell.gateway.gatewayFetchReadonly(path), profileIds)
}
