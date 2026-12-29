import 'server-only'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { createChildrenSchoolAccessReader } from '@/lib/children-school-access-reader'
import { createChildSchoolRoutes, readChildrenSchools, readChildSchool } from './child-school'
import { readParentLearnerDirectory } from './parent-learner-directory'
import { createProfileMergeRoutes } from './profile-merge'
import { createSchoolTicketRoutes } from './school-ticket'
import { shell } from './shell-context'

/**
 * Lote F (Família com escola): as rotas do bilhete e da escola do filho compostas com o shell deste
 * app. As fábricas moram em `school-ticket.ts` e `child-school.ts` (testadas sem o shell).
 */
export const schoolTicketRoutes = createSchoolTicketRoutes({
  getSession: () => shell.session.getSession(),
  gatewayFetch: (path, opts) => shell.gateway.gatewayFetch(path, opts),
})

/** Lote M: a junção do perfil da escola no da família (a fábrica em `profile-merge.ts`). */
export const profileMergeRoutes = createProfileMergeRoutes({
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

const readChildrenSchoolAccess = createChildrenSchoolAccessReader({
  directory: () => readParentLearnerDirectory(),
  read: (path) => shell.gateway.gatewayFetchReadonly(path),
  familyPlan: () => shell.familyPlans.readFamilyPlan(),
})

/**
 * Lote D1 (F6 no Família): a fonte Escola dos filhos em Conta › Compras (só leitura). Só a sessão
 * própria do responsável; os filhos são os de Minha família (os da conta e os acompanhados, pelo
 * diretório dos pais); a vaga de cada um vem do Members (as chaves dos pais). A fábrica pura mora em
 * `lib/children-school-access-reader.ts`; `null` = nada da escola para mostrar.
 */
export function readChildrenSchoolAccessReadonly(session: SessionUser | null) {
  return readChildrenSchoolAccess(session)
}
