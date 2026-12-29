import { createAdultProfileRoutes } from './routes/adult-profile'
import { createCommerceRoutes } from './routes/commerce'
import { createPintaLessonDraftCommit } from './routes/pinta-lesson-draft'
import { createMuralPedidoGate } from './server/mural-pedido-gate'
import { createShellContext, type ShellConfig, type ShellContext } from './server/shell-context'
import 'server-only'
import { getEnv } from './lib/env'
import { createShellRoutes } from './routes'
import { createArquipelagoRoutes } from './routes/arquipelago'
import { createArquipelagoClubeRoutes } from './routes/arquipelago-clube'
import { createCenariosRoutes } from './routes/cenarios'
import { createCertificateRoutes } from './routes/certificate'
import { createComoFazerRoutes } from './routes/como-fazer'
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
import { createSchoolMultiplayerRoutes } from './routes/school-multiplayer'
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
import { createVozZappyPlataformaRoutes } from './routes/voz-zappy-plataforma'
import { createCanonicalPintaCausalDoor } from './server/canonical-pinta-causal-door'
import { createFamilyLearnerList } from './server/family-learner-list'
import { createMediaModule } from './server/media'
import { r2CreateObjectUgc, r2GetObjectUgc, r2PresignGetUgc, r2PresignPutUgc } from './server/r2'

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

export type { ShellConfig } from './server/shell-context'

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
  return composeShell(createShellContext(cfg))
}

/** Acrescenta os handlers à mesma instância de sessão/clientes usada pelas leituras do app. */
export function composeShell(context: ShellContext) {
  const {
    config: cfg,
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
  } = context
  const media = createMediaModule({ session, gateway })
  const currentOwnedLesson = createCurrentOwnedLessonAccess({ session, gateway })
  const muralPedidos =
    cfg.audience === 'kids' ? createMuralPedidoGate(gateway.gatewayFetch) : undefined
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
    // Multiplayer na escola: a sala de jogo da turma no tablet (a sessão do crachá).
    // Abrir a sala da turma lê o rascunho da aula pelo transporte privado (HMAC) e o ambiente Python
    // da sala pergunta ao Members (o contexto `multiplayer-room`).
    ...createSchoolMultiplayerRoutes({
      tablet: schoolTablet,
      socketUrl: () => getEnv().MULTIPLAYER_SOCKET_URL,
      gateway,
      members,
    }),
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
    ...createHubRoutes({
      hub,
      members,
      media,
      session,
      audience: cfg.audience,
      muralPedidos,
    }),
    ...createHelpdeskRoutes({ gateway, session, audience: cfg.audience }),
    ...createComoFazerRoutes({ gateway, audience: cfg.audience }),
    ...createArquipelagoRoutes({
      gateway,
      profiles,
      learners: createFamilyLearnerList({ session, gateway }),
    }),
    ...createArquipelagoClubeRoutes({ gateway, hub, media, session, audience: cfg.audience }),
    ...createStudioRoutes({
      hub,
      members,
      media,
      audience: cfg.audience,
      muralPedidos,
    }),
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
    // A voz do Zappy no Ouvir da plataforma (11/12/2026): Kids e Família, na própria sessão.
    ...createVozZappyPlataformaRoutes({ session, audience: cfg.audience }),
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

  return { ...context, media, routes }
}
