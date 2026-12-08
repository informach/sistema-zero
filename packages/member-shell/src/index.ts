import { createAdultProfileRoutes } from './routes/adult-profile'
import { createCommerceRoutes } from './routes/commerce'
import { createPintaLessonDraftCommit } from './routes/pinta-lesson-draft'
import 'server-only'
import type { RegularSessionApp } from '@sistemazero/core/security'
import { sessionCookieNames } from './lib/cookies'
import { paletteCookieName } from './lib/palette-cookie'
import { createShellRoutes } from './routes'
import { createArquipelagoRoutes } from './routes/arquipelago'
import { createArquipelagoClubeRoutes } from './routes/arquipelago-clube'
import { createCenariosRoutes } from './routes/cenarios'
import { createCertificateRoutes } from './routes/certificate'
import { createCreationCleanupWorkerRoutes } from './routes/creation-cleanup'
import { createCreationsRoutes } from './routes/creations'
import { createCurrentOwnedLessonAccess } from './routes/current-owned-lesson-creations'
import { createHelpdeskRoutes } from './routes/helpdesk'
import { createHubRoutes } from './routes/hub'
import { createLearnerProfileRoutes } from './routes/learner-profile'
import { createLiveRoutes } from './routes/live'
import { createNativeCreationRoutes } from './routes/native-creations'
import { createPensaRoutes } from './routes/pensa'
import { createPintaCausalRoutes } from './routes/pinta-causal'
import { createPintaPaletteWrites } from './routes/pinta-palette-writes'
import { createPintaRecoveryHelpRoutes } from './routes/pinta-recovery-help'
import { createPrivateNarrationRoutes } from './routes/private-narration'
import { createSchoolLearningRoutes } from './routes/school-learning'
import {
  createSchoolLessonCreationRoutes,
  createSchoolOriginLessonCreationRoutes,
} from './routes/school-lesson-creations'
import { createSchoolOriginGalleryDeliveryRoutes } from './routes/school-origin-gallery-delivery'
import { createSchoolOriginPintaDeliveryRoutes } from './routes/school-origin-pinta-delivery'
import { createSchoolTabletRoutes } from './routes/school-tablet'
import { createSchoolWallRoutes } from './routes/school-wall'
import { createStudioRoutes } from './routes/studio'
import { createStudioAiReconcileRoutes } from './routes/studio-ai-reconcile'
import { createStudioBuilderRoutes } from './routes/studio-builder'
import { createStudioBuilderExecutorRoutes } from './routes/studio-builder-executor'
import { createStudioOpenRouterRoutes } from './routes/studio-openrouter'
import {
  createSchoolPythonLanguageRoutes,
  createStudioPythonLanguageRoutes,
} from './routes/studio-python-language'
import { createStudioSealedWrites } from './routes/studio-sealed-writes'
import { createStudioZappyRoutes } from './routes/studio-zappy'
import { createStudyAccessRoutes } from './routes/study-access'
import { createVoiceRoutes } from './routes/voice'
import { createCanonicalPintaCausalDoor } from './server/canonical-pinta-causal-door'
import {
  createAuthClient,
  createHubClient,
  createMembersClient,
  createPaymentsClient,
  createProfilesClient,
  type MembersAudience,
} from './server/clients'
import { createFamilyLearnerList } from './server/family-learner-list'
import { createFamilyPlanAccountReads } from './server/family-plan-reads'
import { createGatewayModule } from './server/gateway'
import { createMediaModule } from './server/media'
import { r2CreateObjectUgc, r2GetObjectUgc, r2PresignGetUgc, r2PresignPutUgc } from './server/r2'
import { createSchoolTabletModule } from './server/school-tablet'
import { createSessionModule } from './server/session'
import { createStudyAccessClient } from './server/study-access'

/** Virada, lote V6: as rotas causais da porta canônica, com nomes próprios no shell. */
function canonicalPintaCausalRoutes(routes: ReturnType<typeof createPintaCausalRoutes>) {
  return {
    canonicalPintaCausalGraph: routes.pintaCausalGraph,
    canonicalPintaCausalGraphItem: routes.pintaCausalGraphItem,
    canonicalPintaCausalArchive: routes.pintaCausalArchive,
    canonicalPintaCausalGallery: routes.pintaCausalGallery,
    canonicalPintaCausalArchiveItem: routes.pintaCausalArchiveItem,
    canonicalPintaCausalReserve: routes.pintaCausalReserve,
    canonicalPintaCausalStatus: routes.pintaCausalStatus,
    canonicalPintaCausalVerify: routes.pintaCausalVerify,
    canonicalPintaCausalCommit: routes.pintaCausalCommit,
    canonicalPintaCausalAbort: routes.pintaCausalAbort,
    canonicalPintaCausalBackfill: routes.pintaCausalBackfill,
  }
}

export interface ShellConfig {
  /**
   * Base dos cookies de sessão (`sz_member` no community, `sz_kids` no kids) —
   * compile-time por app: cookies não escopam por porta em dev e os dois apps
   * podem rodar lado a lado (localhost:3007/:3008) com jars independentes.
   */
  cookieBase: string
  /** Vitrine do members deste app (`adult` | `kids`) — só afeta as LISTAGENS. */
  audience: MembersAudience
  /** Nome do app p/ logs/erros (ex.: `@sistemazero/familia`). */
  serviceName: string
  /**
   * Jornada única (J4b): o app da sessão regular que o login pede ao Auth (`escola` no app
   * Escola). Ausente = Família. O Kids não usa (a sessão dele é do Kids pelo contexto).
   */
  app?: RegularSessionApp
  /**
   * Família (#32): vende os cursos para pais (produto do Kids) pela própria conta adulta, pela
   * oferta de venda de cada curso do catálogo dos pais. Só o Família liga.
   */
  parentCourseSales?: boolean
  /** A conexão do Estúdio com o OpenRouter neste app; ausente = os caminhos do Família (#32). */
  studioOpenRouterPaths?: { callback: string; returnTo: string }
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
  const gateway = createGatewayModule(session, { app: cfg.app })
  const study = createStudyAccessClient(cfg.cookieBase, gateway)
  // Lote K (Sistema Zero Escola): o tablet da escola, com cookies próprios fora da sessão do app.
  // Só o Kids reexporta as rotas (`/api/escola/*`); nos outros apps elas nem existem.
  const schoolTablet = createSchoolTabletModule(cfg.cookieBase)
  const auth = createAuthClient(gateway)
  const members = createMembersClient(gateway, { audience: cfg.audience })
  const payments = createPaymentsClient(gateway)
  const profiles = createProfilesClient(gateway)
  const hub = createHubClient(gateway, { audience: cfg.audience })
  const media = createMediaModule({ session, gateway })
  // As leituras diretas do plano da família (o plano, as ofertas do plano pelo código e a da
  // Comunidade Kids). A troca de plano pela sessão do responsável no Kids saiu (corte da área dos
  // pais, camada 3).
  const familyPlans = createFamilyPlanAccountReads({ gateway })
  const currentOwnedLesson = createCurrentOwnedLessonAccess({ session, gateway })
  const routes = {
    learnerProfile: createLearnerProfileRoutes(session, gateway.gatewayFetch, gateway),
    ...createCommerceRoutes({
      session,
      gateway,
      auth,
      members,
      payments,
      audience: cfg.audience,
      ...(cfg.parentCourseSales
        ? {
            // A oferta precisa ser o `salesOfferRef` de um curso do catálogo dos pais, agora.
            parentCourseOffer: async (offerRef: string) => {
              const catalog = await members.listParentCatalog().catch(() => null)
              return (
                catalog?.status === 200 &&
                Array.isArray(catalog.body?.courses) &&
                catalog.body.courses.some((course) => course.salesOfferRef === offerRef)
              )
            },
          }
        : {}),
    }),
    ...createAdultProfileRoutes({ session, gateway }),
    ...createLiveRoutes({ session, gateway }),
    ...createStudyAccessRoutes({ session, gateway, study }),
    ...createSchoolTabletRoutes({ tablet: schoolTablet }),
    // C1: os rascunhos da aula da sessão do crachá (transporte privado até o Members).
    ...createSchoolLessonCreationRoutes({ tablet: schoolTablet, gateway }),
    // C3b: os rascunhos da aula em casa do perfil assumido da escola (o mesmo escritor canônico).
    ...createSchoolOriginLessonCreationRoutes({ session, refresh: gateway, gateway }),
    // Virada, lote V5: os transportes canônicos de todo sujeito (os rascunhos da aula e as
    // ferramentas livres), escuros antes da V7: o Members recusa fora de `canonical` (o perfil da
    // escola segue a regra dele nos rascunhos da aula).
    ...createNativeCreationRoutes({ session, refresh: gateway, gateway }),
    // Revisão do C3b: a entrega do desenho do Pinta em casa desse perfil, do objeto canônico.
    ...createSchoolOriginPintaDeliveryRoutes({ session, refresh: gateway, gateway }),
    // D3: a galeria da aula em casa desse perfil, com os trabalhos da própria aula.
    ...createSchoolOriginGalleryDeliveryRoutes({ session, refresh: gateway, gateway }),
    // C2: o player comum da aula no tablet, pelos caminhos nativos que a borda abre ao crachá.
    // C2b: com o transporte privado da entrega do desenho do Pinta (HMAC). D3: e o da galeria.
    ...createSchoolLearningRoutes({ tablet: schoolTablet, gateway }),
    // C2b: a análise da linguagem Python da aula no tablet (só o contexto da aula).
    ...createSchoolPythonLanguageRoutes({ tablet: schoolTablet }),
    // C4: o mural da escola no tablet (o serviço das escolas decide; o BFF lê e confere os bytes).
    ...createSchoolWallRoutes({ tablet: schoolTablet, gateway }),
    ...createShellRoutes({
      session,
      gateway,
      auth,
      members,
      payments,
      profiles,
      media,
      paletteCookie,
      ...(cfg.audience === 'kids' ? { schoolTablet } : {}),
    }),
    ...createHubRoutes({ hub, members, media, session, audience: cfg.audience }),
    ...createHelpdeskRoutes({ gateway, session, audience: cfg.audience }),
    ...createArquipelagoRoutes({
      gateway,
      profiles,
      learners: createFamilyLearnerList({ session, gateway }),
    }),
    ...createArquipelagoClubeRoutes({ gateway, hub, media, session, audience: cfg.audience }),
    ...createStudioRoutes({ hub, members, media, audience: cfg.audience }),
    ...createStudioPythonLanguageRoutes(media, { members, audience: cfg.audience }),
    ...createStudioZappyRoutes({ members, session, audience: cfg.audience }),
    ...createStudioBuilderRoutes({ members, session, audience: cfg.audience }),
    ...createStudioBuilderExecutorRoutes({ members, audience: cfg.audience }),
    ...createStudioOpenRouterRoutes({
      members,
      session,
      cookieBase: cfg.cookieBase,
      ...(cfg.studioOpenRouterPaths ? { paths: cfg.studioOpenRouterPaths } : {}),
    }),
    ...createStudioAiReconcileRoutes({ members }),
    ...createCertificateRoutes({ members, session }),
    ...createPensaRoutes({ members, session, audience: cfg.audience }),
    ...createPrivateNarrationRoutes({ members, session, audience: cfg.audience }),
    ...createCreationsRoutes({
      members,
      session,
      palette: createPintaPaletteWrites({ gateway, session }),
      currentOwnedLesson,
      pintaLessonDraftCommit: createPintaLessonDraftCommit({
        gateway,
        session,
        currentOwnedLesson,
      }),
    }),
    ...createPintaCausalRoutes({ gateway, session }),
    // Virada, lote V6: as mesmas rotas causais sobre o grafo canônico do sujeito
    // (`/api/criacoes/livres/pinta/causal/*`), escuras antes da V7.
    ...canonicalPintaCausalRoutes(
      createPintaCausalRoutes({
        gateway,
        session,
        door: createCanonicalPintaCausalDoor({
          session,
          refresh: gateway,
          gateway,
          storage: {
            open: r2GetObjectUgc,
            create: r2CreateObjectUgc,
            presignPut: r2PresignPutUgc,
            presignGet: r2PresignGetUgc,
          },
        }),
      }),
    ),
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
    schoolTablet,
    auth,
    members,
    payments,
    profiles,
    hub,
    media,
    familyPlans,
    routes,
  }
}
