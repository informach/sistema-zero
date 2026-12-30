import 'server-only'
import { createLogger } from '@sistemazero/core/logging'
import { createFamilyProfileCreationRoutes } from '@sistemazero/member-shell/routes/family-profile-creation'
import { createParentCreationsRoutes } from '@sistemazero/member-shell/routes/guardian-creations'
import { createGuardianManagementRoutes } from '@sistemazero/member-shell/routes/guardian-management'
import { createParentStudioGamesRoutes } from '@sistemazero/member-shell/routes/guardian-studio-games'
import { createParentLessonDrawingsRoutes } from '@sistemazero/member-shell/routes/lesson-drawing'
import { createParentAgeDeclarationRoutes } from '@sistemazero/member-shell/routes/parent-age-declaration'
import {
  createParentConsentChangesRoute,
  createParentConsentOverviewRoute,
  createParentConsentRoutes,
  createParentSupportViewsRoute,
} from '@sistemazero/member-shell/routes/parent-consents'
import { createParentCourseProgressRoutes } from '@sistemazero/member-shell/routes/parent-course-progress'
import { createParentDashboardRoutes } from '@sistemazero/member-shell/routes/parent-dashboard'
import { createParentGamesRoutes } from '@sistemazero/member-shell/routes/parent-games'
import { createParentLearnerDirectoryRoutes } from '@sistemazero/member-shell/routes/parent-learner-directory'
import { createParentLearnerRemovalRoutes } from '@sistemazero/member-shell/routes/parent-learner-removal'
import {
  createParentLessonInvestigationsRoutes,
  createParentLessonNotesRoutes,
} from '@sistemazero/member-shell/routes/parent-lesson-notes'
import { createParentMuralPedidosRoutes } from '@sistemazero/member-shell/routes/parent-mural-pedidos'
import { createParentProfileDetailsRoutes } from '@sistemazero/member-shell/routes/parent-profile-details'
import { shell } from './shell-context'

const logger = createLogger({ level: 'error' })
export const guardianManagement = createGuardianManagementRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  logger,
})
export const familyProfileCreation = createFamilyProfileCreationRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  logger,
})
/** Autorizações por propósito: o Auth confere a guarda atual e o login recente do responsável. */
export const familyConsents = createParentConsentRoutes(shell.session, shell.gateway.gatewayFetch)
/** O que mudou de versão depois que a pessoa permitiu (Realizador, 12/12/2026). */
export const familyConsentChanges = createParentConsentChangesRoute(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** Tudo o que a criança pode fazer: plataforma, oficinas e escola (Mesa da família, lote 3). */
export const familyConsentOverview = createParentConsentOverviewRoute(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** As últimas entradas da equipe na área da criança (Mesa da família, lote 6). */
export const familySupportViews = createParentSupportViewsRoute(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** Cadastro canônico: só o responsável principal, sessão atual, login recente e versões (CAS). */
export const familyProfileDetails = createParentProfileDetailsRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** Exclusão definitiva do perfil da criança: o principal pede; 7 dias para desistir. */
export const learnerRemoval = createParentLearnerRemovalRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
export const parentLearnerDirectory = createParentLearnerDirectoryRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
export const parentCourseProgress = createParentCourseProgressRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
export const parentDashboard = createParentDashboardRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
export const parentGames = createParentGamesRoutes(shell.session, shell.gateway.gatewayFetch)
/** "O que contou nas aulas": os registros recentes do que a criança escreveu ou falou na aula. */
export const parentLessonNotes = createParentLessonNotesRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** O diário de testes do Inventor: os testes recentes, com a aula e a parte. */
export const parentLessonInvestigations = createParentLessonInvestigationsRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** Os desenhos que a criança fez como resposta na aula (Explorador), no mesmo cartão. */
export const parentLessonDrawings = createParentLessonDrawingsRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
/**
 * A aba Criações (16/12/2026): as criações do Pinta e do Molda da criança, a baixa por link curto e
 * os arquivos que o responsável manda para ela.
 */
export const parentCreations = createParentCreationsRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
/** Os pedidos do Mural do Explorador: o responsável vê os que esperam e aprova ou recusa. */
export const parentMuralPedidos = createParentMuralPedidosRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
export const parentAgeDeclaration = createParentAgeDeclarationRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)

// Os jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026): os tirados que ainda voltam,
// trazer de volta e o nome novo que espera a criança abrir o Estúdio.
export const parentStudioGames = createParentStudioGamesRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
)
// Os desenhos do Pinta (galeria do Pinta da Faísca, 19/12/2026): as mesmas regras dos jogos.
export const parentPintaDrawings = createParentStudioGamesRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
  'pinta',
)
// Os modelos do Molda e as ideias do Pensa (galerias da Faísca, 19/12/2026): as mesmas regras.
export const parentMoldaModels = createParentStudioGamesRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
  'molda',
)
export const parentSonoraSongs = createParentStudioGamesRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
  'sonora',
)
export const parentPensaIdeas = createParentStudioGamesRoutes(
  shell.session,
  shell.gateway.gatewayFetch,
  'pensa',
)
