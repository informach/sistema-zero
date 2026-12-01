import { createAdultProfileRoutes } from './routes/adult-profile'
import { createCommerceRoutes } from './routes/commerce'
import { createPintaLessonDraftCommit } from './routes/pinta-lesson-draft'
import 'server-only'
import { sessionCookieNames } from './lib/cookies'
import { paletteCookieName } from './lib/palette-cookie'
import { createShellRoutes } from './routes'
import { createArquipelagoRoutes } from './routes/arquipelago'
import { createArquipelagoClubeRoutes } from './routes/arquipelago-clube'
import { createCenariosRoutes } from './routes/cenarios'
import { createCertificateRoutes } from './routes/certificate'
import { createCreationCleanupWorkerRoutes } from './routes/creation-cleanup'
import { createCreationsRoutes } from './routes/creations'
import { createFamilyPlanRoutes } from './routes/family-plans'
import { createHelpdeskRoutes } from './routes/helpdesk'
import { createHubRoutes } from './routes/hub'
import { createInstitutionEnrollmentRoutes } from './routes/institution-enrollment'
import { createInstitutionSpaceRoutes } from './routes/institution-space'
import { createLearnerProfileRoutes } from './routes/learner-profile'
import { createLiveRoutes } from './routes/live'
import { createPensaRoutes } from './routes/pensa'
import { createPintaCausalRoutes } from './routes/pinta-causal'
import { createPintaPaletteWrites } from './routes/pinta-palette-writes'
import { createPintaRecoveryHelpRoutes } from './routes/pinta-recovery-help'
import { createPrivateNarrationRoutes } from './routes/private-narration'
import { createStudioRoutes } from './routes/studio'
import { createStudioAiReconcileRoutes } from './routes/studio-ai-reconcile'
import { createStudioBuilderRoutes } from './routes/studio-builder'
import { createStudioBuilderExecutorRoutes } from './routes/studio-builder-executor'
import { createStudioOpenRouterRoutes } from './routes/studio-openrouter'
import { createStudioPythonLanguageRoutes } from './routes/studio-python-language'
import { createStudioSealedWrites } from './routes/studio-sealed-writes'
import { createStudioZappyRoutes } from './routes/studio-zappy'
import { createStudyAccessRoutes } from './routes/study-access'
import { createVoiceRoutes } from './routes/voice'
import {
  createAuthClient,
  createHubClient,
  createMembersClient,
  createPaymentsClient,
  createProfilesClient,
  type MembersAudience,
} from './server/clients'
import { createFamilyPlanReads } from './server/family-plans'
import { createGatewayModule, publicAuthPost } from './server/gateway'
import { createInstitutionEnrollmentReads } from './server/institution-enrollments'
import { createInstitutionSpaceReads } from './server/institution-space'
import { createMediaModule } from './server/media'
import { createSessionModule } from './server/session'
import { createStudyAccessClient } from './server/study-access'

export interface ShellConfig {
  /**
   * Base dos cookies de sessão (`sz_member` no community, `sz_kids` no kids) —
   * compile-time por app: cookies não escopam por porta em dev e os dois apps
   * podem rodar lado a lado (localhost:3007/:3008) com jars independentes.
   */
  cookieBase: string
  /** Vitrine do members deste app (`adult` | `kids`) — só afeta as LISTAGENS. */
  audience: MembersAudience
  /** Nome do app p/ logs/erros (ex.: `@sistemazero/community`). */
  serviceName: string
}

export type Shell = ReturnType<typeof createShell>

/**
 * Compositor do BFF de um app de área do aluno. Chamado UMA vez no wrapper
 * `src/server/shell.ts` de cada app — o Turbopack separa proxy/RSC/handlers em
 * bundles com cópias dos módulos, e cada bundle re-executa o wrapper com a
 * MESMA config estática (determinístico); o estado compartilhado real
 * (single-flight do refresh, gate da marca d'água, JWKS) vive em `globalThis`
 * via `Symbol.for` DENTRO dos módulos do shell — nunca em closure de factory.
 */
export function createShell(cfg: ShellConfig) {
  // process.env DIRETO (não o zod do lib/env): createShell roda em MODULE SCOPE
  // (wrapper shell.ts de cada app) — o getEnv() validaria a env inteira no
  // import e quebraria o `next build` (page data collection roda com
  // NODE_ENV=production sobre a .env de dev). Mesma técnica do lib/cookies
  // original; o zod continua validando no PRIMEIRO USO real.
  const prod = process.env.NODE_ENV === 'production'
  const cookies = sessionCookieNames(cfg.cookieBase, prod)
  const paletteCookie = paletteCookieName(cfg.cookieBase, prod)
  const session = createSessionModule(cookies, paletteCookie, cfg.audience)
  const gateway = createGatewayModule(session)
  const study = createStudyAccessClient(cfg.cookieBase, gateway)
  const auth = createAuthClient(gateway)
  const members = createMembersClient(gateway, { audience: cfg.audience })
  const payments = createPaymentsClient(gateway)
  const profiles = createProfilesClient(gateway)
  const hub = createHubClient(gateway, { audience: cfg.audience })
  const media = createMediaModule({ session, gateway })
  // A inscrição pelo código de uma instituição (lote 14): as leituras das páginas do Kids.
  const institutionEnrollments = createInstitutionEnrollmentReads({
    gateway,
    publicPost: publicAuthPost,
  })
  // A área das instituições (lote 19): as leituras das páginas de `/instituicao` da comunidade
  // adulta. No Kids nenhuma leitura vai à borda.
  const institutionSpace = createInstitutionSpaceReads({ gateway, audience: cfg.audience })
  // A Conta e a tela Planos (lote 15): a leitura do funil para as páginas do Kids.
  const familyPlans = createFamilyPlanReads({ session, gateway, auth, audience: cfg.audience })
  const routes = {
    learnerProfile: createLearnerProfileRoutes(session, gateway.gatewayFetch, gateway),
    ...createCommerceRoutes({ session, gateway, auth, members, payments, audience: cfg.audience }),
    ...createFamilyPlanRoutes({ session, gateway, auth, audience: cfg.audience }),
    ...createInstitutionEnrollmentRoutes({
      session,
      gateway,
      auth,
      publicPost: publicAuthPost,
      audience: cfg.audience,
    }),
    // A área das instituições (lote 19): as escritas e a exportação; no Kids, 404.
    ...createInstitutionSpaceRoutes({ session, gateway, audience: cfg.audience }),
    ...createAdultProfileRoutes({ session, gateway }),
    ...createLiveRoutes({ session, gateway }),
    ...createStudyAccessRoutes({ session, gateway, study }),
    ...createShellRoutes({
      session,
      gateway,
      auth,
      members,
      payments,
      profiles,
      media,
      paletteCookie,
    }),
    ...createHubRoutes({ hub, members, media, session, audience: cfg.audience }),
    ...createHelpdeskRoutes({ gateway, session, audience: cfg.audience }),
    ...createArquipelagoRoutes({ gateway, profiles }),
    ...createArquipelagoClubeRoutes({ gateway, hub, media, session, audience: cfg.audience }),
    ...createStudioRoutes({ hub, members, media, audience: cfg.audience }),
    ...createStudioPythonLanguageRoutes(media, { members, audience: cfg.audience }),
    ...createStudioZappyRoutes({ members, session, audience: cfg.audience }),
    ...createStudioBuilderRoutes({ members, session, audience: cfg.audience }),
    ...createStudioBuilderExecutorRoutes({ members, audience: cfg.audience }),
    ...createStudioOpenRouterRoutes({ members, session, cookieBase: cfg.cookieBase }),
    ...createStudioAiReconcileRoutes({ members }),
    ...createCertificateRoutes({ members, session }),
    ...createPensaRoutes({ members, session, audience: cfg.audience }),
    ...createPrivateNarrationRoutes({ members, session, audience: cfg.audience }),
    ...createCreationsRoutes({
      members,
      session,
      palette: createPintaPaletteWrites({ gateway, session }),
      pintaLessonDraftCommit: createPintaLessonDraftCommit({ gateway, session }),
    }),
    ...createPintaCausalRoutes({ gateway, session }),
    ...createStudioSealedWrites({ gateway, session }),
    ...createPintaRecoveryHelpRoutes({ gateway, session }),
    ...createCenariosRoutes({ gateway, session }),
    ...createCreationCleanupWorkerRoutes({ gateway }),
    ...createVoiceRoutes({ session, auth, members, audience: cfg.audience }),
  }

  return {
    config: cfg,
    cookies,
    /**
     * O nome do cookie da cor. O `proxy.ts` do app o passa ao `createMemberProxy` e o layout raiz
     * o lê para emitir `data-sz-palette` no `<html>`.
     */
    paletteCookie,
    session,
    gateway,
    study,
    auth,
    members,
    payments,
    profiles,
    hub,
    media,
    institutionEnrollments,
    institutionSpace,
    familyPlans,
    routes,
  }
}
