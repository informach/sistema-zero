import { swagger } from '@elysiajs/swagger'
import { ACTIVITY_INTERACTION_REQUEST_MAX_BYTES } from '@sistemazero/core/activity-interactions'
import {
  ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
} from '@sistemazero/core/activity-manifests'
import {
  type AccountDeletionFence,
  assertAccountMutationAllowed,
  PayloadTooLargeError,
  RequestBodyTooLargeError,
  readTextBodyWithLimit,
} from '@sistemazero/core/http'
import { SECTION_PYTHON_PROJECT_TEST_BODY_BYTES } from '@sistemazero/core/learning'
import type { Logger } from '@sistemazero/core/logging'
import { MORADA_LIMITS } from '@sistemazero/core/morada/schema'
import {
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { safeEqual } from '@sistemazero/core/security'
import { MAX_BYTES_DO_RESUMO_DE_PUBLICACAO } from '@sistemazero/molda-cenarios-core/publicacao'
import { Elysia } from 'elysia'
import type { LiveMaterialsService } from '../../application/live/live-materials.service'
import type { LivePublicationService } from '../../application/live/live-publication.service'
import type { LiveWorkspaceService } from '../../application/live/live-workspace.service'
import type { AuthorizeLivePublicationRuntimeService } from '../../application/studio/authorize-live-publication-runtime.service'
import type { AuthorizeLiveRuntimeService } from '../../application/studio/authorize-live-runtime.service'
import type { AuthorizeMultiplayerRoomRuntimeService } from '../../application/studio/authorize-multiplayer-room-runtime.service'
import type { AuthorizePublicRuntimeService } from '../../application/studio/authorize-public-runtime.service'
import type { AuthorizePythonAnalysisService } from '../../application/studio/authorize-python-analysis.service'
import type { HostedPlayService } from '../../application/studio/hosted-play.service'
import type { LiveBenefitsPort } from '../../domain/ports/live-benefits.port'
import type { Env } from '../../infrastructure/config/env'
import type { CloudflareSfuMediaProvider } from '../../infrastructure/live/cloudflare-sfu.provider'
import { liveMediaRoutes } from '../../infrastructure/live/live-media.routes'
import { liveRecordingRoutes } from '../../infrastructure/live/live-recording.routes'
import type { OwnRecordingProvider } from '../../infrastructure/live/own-recording.provider'
import { buildErrorResponse } from './error-handler'
import { assertMergedProfileMutationAllowed, type MergedProfileFence } from './merged-profile-fence'
import { nativeFreeCreationsBodyLimit } from './native-free-creations-body-limit'
import { isOversizeBody, markOversizeBody, setRawBody } from './raw-body'
import { accessRightsAdminRoutes } from './routes/access-rights-admin.routes'
import { accessRightsInternalRoutes } from './routes/access-rights-internal.routes'
import { activityAttemptObjectsRoutes } from './routes/activity-attempt-objects.routes'
import { activityDemoPrivateRoutes } from './routes/activity-demo-private.routes'
import { activityGuidanceRoutes } from './routes/activity-guidance.routes'
import { activityLearningRoutes } from './routes/activity-learning.routes'
import {
  ACTIVITY_DRAFT_BODY_BYTES,
  ACTIVITY_DRAFT_SAVE_PATH,
  ACTIVITY_REVIEW_BODY_BYTES,
  ACTIVITY_REVIEW_PATH,
  activityLibraryAdminRoutes,
  activityLibraryInternalRoutes,
} from './routes/activity-library.routes'
import {
  ACTIVITY_MANIFEST_COMMAND_PATH,
  activityManifestRoutes,
} from './routes/activity-manifests.routes'
import { activityPlayerRoutes } from './routes/activity-player.routes'
import { activityTrackImportRoutes } from './routes/activity-track-import.routes'
import { type AdminRoutesDeps, adminRoutes } from './routes/admin.routes'
import { adminGamificationBandsRoutes } from './routes/admin-gamification-bands.routes'
import { adminLearningHistoryRoutes } from './routes/admin-learning-history.routes'
import { adultCreatorStateRoutes } from './routes/adult-creator-state.routes'
import { adultProfileRoutes } from './routes/adult-profile.routes'
import { adultRemovalPeerRoutes } from './routes/adult-removal-peer.routes'
import { arquipelagoCoinsRoutes } from './routes/arquipelago-coins.routes'
import { arquipelagoInternalRoutes } from './routes/arquipelago-internal.routes'
import { bandAuthoringRoutes } from './routes/band-authoring.routes'
import { canonicalConversationRoutes } from './routes/canonical-conversation.routes'
import { canonicalCreationRetirementRoutes } from './routes/canonical-creation-retirement.routes'
import {
  type CanonicalLessonCreationsRoutesDeps,
  canonicalLessonCreationsRoutes,
} from './routes/canonical-lesson-creations.routes'
import {
  type CanonicalPintaCausalRoutesDeps,
  canonicalPintaCausalRoutes,
} from './routes/canonical-pinta-causal.routes'
import { type CenariosRoutesDeps, cenariosRoutes } from './routes/cenarios.routes'
import { cenariosPublicacoesRoutes } from './routes/cenarios-publicacoes.routes'
import { classRankingRoutes } from './routes/class-ranking.routes'
import { commerceFulfillmentRoutes } from './routes/commerce-fulfillment.routes'
import { type ContentRoutesDeps, contentRoutes } from './routes/content.routes'
import { conversationHistoryAdminRoutes } from './routes/conversation-history-admin.routes'
import {
  coursePromotionPeerRoutes,
  coursePromotionSourceRoutes,
} from './routes/course-promotion-peer.routes'
import {
  type CoursePublicationRoutesDependencies,
  coursePublicationRoutes,
} from './routes/course-publication.routes'
import { creationCleanupRoutes } from './routes/creation-cleanup.routes'
import { creationDropsRoutes } from './routes/creation-drops.routes'
import { creationExportsRoutes } from './routes/creation-exports.routes'
import { creationIdeasRoutes } from './routes/creation-ideas.routes'
import {
  CREATION_CUT_ADMIN_APPLY_BODY_BYTES,
  creationSourceCutAdminRoutes,
} from './routes/creation-source-cut-admin.routes'
import {
  type CreationSourceCutObjectsRoutesDeps,
  creationSourceCutObjectsRoutes,
} from './routes/creation-source-cut-objects.routes'
import { type CreationsRoutesDeps, creationsRoutes } from './routes/creations.routes'
import { currentOwnedLessonRoutes } from './routes/current-owned-lesson.routes'
import { editorialRoutes } from './routes/editorial.routes'
import { familyAccessRoutes } from './routes/family-access.routes'
import { familyProfileSourcesRoutes } from './routes/family-profile-sources.routes'
import { guardianProgressRoutes } from './routes/guardian-progress.routes'
import { healthRoutes, type ReadinessProbe } from './routes/health.routes'
import { type HelpRoutesDeps, helpRoutes } from './routes/help.routes'
import { hubAccessCheckRoutes } from './routes/hub-access-check.routes'
import { hubModerationDeliveryRoutes } from './routes/hub-moderation-delivery.routes'
import { type InternalRoutesDeps, internalRoutes } from './routes/internal.routes'
import { kidsProfileAdmissionRoutes } from './routes/kids-profile-admission.routes'
import { learnerRemovalPeerRoutes } from './routes/learner-removal-peer.routes'
import { type LearningRoutesDeps, learningRoutes } from './routes/learning.routes'
import {
  LEARNING_HISTORY_DECISIONS_BODY_BYTES,
  LEARNING_HISTORY_DECISIONS_PATH,
  learningHistoryAdminRoutes,
} from './routes/learning-history-admin.routes'
import {
  type LessonCurriculumRefsRoutesDeps,
  lessonCurriculumRefsRoutes,
  type SchoolCurriculumRefsRoutesDeps,
  schoolCurriculumRefsRoutes,
} from './routes/lesson-curriculum-refs.routes'
import { lessonQuestionRoutes } from './routes/lesson-questions.routes'
import { type LessonSetsRoutesDeps, lessonSetsRoutes } from './routes/lesson-sets.routes'
import { type LiveRoutesDeps, liveRoutes } from './routes/live.routes'
import { type LiveCourseRoutesDeps, liveCourseRoutes } from './routes/live-course.routes'
import { liveMaterialsRoutes } from './routes/live-materials.routes'
import { livePublicationRoutes } from './routes/live-publication.routes'
import { liveWorkspaceRoutes } from './routes/live-workspaces.routes'
import { type MembersRoutesDeps, membersRoutes } from './routes/members.routes'
import { multiplayerHostingRoutes } from './routes/multiplayer-hosting.routes'
import { muralPedidosRoutes } from './routes/mural-pedidos.routes'
import {
  type NativeFreeCreationsRoutesDeps,
  nativeFreeCreationsRoutes,
} from './routes/native-free-creations.routes'
import { parentReportAcceptanceRoutes } from './routes/parent-report-acceptance.routes'
import { type PensaRoutesDeps, pensaRoutes } from './routes/pensa.routes'
import { pintaCausalRoutes } from './routes/pinta-causal.routes'
import { pintaLessonDraftRoutes } from './routes/pinta-lesson-draft.routes'
import { pintaPaletteWriteRoutes } from './routes/pinta-palette-writes.routes'
import { profileCapacityRoutes } from './routes/profile-capacity.routes'
import { profileMergeRoutes } from './routes/profile-merge.routes'
import { scholarshipRoutes } from './routes/scholarship.routes'
import { type SchoolAccessRoutesDeps, schoolAccessRoutes } from './routes/school-access.routes'
import { type SchoolContentRoutesDeps, schoolContentRoutes } from './routes/school-content.routes'
import {
  type SchoolLessonCreationsRoutesDeps,
  schoolLessonCreationsRoutes,
} from './routes/school-lesson-creations.routes'
import {
  type SchoolLessonDeliveriesRoutesDeps,
  schoolLessonDeliveriesRoutes,
} from './routes/school-lesson-deliveries.routes'
import {
  type SchoolOriginLessonCreationsRoutesDeps,
  schoolOriginLessonCreationsRoutes,
} from './routes/school-origin-lesson-creations.routes'
import {
  type SchoolOriginLessonDeliveriesRoutesDeps,
  schoolOriginLessonDeliveriesRoutes,
} from './routes/school-origin-lesson-deliveries.routes'
import { type SchoolStudentRoutesDeps, schoolStudentRoutes } from './routes/school-student.routes'
import {
  type SchoolTeachingRoutesDeps,
  schoolTeachingRoutes,
} from './routes/school-teaching.routes'
import {
  type SchoolWallSourceRoutesDeps,
  schoolWallSourceRoutes,
} from './routes/school-wall-source.routes'
import { schoolWorkshopHelpRoutes } from './routes/school-workshop-help.routes'
import {
  type SchoolWorkshopsRoutesDeps,
  schoolWorkshopsRoutes,
} from './routes/school-workshops.routes'
import {
  type StudentTestRunsRoutesDeps,
  studentTestRunsRoutes,
} from './routes/student-test-runs.routes'
import { studioAiAccountRoutes } from './routes/studio-ai-account.routes'
import { studioAiUsageRoutes } from './routes/studio-ai-usage.routes'
import { studioBuilderRoutes } from './routes/studio-builder.routes'
import { studioHostedPlayRoutes } from './routes/studio-hosted-play.routes'
import { studioMultiplayerRoomRuntimeRoutes } from './routes/studio-multiplayer-room-runtime.routes'
import { studioPublicRuntimeRoutes } from './routes/studio-public-runtime.routes'
import { studioPythonAnalysisRoutes } from './routes/studio-python-analysis.routes'
import { studioSealedWriteRoutes } from './routes/studio-sealed-writes.routes'
import { supportRoutingRoutes } from './routes/support-routing.routes'
import { type WebhooksRoutesDeps, webhooksRoutes } from './routes/webhooks.routes'

export interface HttpDeps {
  stopPlanReminder?: (token: string) => Promise<boolean>
  parentReportAcceptance?: Parameters<typeof parentReportAcceptanceRoutes>[0]
  guardianProgress?: Parameters<typeof guardianProgressRoutes>[0]
  /** Os pedidos do Mural do Explorador: a criança pede, o responsável decide (11/12/2026). */
  muralPedidos?: Parameters<typeof muralPedidosRoutes>[0]
  /** As imagens exportadas das criações (o Meu acervo do Construtor, 11/12/2026). */
  creationExports?: Parameters<typeof creationExportsRoutes>[0]
  /** "Trazer arquivo para a criança" (Criações, 16/12/2026): o lado da criança. */
  creationDrops?: Parameters<typeof creationDropsRoutes>[0]
  /** P1-03: direitos positivos (S2S, equipe e responsável). */
  accessRightsInternal?: Parameters<typeof accessRightsInternalRoutes>[0]
  /** Etapa 5.1 do Multiplayer: quem pode hospedar, pela regra do editor (S2S, token próprio). */
  multiplayerHosting?: Parameters<typeof multiplayerHostingRoutes>[0]
  accessRightsAdmin?: Parameters<typeof accessRightsAdminRoutes>[0]
  familyAccess?: Parameters<typeof familyAccessRoutes>[0]
  /** P1-02: fontes da família para a criação de perfil (D2 atestado pelo Auth). */
  familyProfileSources?: Parameters<typeof familyProfileSourcesRoutes>[0]
  adultRemovalPeer?: Parameters<typeof adultRemovalPeerRoutes>[0]
  /** Exclusão definitiva do perfil da criança (lote 3). */
  learnerRemovalPeer?: Parameters<typeof learnerRemovalPeerRoutes>[0]
  /** Lote M do Sistema Zero Escola: o par Members da junção do perfil da escola no da família. */
  profileMergePeer?: Parameters<typeof profileMergeRoutes>[0]
  /** P1-05: entrega de componentes comprados (só o funil, pelo Gateway). */
  commerceFulfillment?: Parameters<typeof commerceFulfillmentRoutes>[0]
  /** P1-09: bolsas próprias (equipe e área dos responsáveis). */
  scholarships?: Parameters<typeof scholarshipRoutes>[0]
  supportRouting?: Parameters<typeof supportRoutingRoutes>[0]
  schoolWorkshopHelp?: Parameters<typeof schoolWorkshopHelpRoutes>[0]
  /** Publicação (melhoria do admin, Lote 8): esteira, qualificação e quem faz cada conteúdo. */
  creationIdeas?: Parameters<typeof creationIdeasRoutes>[0]
  editorial?: Parameters<typeof editorialRoutes>[0]
  /** Trilhas por faixa (T5): faixas, áreas e marcações dos cursos. */
  bandAuthoring?: Parameters<typeof bandAuthoringRoutes>[0]
  /** Trilhas por faixa (U4): o placar da faixa ("XP e liga") e a ficha da criança, para a equipe. */
  adminGamificationBands?: Parameters<typeof adminGamificationBandsRoutes>[0]
  /** Dúvidas das aulas (melhoria do admin, Lote 10): a triagem da equipe. */
  lessonQuestions?: Parameters<typeof lessonQuestionRoutes>[0]
  activityPlayer?: Parameters<typeof activityPlayerRoutes>[0]
  /** Bibliotecas no Família: catálogo, guia e sugestões (Etapa 3). */
  activityGuidance?: Parameters<typeof activityGuidanceRoutes>[0]
  learningHistory?: Parameters<typeof learningHistoryAdminRoutes>[0]
  adminLearningHistory?: Parameters<typeof adminLearningHistoryRoutes>[0]
  hubAccessCheck?: Parameters<typeof hubAccessCheckRoutes>[0]
  activityDemoPrivate?: Parameters<typeof activityDemoPrivateRoutes>[0]
  /** P1-11 F2: a fila de retirada dos arquivos das tentativas. */
  activityAttemptObjects?: Parameters<typeof activityAttemptObjectsRoutes>[0]
  canonicalCreationRetirement?: Parameters<typeof canonicalCreationRetirementRoutes>[0]
  hubModerationDelivery?: Parameters<typeof hubModerationDeliveryRoutes>[0]
  conversationHistory?: Parameters<typeof conversationHistoryAdminRoutes>[0]
  conversations?: Parameters<typeof canonicalConversationRoutes>[0]
  activityLibraryAdmin?: Parameters<typeof activityLibraryAdminRoutes>[0]
  activityLibraryInternal?: Parameters<typeof activityLibraryInternalRoutes>[0]
  activityManifests?: Parameters<typeof activityManifestRoutes>[0]
  activityLearning?: Parameters<typeof activityLearningRoutes>[0]
  activityTrackImport?: Parameters<typeof activityTrackImportRoutes>[0]
  profileCapacity?: Parameters<typeof profileCapacityRoutes>[0]
  arquipelagoCoins?: Parameters<typeof arquipelagoCoinsRoutes>[0]
  arquipelagoInternal?: Parameters<typeof arquipelagoInternalRoutes>[0]
  kidsProfileAdmission?: Parameters<typeof kidsProfileAdmissionRoutes>[0]
  adultCreatorState?: Parameters<typeof adultCreatorStateRoutes>[0]
  adultProfiles?: Parameters<typeof adultProfileRoutes>[0]
  liveMaterials?: LiveMaterialsService
  livePublication?: LivePublicationService
  liveBenefits?: LiveBenefitsPort
  liveWorkspace?: LiveWorkspaceService
  liveRuntime?: AuthorizeLiveRuntimeService
  livePublicationRuntime?: AuthorizeLivePublicationRuntimeService
  publicRuntime?: AuthorizePublicRuntimeService
  /** MP-26: a regra comum dos players hospedados do Mural. */
  hostedPlay?: HostedPlayService
  /** MP-45: o jogo Python da sala de jogo de quem entra. */
  multiplayerRoomRuntime?: AuthorizeMultiplayerRoomRuntimeService
  pythonAnalysis?: AuthorizePythonAnalysisService
  liveMedia?: CloudflareSfuMediaProvider
  liveRecording?: OwnRecordingProvider
  live?: LiveRoutesDeps
  /** Cursos ao vivo (14/10/2026): anotações da professora (fora da sala). */
  liveCourse?: LiveCourseRoutesDeps
  learning: LearningRoutesDeps
  env: Env
  logger: Logger
  accountDeletionFence: AccountDeletionFence
  /** Lote M: o perfil da escola juntado no da família não grava mais (`merged-profile-fence.ts`). */
  mergedProfileFence?: MergedProfileFence
  /** Probe de readiness (`/readyz`): banco alcançável. */
  readiness: ReadinessProbe
  members: MembersRoutesDeps
  pensa: PensaRoutesDeps
  /** O último resultado dos casos de teste por projeto (Arquiteto). */
  studentTestRuns?: StudentTestRunsRoutesDeps
  /** Equipe no Pensa (14/10/2026): equipe, funções, recursos e artes da equipe. */
  creations: CreationsRoutesDeps
  currentOwnedLesson?: Parameters<typeof currentOwnedLessonRoutes>[0]
  /** Molda Cenários: a oficina de cenários 3D. */
  cenarios: CenariosRoutesDeps
  webhooks: WebhooksRoutesDeps
  admin: AdminRoutesDeps
  /**
   * Conjuntos de aulas e evidências (Famílias e Escolas, lote 18). Ausente: as rotas existem e
   * respondem 424 (sem os repositórios montados), com as mesmas guardas.
   */
  lessonSets?: LessonSetsRoutesDeps
  /**
   * Sistema Zero Escola, lote E4: o conteúdo da atividade da escola e as tentativas da biblioteca
   * para o serviço das escolas. Sem ele, as rotas respondem 424 (com as mesmas guardas).
   */
  schoolContent?: SchoolContentRoutesDeps
  /** Oficinas da escola E-5: a turma do live materializada da agenda da escola. */
  schoolWorkshops?: SchoolWorkshopsRoutesDeps
  /**
   * Sistema Zero Escola, lote E6: as vagas e as licenças que o serviço das escolas grava, e a aula
   * da Jornada no tablet da escola. Sem eles, as rotas respondem 424 (com as mesmas guardas).
   */
  schoolAccess?: SchoolAccessRoutesDeps
  /** Trilhas por faixa (G1): o ranking do mês da turma, para o serviço das escolas. */
  classRanking?: Parameters<typeof classRankingRoutes>[0]
  schoolStudent?: SchoolStudentRoutesDeps
  /** C1: os rascunhos da aula da sessão do crachá (transporte privado do member-shell). */
  schoolLessonCreations?: SchoolLessonCreationsRoutesDeps
  /** C2b: a entrega do desenho do Pinta da sessão do crachá (transporte privado do member-shell). */
  schoolLessonDeliveries?: SchoolLessonDeliveriesRoutesDeps
  /** C3b: os rascunhos da aula em casa do perfil assumido da escola (transporte privado). */
  schoolOriginLessonCreations?: SchoolOriginLessonCreationsRoutesDeps
  /**
   * Virada, lote V5: os transportes canônicos de todo sujeito (os rascunhos da aula, as ferramentas
   * livres e o grafo causal do Pinta), escuros antes da V7. Sem eles, as rotas da aula respondem 424
   * e as livres não existem.
   */
  canonicalLessonCreations?: CanonicalLessonCreationsRoutesDeps
  nativeFreeCreations?: NativeFreeCreationsRoutesDeps
  canonicalPintaCausal?: CanonicalPintaCausalRoutesDeps
  /**
   * Virada, lote V7a: a rota privada dos bytes da importação (claim e measure), só com o token
   * interno e o member-shell. Fora do gateway público. Sem ela, a rota não existe.
   */
  creationSourceCutObjects?: CreationSourceCutObjectsRoutesDeps
  /**
   * Virada das criações, lote V7b-admin: a página "Virada das criações" do Admin (inventário,
   * estado e os passos do corte com prévia e aplicação). Sem o Auth, a rota não existe.
   */
  creationCutAdmin?: Parameters<typeof creationSourceCutAdminRoutes>[0]
  /** Revisão do C3b: a entrega do desenho do Pinta em casa desse perfil (transporte privado). */
  schoolOriginLessonDeliveries?: SchoolOriginLessonDeliveriesRoutesDeps
  /** C4: a fonte do jogo do mural da escola (só o serviço das escolas). */
  schoolWallSource?: SchoolWallSourceRoutesDeps
  /** E6: as referências da BNCC de cada aula (editor de curso do Admin). */
  lessonCurriculumRefs?: LessonCurriculumRefsRoutesDeps
  /** A2: a equipe da escola lê as referências da BNCC das aulas atribuídas (G12). */
  schoolCurriculumRefs?: SchoolCurriculumRefsRoutesDeps
  /** A3: o que quem dá aula lê no app Escola (Jornada, aula, Biblioteca Escolar e formação). */
  schoolTeaching?: SchoolTeachingRoutesDeps
  content: ContentRoutesDeps
  coursePublication?: CoursePublicationRoutesDependencies
  coursePromotion?: Parameters<typeof coursePromotionPeerRoutes>[0]
  coursePromotionSource?: Parameters<typeof coursePromotionSourceRoutes>[0]
  internal: InternalRoutesDeps
  /** Ajuda do Pinta: o aluno abre a conversa de recuperação de desenhos (S2S do member-shell). */
  /** "Como fazer": a biblioteca de ajuda do Kids (leitura da criança + autoria do admin). */
  help: HelpRoutesDeps
  adultHelp?: HelpRoutesDeps
}

// Rotas que carregam o projeto do Estúdio (entrega do aluno + autoria do bloco):
// corpo muito maior que os JSONs normais. Recebem o teto `MAX_STUDIO_BODY_BYTES`;
// o resto fica no teto pequeno (anti-DoS por rota, espelha o `maxBodyBytes` da borda).
const STUDIO_SUBMISSION_PATH = /\/(studio-submission|project-check|gallery-commit)$/
const ADMIN_BLOCK_CREATE_PATH = /\/members\/admin\/lessons\/[^/]+\/blocks$/
const ADMIN_BLOCK_UPDATE_PATH = /\/members\/admin\/blocks\/[^/]+$/

/**
 * A entrega do PINTA (e a do MOLDA, 29/11/2026) carrega o documento inteiro, como a do Estúdio,
 * e usa o MESMO teto — que é o do gateway (2 MB): a borda não deixa passar mais, então aceitar
 * mais aqui só trocaria um 413 na frente por um 413 atrás. O teto de NEGÓCIO
 * (`MAX_PINTA_ASSET_CHARS`/`MAX_MOLDA_LESSON_CHARS`) mora no service e é mais apertado de
 * propósito, para a recusa vir com mensagem em vez de código de transporte.
 */
const PINTA_SUBMISSION_PATH = /\/(pinta|molda)-submission$/

/**
 * Objetivos dos desafios do Arquipélago (S2S, fora do gateway): até três projetos privados
 * (inicial, gabarito e candidato), cada um até 1,5 milhão de caracteres. O teto cobre UTF-8;
 * o serviço continua conferindo o orçamento individual, sem ampliar o corpo público do aluno.
 */
const ARQUIPELAGO_OBJECTIVES_PATH =
  /^\/members\/internal\/arquipelago\/objetivos\/(?:analisar|verificar)$/
const ARQUIPELAGO_OBJECTIVES_BODY_BYTES = 16 * 1024 * 1024
const CENARIOS_DOCUMENTO_BODY_BYTES = 8 * 1024 * 1024 + 64 * 1024

// Rotas do Pensa com corpo GRANDE (conversa de turno, artefato jsonb, replace de
// tasks): o teto padrão de 64 KB barraria payloads legítimos. Teto FIXO de 1 MB
// (o gateway já capa em 512 KB na borda — este é o backstop interno, mesmo
// racional do MAX_STUDIO_BODY_BYTES).
const CREATION_PROOF_BODY_BYTES = 2 * 1024 * 1024
const PINTA_CAUSAL_PROOF_PATH =
  /^\/members\/internal\/creations\/pinta\/(?:units\/(?:reserve|attest)|backfill\/attest)$/
const STUDIO_SEALED_PROOF_PATH =
  /^\/members\/internal\/creations\/studio\/seal\/(?:reserve|commit)$/

function bodyLimitForPath(pathname: string, env: Env): number {
  if (pathname === PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH)
    return PARENT_REPORT_COMMAND_MAX_BODY_BYTES
  const freeCreationsLimit = nativeFreeCreationsBodyLimit(pathname)
  if (freeCreationsLimit !== undefined) return freeCreationsLimit
  if (PINTA_CAUSAL_PROOF_PATH.test(pathname) || STUDIO_SEALED_PROOF_PATH.test(pathname))
    return CREATION_PROOF_BODY_BYTES
  // O resumo do pacote (inventário + procedência); o manifesto em si nunca vem no corpo.
  if (pathname === '/members/internal/cenarios/publicacoes/confirmar')
    return MAX_BYTES_DO_RESUMO_DE_PUBLICACAO
  if (pathname === '/members/house') return MORADA_LIMITS.bytes + 1024
  if (pathname === '/members/internal/course-promotions/preview') return 64_000_000
  if (pathname === '/members/admin/python-project-checks/test')
    return SECTION_PYTHON_PROJECT_TEST_BODY_BYTES
  if (pathname === '/members/internal/studio-ai/builder') return 3_004_096
  if (ARQUIPELAGO_OBJECTIVES_PATH.test(pathname)) return ARQUIPELAGO_OBJECTIVES_BODY_BYTES
  if (
    PINTA_SUBMISSION_PATH.test(pathname) ||
    STUDIO_SUBMISSION_PATH.test(pathname) ||
    /^\/members\/lessons\/[^/]+\/blocks\/[^/]+\/studio-runtime$/.test(pathname) ||
    pathname === '/members/admin/studio/authoring-runtime' ||
    pathname === '/members/studio/free-runtime' ||
    // "Meus testes" no Pro: o projeto inteiro e os testes.
    pathname === '/members/studio/student-tests' ||
    // P1-11: a conferência da atividade leva o projeto salvo inteiro.
    /^\/members\/activity-attempts\/[^/]+\/verifications$/.test(pathname) ||
    pathname === '/members/studio/python-analysis' ||
    pathname === '/members/internal/studio/public-runtime' ||
    pathname === '/members/internal/studio/multiplayer-room-runtime' ||
    /^\/members\/live\/workspaces\/[^/]+\/publication-runtime$/.test(pathname) ||
    /^\/members\/live\/workspaces\/[^/]+\/runtime$/.test(pathname) ||
    ADMIN_BLOCK_CREATE_PATH.test(pathname) ||
    ADMIN_BLOCK_UPDATE_PATH.test(pathname) ||
    /^\/members\/admin\/lessons\/[^/]+\/draft$/.test(pathname) ||
    // "Testar agora" dos objetivos: o projeto inicial ou o gabarito inteiro.
    pathname === '/members/admin/project-checks/test' ||
    /^\/members\/admin\/lessons\/[^/]+\/import-(preview|learning)$/.test(pathname) ||
    /^\/members\/admin\/live\/programs(?:\/[^/]+)?$/.test(pathname) ||
    /^\/members\/(?:admin\/)?live\/(?:workspaces\/[^/]+\/(?:commits|accept|return)|templates)$/.test(
      pathname,
    ) ||
    // "Como fazer": rascunho com passos em markdown e o import em lote passam de 64 KB.
    /^\/members\/admin\/help\/tutorials(?:\/[^/]+|\/import)?$/.test(pathname)
  ) {
    return Math.max(env.MAX_STUDIO_BODY_BYTES, env.MAX_REQUEST_BODY_BYTES)
  }
  if (/^\/members\/internal\/(?:adult\/)?pensa\//.test(pathname)) return 1024 * 1024
  // Lote de até 50 decisões do histórico de aulas; o Admin divide lotes maiores (P1-02).
  if (pathname === LEARNING_HISTORY_DECISIONS_PATH) return LEARNING_HISTORY_DECISIONS_BODY_BYTES
  // Rascunho inteiro e revisão com todas as observações de critério (P1-10).
  if (ACTIVITY_DRAFT_SAVE_PATH.test(pathname)) return ACTIVITY_DRAFT_BODY_BYTES
  if (ACTIVITY_REVIEW_PATH.test(pathname)) return ACTIVITY_REVIEW_BODY_BYTES
  if (ACTIVITY_MANIFEST_COMMAND_PATH.test(pathname)) return ACTIVITY_MANIFEST_COMMAND_MAX_BYTES
  if (/^\/members\/admin\/activity-track-import\/(preview|apply)$/.test(pathname))
    return ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536
  if (/^\/members\/activity-attempts\/[^/]+\/interactions$/.test(pathname))
    return ACTIVITY_INTERACTION_REQUEST_MAX_BYTES
  // Uma definição fixada/restauração pode conter o documento inteiro, limitado a 8 MiB.
  if (
    /^\/members\/cenarios\/cenarios\/[^/]+\/lotes$/.test(pathname) ||
    pathname === '/members/internal/cenarios/lotes' ||
    /^\/members\/cenarios\/bibliotecas\/[^/]+\/conjuntos$/.test(pathname) ||
    /^\/members\/cenarios\/conjuntos\/[^/]+\/publicar$/.test(pathname)
  )
    return CENARIOS_DOCUMENTO_BODY_BYTES
  if (/^\/members\/(?:adult\/)?pensa\/projects\/[^/]+\/draft$/.test(pathname)) return 512 * 1024
  // Virada das criações (V7b-admin): o selo da prévia leva o arquivo inteiro do passo (as chaves da
  // classificação e da importação); o mesmo teto da rota do gateway e do esquema da rota.
  if (/^\/members\/admin\/creation-source-cut\/steps\/[a-z]+\/apply$/.test(pathname))
    return CREATION_CUT_ADMIN_APPLY_BODY_BYTES
  return env.MAX_REQUEST_BODY_BYTES
}

/**
 * Monta a app Elysia: teto de corpo (anti-DoS) + captura do corpo bruto (p/ HMAC),
 * tratamento central de erros, Swagger (fora de produção) e as rotas.
 */
export function createServer(deps: HttpDeps) {
  // O teto do Bun.serve é o MAIOR dos limites — o per-rota (mais estrito) é
  // aplicado no `onParse`; senão o Bun cortaria a entrega do Estúdio antes dela.
  const serveCeiling = Math.max(
    MORADA_LIMITS.bytes + 1024,
    deps.coursePromotion ? 64_000_000 : 0,
    SECTION_PYTHON_PROJECT_TEST_BODY_BYTES,
    ARQUIPELAGO_OBJECTIVES_BODY_BYTES,
    CENARIOS_DOCUMENTO_BODY_BYTES,
    deps.env.MAX_REQUEST_BODY_BYTES,
    deps.env.MAX_STUDIO_BODY_BYTES,
    CREATION_PROOF_BODY_BYTES,
    CREATION_CUT_ADMIN_APPLY_BODY_BYTES,
    1024 * 1024,
  )
  const app = new Elysia({
    serve: { maxRequestBodySize: serveCeiling },
  })
    .onRequest(({ request, set }) => {
      const pathname = new URL(request.url).pathname
      const peer = pathname.startsWith('/members/internal/course-promotions/')
      const source = pathname.startsWith('/members/internal/course-promotion-sources/')
      if (!peer && !source) return
      const token = peer ? deps.coursePromotion?.token : deps.coursePromotionSource?.token
      if (
        !token ||
        !safeEqual(
          request.headers.get(peer ? 'x-course-promotion-token' : 'x-course-source-token') ?? '',
          token,
        )
      ) {
        set.status = 401
        return { error: { code: 'UNAUTHORIZED', message: 'Publicação não autorizada' } }
      }
    })
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      const maxBytes = bodyLimitForPath(new URL(request.url).pathname, deps.env)
      const declared = Number(request.headers.get('content-length') ?? '0')
      if (Number.isFinite(declared) && declared > maxBytes) {
        markOversizeBody(request)
        return undefined
      }
      if (contentType?.includes('application/json')) {
        let text: string
        try {
          text = await readTextBodyWithLimit(request, maxBytes, request.signal)
        } catch (error) {
          if (!(error instanceof RequestBodyTooLargeError)) throw error
          markOversizeBody(request)
          return {}
        }
        // Guarda o corpo BRUTO p/ a verificação HMAC dos webhooks.
        setRawBody(request, text)
        return text.length > 0 ? JSON.parse(text) : {}
      }
      return undefined
    })
    // Corpo acima do teto (marcado no onParse) → 413 em TODAS as rotas. `transform`
    // roda just-before-validation (→ 413 antes de 422) e antes do `beforeHandle`. O
    // webhook re-checa antes do HMAC; sem este global, só os webhooks barravam o
    // oversize — as rotas de aluno/admin caíam em validação confusa (422 com `{}`).
    .onTransform({ as: 'global' }, ({ request }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
    })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body, headers } = buildErrorResponse({ code, error, logger: deps.logger })
      set.status = status
      if (headers) Object.assign(set.headers, headers)
      return body
    })
    .onBeforeHandle({ as: 'global' }, async ({ request, headers }) => {
      await assertAccountMutationAllowed({
        method: request.method,
        headers,
        fence: deps.accountDeletionFence,
      })
      await assertMergedProfileMutationAllowed({
        method: request.method,
        headers,
        fence: deps.mergedProfileFence,
      })
    })

  if (deps.env.NODE_ENV !== 'production') {
    app.use(
      swagger({
        path: '/swagger',
        documentation: {
          info: {
            title: 'Sistema Zero — Members API',
            version: '0.1.0',
            description:
              'Área de membros: matrícula/entitlement, cursos (módulos/aulas) e progresso.',
          },
        },
      }),
    )
  }

  // Cada controlador conserva a tipagem de seus handlers e contratos. A composição só
  // precisa do servidor HTTP; nenhum consumidor usa Eden sobre o conjunto das rotas.
  // Registre os plugins na mesma instância e ordem, sem propagar o tipo acumulado
  // entre controladores: essa expansão esgotava o heap de 8 GiB no typecheck.
  if (deps.coursePromotion) app.use(coursePromotionPeerRoutes(deps.coursePromotion))
  if (deps.coursePromotionSource) app.use(coursePromotionSourceRoutes(deps.coursePromotionSource))
  // Registra a mesma instância e ordem sem acumular o tipo Eden de todos os controladores.
  // Cada factory continua validando integralmente seus próprios handlers e contratos.
  app.use(healthRoutes(deps.readiness))
  app.post('/members/public/plan-reminders/stop', async ({ body, set }) => {
    set.headers['cache-control'] = 'no-store'
    if (
      !body ||
      typeof body !== 'object' ||
      !('token' in body) ||
      typeof body.token !== 'string' ||
      body.token.length > 450 ||
      !deps.stopPlanReminder ||
      !(await deps.stopPlanReminder(body.token))
    ) {
      set.status = 404
      return { ok: false }
    }
    return { ok: true }
  })
  app.use(
    parentReportAcceptanceRoutes(
      deps.parentReportAcceptance ?? {
        service: undefined,
        internalToken: deps.members.internalToken,
      },
    ),
  )
  app.use(membersRoutes(deps.members))
  app.use(
    guardianProgressRoutes(
      deps.guardianProgress ?? { service: undefined, internalToken: deps.members.internalToken },
    ),
  )
  app.use(
    muralPedidosRoutes(
      deps.muralPedidos ?? { service: undefined, internalToken: deps.members.internalToken },
    ),
  )
  app.use(
    creationExportsRoutes(
      deps.creationExports ?? { service: undefined, internalToken: deps.members.internalToken },
    ),
  )
  app.use(
    creationDropsRoutes(
      deps.creationDrops ?? { service: undefined, internalToken: deps.members.internalToken },
    ),
  )
  app.use(
    studioAiAccountRoutes({
      service: deps.members.studioAiAccount,
      internalToken: deps.members.internalToken,
    }),
  )
  app.use(
    studioAiUsageRoutes({
      service: deps.members.studioAiUsage,
      internalToken: deps.members.internalToken,
      accessCheck: deps.members.accessCheck,
      adultTools: deps.members.adultTools,
      parentControls: deps.members.parentControls,
    }),
  )
  app.use(learningRoutes(deps.learning))
  app.use(
    studioBuilderRoutes({
      service: deps.members.studioBuilder,
      internalToken: deps.members.internalToken,
      accessCheck: deps.members.accessCheck,
      adultTools: deps.members.adultTools,
    }),
  )
  app.use(pensaRoutes(deps.pensa))
  app.use(pensaRoutes(deps.pensa, 'adult'))
  app.use(
    studioPythonAnalysisRoutes({
      service: deps.pythonAnalysis,
      lesson: deps.members.execution,
      learnerSubject: deps.members.learnerSubject,
      schoolLearningRequest: deps.members.schoolLearningRequest,
      internalToken: deps.env.INTERNAL_API_TOKEN,
    }),
  )
  app.use(
    studioPublicRuntimeRoutes({
      service: deps.publicRuntime,
      internalToken: deps.env.INTERNAL_API_TOKEN,
    }),
  )
  app.use(
    studioHostedPlayRoutes({
      service: deps.hostedPlay,
      internalToken: deps.env.INTERNAL_API_TOKEN,
    }),
  )
  app.use(
    studioMultiplayerRoomRuntimeRoutes({
      service: deps.multiplayerRoomRuntime,
      internalToken: deps.env.INTERNAL_API_TOKEN,
    }),
  )
  app.use(creationsRoutes(deps.creations))
  if (deps.currentOwnedLesson) app.use(currentOwnedLessonRoutes(deps.currentOwnedLesson))
  app.use(pintaLessonDraftRoutes(deps.creations))
  app.use(pintaCausalRoutes(deps.creations))
  app.use(pintaPaletteWriteRoutes(deps.creations))
  app.use(studioSealedWriteRoutes(deps.creations))
  app.use(cenariosRoutes(deps.cenarios))
  app.use(cenariosPublicacoesRoutes(deps.cenarios))
  app.use(deps.adultProfiles ? adultProfileRoutes(deps.adultProfiles) : new Elysia())
  app.use(deps.adultCreatorState ? adultCreatorStateRoutes(deps.adultCreatorState) : new Elysia())
  app.use(
    creationCleanupRoutes({
      cleanup: deps.admin.creationCleanup,
      internalToken: deps.creations.internalToken,
    }),
  )
  app.use(webhooksRoutes(deps.webhooks))
  app.use(adminRoutes(deps.admin))
  app.use(
    deps.adminLearningHistory
      ? adminLearningHistoryRoutes(deps.adminLearningHistory)
      : new Elysia(),
  )
  app.use(
    lessonSetsRoutes(
      deps.lessonSets ?? {
        requireAdminEnabled: deps.admin.requireAdminEnabled,
        internalToken: deps.admin.internalToken,
      },
    ),
  )
  app.use(schoolContentRoutes(deps.schoolContent ?? { internalToken: deps.admin.internalToken }))
  app.use(
    schoolWorkshopsRoutes(deps.schoolWorkshops ?? { internalToken: deps.admin.internalToken }),
  )
  app.use(schoolAccessRoutes(deps.schoolAccess ?? { internalToken: deps.admin.internalToken }))
  app.use(classRankingRoutes(deps.classRanking ?? { internalToken: deps.admin.internalToken }))
  app.use(schoolStudentRoutes(deps.schoolStudent ?? { internalToken: deps.admin.internalToken }))
  app.use(
    schoolLessonCreationsRoutes(
      deps.schoolLessonCreations ?? { internalToken: deps.admin.internalToken },
    ),
  )
  app.use(
    schoolLessonDeliveriesRoutes(
      deps.schoolLessonDeliveries ?? { internalToken: deps.admin.internalToken },
    ),
  )
  app.use(
    schoolOriginLessonCreationsRoutes(
      deps.schoolOriginLessonCreations ?? { internalToken: deps.admin.internalToken },
    ),
  )
  app.use(
    canonicalLessonCreationsRoutes(
      deps.canonicalLessonCreations ?? { internalToken: deps.admin.internalToken },
    ),
  )
  app.use(
    deps.nativeFreeCreations ? nativeFreeCreationsRoutes(deps.nativeFreeCreations) : new Elysia(),
  )
  app.use(
    deps.canonicalPintaCausal
      ? canonicalPintaCausalRoutes(deps.canonicalPintaCausal)
      : new Elysia(),
  )
  app.use(
    deps.creationSourceCutObjects
      ? creationSourceCutObjectsRoutes(deps.creationSourceCutObjects)
      : new Elysia(),
  )
  app.use(
    deps.creationCutAdmin ? creationSourceCutAdminRoutes(deps.creationCutAdmin) : new Elysia(),
  )
  app.use(
    schoolOriginLessonDeliveriesRoutes(
      deps.schoolOriginLessonDeliveries ?? { internalToken: deps.admin.internalToken },
    ),
  )
  app.use(
    schoolWallSourceRoutes(deps.schoolWallSource ?? { internalToken: deps.admin.internalToken }),
  )
  app.use(
    deps.lessonCurriculumRefs
      ? lessonCurriculumRefsRoutes(deps.lessonCurriculumRefs)
      : new Elysia(),
  )
  app.use(
    deps.schoolCurriculumRefs
      ? schoolCurriculumRefsRoutes(deps.schoolCurriculumRefs)
      : new Elysia(),
  )
  app.use(deps.schoolTeaching ? schoolTeachingRoutes(deps.schoolTeaching) : new Elysia())
  app.use(deps.activityLearning ? activityLearningRoutes(deps.activityLearning) : new Elysia())
  app.use(
    deps.activityTrackImport ? activityTrackImportRoutes(deps.activityTrackImport) : new Elysia(),
  )
  app.use(contentRoutes(deps.content))
  app.use(deps.coursePublication ? coursePublicationRoutes(deps.coursePublication) : new Elysia())
  app.use(internalRoutes(deps.internal))
  app.use(deps.hubAccessCheck ? hubAccessCheckRoutes(deps.hubAccessCheck) : new Elysia())
  app.use(
    deps.activityDemoPrivate ? activityDemoPrivateRoutes(deps.activityDemoPrivate) : new Elysia(),
  )
  app.use(
    deps.activityAttemptObjects
      ? activityAttemptObjectsRoutes(deps.activityAttemptObjects)
      : new Elysia(),
  )
  app.use(
    deps.canonicalCreationRetirement
      ? canonicalCreationRetirementRoutes(deps.canonicalCreationRetirement)
      : new Elysia(),
  )
  app.use(
    deps.hubModerationDelivery
      ? hubModerationDeliveryRoutes(deps.hubModerationDelivery)
      : new Elysia(),
  )
  app.use(deps.arquipelagoCoins ? arquipelagoCoinsRoutes(deps.arquipelagoCoins) : new Elysia())
  app.use(
    deps.arquipelagoInternal ? arquipelagoInternalRoutes(deps.arquipelagoInternal) : new Elysia(),
  )
  app.use(
    deps.kidsProfileAdmission
      ? kidsProfileAdmissionRoutes(deps.kidsProfileAdmission)
      : new Elysia(),
  )
  app.use(deps.profileCapacity ? profileCapacityRoutes(deps.profileCapacity) : new Elysia())
  app.use(
    deps.accessRightsInternal
      ? accessRightsInternalRoutes(deps.accessRightsInternal)
      : new Elysia(),
  )
  app.use(deps.accessRightsAdmin ? accessRightsAdminRoutes(deps.accessRightsAdmin) : new Elysia())
  app.use(
    deps.multiplayerHosting ? multiplayerHostingRoutes(deps.multiplayerHosting) : new Elysia(),
  )
  app.use(deps.familyAccess ? familyAccessRoutes(deps.familyAccess) : new Elysia())
  app.use(
    deps.familyProfileSources
      ? familyProfileSourcesRoutes(deps.familyProfileSources)
      : new Elysia(),
  )
  app.use(
    deps.commerceFulfillment ? commerceFulfillmentRoutes(deps.commerceFulfillment) : new Elysia(),
  )
  app.use(deps.adultRemovalPeer ? adultRemovalPeerRoutes(deps.adultRemovalPeer) : new Elysia())
  app.use(
    deps.learnerRemovalPeer ? learnerRemovalPeerRoutes(deps.learnerRemovalPeer) : new Elysia(),
  )
  app.use(deps.profileMergePeer ? profileMergeRoutes(deps.profileMergePeer) : new Elysia())
  app.use(deps.scholarships ? scholarshipRoutes(deps.scholarships) : new Elysia())
  app.use(deps.supportRouting ? supportRoutingRoutes(deps.supportRouting) : new Elysia())
  app.use(
    deps.schoolWorkshopHelp ? schoolWorkshopHelpRoutes(deps.schoolWorkshopHelp) : new Elysia(),
  )
  app.use(deps.creationIdeas ? creationIdeasRoutes(deps.creationIdeas) : new Elysia())
  app.use(deps.editorial ? editorialRoutes(deps.editorial) : new Elysia())
  app.use(deps.bandAuthoring ? bandAuthoringRoutes(deps.bandAuthoring) : new Elysia())
  app.use(
    deps.adminGamificationBands
      ? adminGamificationBandsRoutes(deps.adminGamificationBands)
      : new Elysia(),
  )
  app.use(deps.lessonQuestions ? lessonQuestionRoutes(deps.lessonQuestions) : new Elysia())
  app.use(deps.activityPlayer ? activityPlayerRoutes(deps.activityPlayer) : new Elysia())
  app.use(deps.activityGuidance ? activityGuidanceRoutes(deps.activityGuidance) : new Elysia())
  app.use(deps.learningHistory ? learningHistoryAdminRoutes(deps.learningHistory) : new Elysia())
  app.use(
    deps.conversationHistory
      ? conversationHistoryAdminRoutes(deps.conversationHistory)
      : new Elysia(),
  )
  app.use(deps.conversations ? canonicalConversationRoutes(deps.conversations) : new Elysia())
  app.use(
    deps.activityLibraryAdmin
      ? activityLibraryAdminRoutes(deps.activityLibraryAdmin)
      : new Elysia(),
  )
  app.use(
    deps.activityLibraryInternal
      ? activityLibraryInternalRoutes(deps.activityLibraryInternal)
      : new Elysia(),
  )
  app.use(deps.activityManifests ? activityManifestRoutes(deps.activityManifests) : new Elysia())
  app.use(helpRoutes(deps.help))
  app.use(deps.adultHelp ? helpRoutes(deps.adultHelp, 'adult') : new Elysia())
  app.use(
    deps.live ? liveRoutes({ ...deps.live, publishedLessons: deps.learning.drafts }) : new Elysia(),
  )
  app.use(deps.studentTestRuns ? studentTestRunsRoutes(deps.studentTestRuns) : new Elysia())
  app.use(deps.liveCourse ? liveCourseRoutes(deps.liveCourse) : new Elysia())
  app.use(
    deps.liveWorkspace
      ? liveWorkspaceRoutes({
          workspace: deps.liveWorkspace,
          runtime: deps.liveRuntime,
          // E-7: a educadora do app Escola ajuda pela conferência da delegação de agora.
          ...(deps.live ? { live: deps.live.live } : {}),
          internalToken: deps.env.INTERNAL_API_TOKEN,
          requireAdminEnabled: deps.env.REQUIRE_ADMIN,
        })
      : new Elysia(),
  )
  app.use(
    deps.livePublication
      ? livePublicationRoutes({
          publication: deps.livePublication,
          runtime: deps.livePublicationRuntime,
          benefits: deps.liveBenefits,
          internalToken: deps.env.INTERNAL_API_TOKEN,
        })
      : new Elysia(),
  )
  app.use(
    deps.liveMaterials
      ? liveMaterialsRoutes({
          materials: deps.liveMaterials,
          internalToken: deps.env.INTERNAL_API_TOKEN,
        })
      : new Elysia(),
  )
  app.use(
    deps.liveMedia
      ? liveMediaRoutes({ media: deps.liveMedia, internalToken: deps.env.INTERNAL_API_TOKEN })
      : new Elysia(),
  )
  app.use(
    deps.liveRecording && deps.env.LIVE_RECORDER_TOKEN
      ? liveRecordingRoutes({
          recording: deps.liveRecording,
          token: deps.env.LIVE_RECORDER_TOKEN,
          internalToken: deps.env.INTERNAL_API_TOKEN,
        })
      : new Elysia(),
  )

  return app
}
