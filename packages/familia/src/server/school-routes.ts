import 'server-only'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { createChildSchoolRoutes, readChildrenSchools, readChildSchool } from './child-school'
import { createChildrenSchoolAccessReader } from './child-school-seats'
import { readFamilyChildren } from './family-children'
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

/**
 * Lote D1 (F6 no Família): a fonte Escola dos filhos da conta em Conta › Compras (só leitura). Os
 * filhos são os do diretório dos pais (só a sessão própria do responsável); a vaga de cada um vem do
 * Members (as chaves dos pais); `null` = nenhum filho com a vaga lida.
 */
export function readChildrenSchoolAccessReadonly(session: SessionUser | null) {
  return createChildrenSchoolAccessReader({
    children: () => readFamilyChildren(session, { photos: false }),
    read: (path) => shell.gateway.gatewayFetchReadonly(path),
    familyPlan: () => shell.familyPlans.readFamilyPlan(),
  })()
}
