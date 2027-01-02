import { InstantSchema } from '@sistemazero/core/contracts'
import { toolCommandSchema } from '@sistemazero/core/course-tools'
import { crisisCommand } from '@sistemazero/core/course-tools/crises'
import { planCommandSchema } from '@sistemazero/core/course-tools/plan-commands'
import { creativeToolAccessRef } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import { CourseHelpRequestSchema } from '@sistemazero/core/learning/course-help'
import {
  LearningCourseDeliveryActorSchema,
  LearningOwnReadReceiptSchema,
  MarkCourseIdeaDoneBodySchema,
  PutCourseNextStepBodySchema,
} from '@sistemazero/core/learning-identity'
import { MoradaHouseSchema } from '@sistemazero/core/morada'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import {
  StudioFreeRuntimeRequestSchema,
  StudioLessonRuntimeRequestSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import { Elysia, t } from 'elysia'
import type { AccessCheckService } from '../../../application/access-check/access-check.service'
import type { ConsumeAiUsageService } from '../../../application/ai-usage/consume-ai-usage.service'
import type { GetAiCreditsService } from '../../../application/ai-usage/get-ai-credits.service'
import type { StudioAiAccountService } from '../../../application/ai-usage/studio-ai-account.service'
import type { StudioAiUsageService } from '../../../application/ai-usage/studio-ai-usage.service'
import type { BuyAvatarPartService } from '../../../application/avatar/buy-avatar-part.service'
import type { EquipAvatarService } from '../../../application/avatar/equip-avatar.service'
import type { GetAvatarService } from '../../../application/avatar/get-avatar.service'
import type { GetAvatarsByProfilesService } from '../../../application/avatar/get-avatars-by-profiles.service'
import type { SetAvatarPhotoService } from '../../../application/avatar/set-avatar-photo.service'
import type { GetGuardianChildBandsService } from '../../../application/children-stats/get-guardian-child-bands.service'
import type { GetGuardianChildrenStatsService } from '../../../application/children-stats/get-guardian-children-stats.service'
import { assertAdultCreativeAccess } from '../../../application/creator-tools/adult-creative-access'
import type { ClaimMissionService } from '../../../application/gamification/claim-mission.service'
import type { ClaimUnitChestService } from '../../../application/gamification/claim-unit-chest.service'
import type { CurrentRankingService } from '../../../application/gamification/current-ranking.service'
import type { GetChallengeService } from '../../../application/gamification/get-challenge.service'
import type { GetGamificationService } from '../../../application/gamification/get-gamification.service'
import type { GetLeagueService } from '../../../application/gamification/get-league.service'
import type { GetMissionsService } from '../../../application/gamification/get-missions.service'
import type { GetRankingLeaderboardService } from '../../../application/gamification/get-ranking-leaderboard.service'
import type { NativeOwnGamificationService } from '../../../application/gamification/native-own-gamification.service'
import type { RecordStudioActivityDayService } from '../../../application/gamification/record-studio-activity-day.service'
import type { RecordStudioRemixService } from '../../../application/gamification/record-studio-remix.service'
import type { SetVacationService } from '../../../application/gamification/set-vacation.service'
import type { GetAttachmentDownloadService } from '../../../application/get-attachment-download/get-attachment-download.service'
import type { RecordMaterialDownloadService } from '../../../application/get-attachment-download/record-material-download.service'
import type { GetCertificateService } from '../../../application/get-certificate/get-certificate.service'
import type { GetCourseProgressService } from '../../../application/get-course-progress/get-course-progress.service'
import type { GetCourseRatingService } from '../../../application/get-course-rating/get-course-rating.service'
import type { GetEbookDownloadService } from '../../../application/get-ebook-download/get-ebook-download.service'
import type { GetMyCourseService } from '../../../application/get-my-course/get-my-course.service'
import type { IssueCertificateService } from '../../../application/issue-certificate/issue-certificate.service'
import type { CourseHelpService } from '../../../application/learning/course-help.service'
import type { LearningCourseRequest } from '../../../application/learning/learning-course-authorization'
import type { LearningExecutionService } from '../../../application/learning/learning-execution.service'
import type { LessonTranscriptsService } from '../../../application/learning/lesson-transcripts.service'
import type { ListCatalogService } from '../../../application/list-catalog/list-catalog.service'
import type { ListMyCoursesService } from '../../../application/list-my-courses/list-my-courses.service'
import type { ParentControlsService } from '../../../application/parent-controls/parent-controls.service'
import type { ParentReportPrefsService } from '../../../application/parent-report/report-prefs.service'
import type { NativeOwnPersonaService } from '../../../application/persona/native-own-persona.service'
import type { GetProfileAllowanceService } from '../../../application/profile-allowance/get-profile-allowance.service'
import type { GetPublicProfileService } from '../../../application/profiles/get-public-profile.service'
import type { BuyMoradaPieceService } from '../../../application/room/buy-morada-piece.service'
import type { BuyRoomItemService } from '../../../application/room/buy-room-item.service'
import type { GetRoomService } from '../../../application/room/get-room.service'
import {
  MoradaConflictError,
  type MoradaHouseService,
} from '../../../application/room/morada-house.service'
import type { SaveRoomService } from '../../../application/room/save-room.service'
import type { SaveCourseRatingService } from '../../../application/save-course-rating/save-course-rating.service'
import type { AuthorizeFreeRuntimeService } from '../../../application/studio/authorize-free-runtime.service'
import type { StudioStudentTestsService } from '../../../application/studio/studio-student-tests.service'
import type { StudioBuilderService } from '../../../application/studio-pro/studio-builder.service'
import type { GetStudioUnlocksService } from '../../../application/studio-unlocks/get-studio-unlocks.service'
import type { TeacherThreadsService } from '../../../application/teacher-threads/teacher-threads.service'
import type { UsageTimeService } from '../../../application/usage-time/usage-time.service'
import type { ZappyHistoryService } from '../../../application/zappy/zappy-history.service'
import type { ZappyKnowledgeService } from '../../../application/zappy/zappy-knowledge.service'
import type { FamilyTrialService } from '../../../domain/access-rights/family-trial'
import { CourseMovedError } from '../../../domain/course/course.errors'
import type { AdultToolGate } from '../../../domain/creator-tools/tool-access'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { StreakFreezeRetiredError } from '../../../domain/gamification/gamification.errors'
import { NativeOwnGamificationUnavailableError } from '../../../domain/gamification/native-own-gamification.errors'
import { LEGACY_ADULT_SUFFIX } from '../../../domain/journey-unification/course-equivalence'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import type { CreationSourceModeReader } from '../../../domain/ports/creation-source-mode.port'
import type { RoomState } from '../../../domain/room/room-catalog'
import type { LearningCourseExecution } from '../../../learning-course-execution.composition'
import {
  assertInternalCaller,
  assertMemberShellConsumer,
  isPrivilegedActor,
  resolveAccountId,
  resolveAdultLearnerId,
  resolveCourseSession,
  resolveDeliveryCourseSession,
  resolveStudentName,
  resolveStudioFreeActor,
  resolveUserId,
  studioAdultActor,
} from '../auth'
import {
  AccessQuery,
  AiUsageConsumeBody,
  AttachmentResolveParams,
  AudienceQuery,
  AvatarConfigBody,
  AvatarPartParams,
  AvatarPhotoBody,
  AvatarsBatchQuery,
  CertificateParams,
  ChildrenStatsQuery,
  CourseListQuery,
  CourseRatingBody,
  EbookResolveParams,
  GamificationQuery,
  LessonIdParams,
  MaterialDownloadBody,
  MissionSlugParams,
  MoldaSubmissionBody,
  ParentChildParams,
  ParentControlsBody,
  ParentReportPrefsBody,
  PensaSubmissionBody,
  PintaSubmissionBody,
  PublicProfileParams,
  parseAccessRefs,
  parseProfileIds,
  QuizAttemptBody,
  QuizAttemptParams,
  RankingQuery,
  RoomItemParams,
  RoomStateBody,
  ShowcasePayloadParams,
  SlugLessonParams,
  SlugParams,
  StudioCarryoverParams,
  StudioLessonContextBody,
  StudioRemixBody,
  StudioSubmissionBody,
  StudioSubmissionParams,
  splitRequestedRefs,
  TrackUnitChestParams,
  UnitChestParams,
  UsageHeartbeatBody,
  VacationBody,
  VideoPositionBody,
  ZappyFeedbackBody,
  ZappyHistoryQuery,
  ZappyInternalQuestionBody,
  ZappyInternalResponseBody,
  ZappyQuestionParams,
} from '../dtos'
import type { LearnerSubjectFactory } from '../learner-subject'
import {
  learningExecutionRequest,
  nativeLearningExecutionRequest,
  type SchoolLearningRequestFactory,
} from '../learning-execution-request'
import { ownPersonaActor, ownPersonaReadActor } from '../own-persona-actor'
import { resolveParentActor as parentActor } from '../parent-actor'
import { withCreationSource } from './creations.routes'

export interface MembersRoutesDeps {
  /**
   * Virada, lote V6: a fonte global das criações. A resposta de `/members/access` (a leitura que
   * toda página de ferramenta faz) leva `creationSource` fora do `legacy`; em `legacy`, a de sempre.
   */
  creationSource?: CreationSourceModeReader
  /**
   * Jornada única (J7): a cópia antiga `-adulto` que mudou para o canônico depois da conversão do
   * histórico. Ausente (testes antigos), nada muda.
   */
  journeyCopies?: {
    movedJourneyCopy(
      slug: string,
    ): Promise<{ courseSlug: string; lessons: Record<string, string> } | null>
  }
  currentRanking?: Pick<CurrentRankingService, 'monthly' | 'league' | 'publicPosition'>
  ownGamification?: NativeOwnGamificationService
  persona?: NativeOwnPersonaService
  /** Sujeito de cada requisição de aula, atestado pelo Auth (etapa 2 da A1+A2). */
  learnerSubject: LearnerSubjectFactory
  schoolLearningRequest?: SchoolLearningRequestFactory
  execution: Pick<
    LearningExecutionService,
    | 'open'
    | 'complete'
    | 'position'
    | 'quiz'
    | 'ownSubmission'
    | 'studioContext'
    | 'submit'
    | 'carryover'
    | 'artSlots'
    | 'showcase'
    | 'lessonRuntime'
  >
  familyTrial?: FamilyTrialService
  courseExecution: {
    parentCatalog: Pick<LearningCourseExecution['parentCatalog'], 'list'>
    collection: Pick<LearningCourseExecution['collection'], 'list'>
    courses: Pick<
      LearningCourseExecution['courses'],
      'detail' | 'schoolDetail' | 'progress' | 'rating' | 'saveRating'
    >
    certificates: Pick<
      LearningCourseExecution['certificates'],
      'state' | 'issue' | 'list' | 'exported'
    >
    downloads: Pick<LearningCourseExecution['downloads'], 'attachment' | 'ebook' | 'material'>
    /** "Minha lista" (Família 1.8): marcador privado, sem acesso nem progresso. */
    saved: Pick<LearningCourseExecution['saved'], 'list' | 'save' | 'remove'>
    /** O próximo passo do adulto num curso (redesenho do Família, 12/12/2026). */
    tools?: Pick<LearningCourseExecution['tools'], 'access'>
    nextStep?: Partial<Pick<LearningCourseExecution['nextStep'], 'list' | 'markIdeaDone'>> &
      Pick<LearningCourseExecution['nextStep'], 'get' | 'put'>
    materialActors: Pick<LearningCourseExecution['materialActors'], 'resolve'>
    /** A dúvida sobre o curso inteiro (Mesa da família, lote 4); sem ela, a rota recusa. */
    help?: Pick<CourseHelpService, 'ask'>
  }
  /** A transcrição dos vídeos da aula, sob demanda (Mesa da família, lote 4). */
  lessonTranscripts?: Pick<LessonTranscriptsService, 'read'>
  /** P1-03: comparação em sombra das ferramentas livres; nunca muda a resposta. */
  accessShadow?: {
    observeTools(profileId: string, legacy: Readonly<Record<string, boolean>>): void
  }
  /** Chaves dos pais por criança; sem elas (testes antigos), nada é desligado. */
  parentControls?: ParentControlsService
  /** Tempo de uso da área da criança (lote 4); sem ele, as rotas recusam. */
  usageTime?: UsageTimeService
  moradaHouse?: MoradaHouseService
  buyMoradaPiece?: BuyMoradaPieceService
  /** Lote FA: as ferramentas do adulto (a faixa Realizador ∪ o que a conta já tinha ganhado). */
  adultTools?: AdultToolGate
  studioAiAccount?: StudioAiAccountService
  studioAiUsage?: StudioAiUsageService
  studioBuilder?: StudioBuilderService
  listMyCourses: ListMyCoursesService
  listCatalog: ListCatalogService
  accessCheck: AccessCheckService
  getMyCourse: GetMyCourseService
  resolveAttachment: GetAttachmentDownloadService
  recordMaterialDownload: RecordMaterialDownloadService
  resolveEbook: GetEbookDownloadService
  getProgress: GetCourseProgressService
  authorizeFreeRuntime?: AuthorizeFreeRuntimeService
  /** "Meus testes" no Pro: os testes da criança no executor do servidor. */
  studioStudentTests?: StudioStudentTestsService
  teacherThreads: TeacherThreadsService
  profileAllowance: GetProfileAllowanceService
  consumeAiUsage: ConsumeAiUsageService
  aiCredits: GetAiCreditsService
  zappy?: ZappyHistoryService
  zappyKnowledge?: ZappyKnowledgeService
  getCertificate: GetCertificateService
  issueCertificate: IssueCertificateService
  getCourseRating: GetCourseRatingService
  saveCourseRating: SaveCourseRatingService
  getGamification: GetGamificationService
  getChallenge: GetChallengeService
  getStudioUnlocks: GetStudioUnlocksService
  getMissions: GetMissionsService
  claimMission: ClaimMissionService
  claimUnitChest: ClaimUnitChestService
  recordRemix: RecordStudioRemixService
  recordStudioActivity: RecordStudioActivityDayService
  setVacation: SetVacationService
  getLeague: GetLeagueService
  getRankingLeaderboard: GetRankingLeaderboardService
  guardianChildrenStats?: GetGuardianChildrenStatsService
  /** Mesa da família (15/12/2026): a faixa de cada criança para a moldura do Família. */
  guardianChildBands?: GetGuardianChildBandsService
  parentReportPrefs: ParentReportPrefsService
  getAvatar: GetAvatarService
  buyAvatarPart: BuyAvatarPartService
  equipAvatar: EquipAvatarService
  setAvatarPhoto: SetAvatarPhotoService
  getAvatarsByProfiles: GetAvatarsByProfilesService
  kidsPeerAccess?: import('../../../application/profiles/kids-peer-access.service').KidsPeerAccessService
  publicPortfolio?: {
    read(
      profileId: string,
      cursor?: string,
    ): Promise<import('@sistemazero/core/hub-access').PublicPortfolioPage | null>
  }
  getPublicProfile: GetPublicProfileService
  getRoom: GetRoomService
  saveRoom: SaveRoomService
  buyRoomItem: BuyRoomItemService
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
}

/**
 * API de consumo do aluno. O `userId` vem do header `x-auth-user-id` (injetado
 * pelo gateway após verificar o JWT) e identifica os DADOS (progresso/XP/comunidade).
 * Em sessão de PERFIL (estilo Netflix) o `x-auth-user-id` é o PERFIL de criança e o
 * gateway injeta também `x-auth-account-id` (a CONTA do responsável) — usado só para
 * resolver o ACESSO/matrícula (`resolveAccountId`; ausente → cai no userId, compat).
 * Todo endpoint de conteúdo exige matrícula ativa (403 sem vazar conteúdo) via
 * `CheckAccessService` dentro dos casos de uso — EXCETO equipe interna
 * (`isPrivilegedActor`): superadmin/admin/staff navegam tudo com chave-mestra virtual.
 * O `onTransform` confirma (em prod) que a chamada veio do gateway (token interno)
 * ANTES da validação do corpo/params — 401 antes de 422, espelhando o HMAC dos webhooks.
 */
/**
 * Jornada única (J7): no Família, o endereço da cópia antiga `-adulto` leva ao curso canônico
 * depois da conversão do histórico (a aula pelo mapa da prova; sem par, o curso).
 */
async function assertCopyNotMoved(deps: MembersRoutesDeps, slug: string, lessonId?: string) {
  // As cópias da Jornada têm o sufixo `-adulto` (seed e cópia para o adulto): os outros cursos não
  // pagam a consulta.
  if (!slug.endsWith(LEGACY_ADULT_SUFFIX)) return
  const moved = await deps.journeyCopies?.movedJourneyCopy(slug)
  if (!moved) return
  const lesson = lessonId
    ? Object.entries(moved.lessons).find(
        ([legacy]) => legacy.toLowerCase() === lessonId.toLowerCase(),
      )?.[1]
    : undefined
  throw new CourseMovedError(moved.courseSlug, lesson)
}

export function membersRoutes(deps: MembersRoutesDeps) {
  const ownPersona = () => {
    if (!deps.persona) throw new LearningIdentityUnavailableError()
    return deps.persona
  }
  const ownGamification = () => {
    if (!deps.ownGamification) throw new NativeOwnGamificationUnavailableError()
    return deps.ownGamification
  }
  const gamificationActor = (
    headers: Record<string, string | undefined>,
    audience?: 'kids' | 'adult',
    /** Só as leituras aceitam a sessão de suporte na área da criança (`ownPersonaReadActor`). */
    use: 'read' | 'write' = 'write',
  ) => {
    resolveUserId(headers)
    const actor = use === 'read' ? ownPersonaReadActor(headers) : ownPersonaActor(headers)
    if (actor.kind === 'learner_profile' && audience === 'adult')
      throw new AccessDeniedError('Use a gamificação do perfil de estudo.')
    return actor
  }
  const learningRequest = (headers: Record<string, string | undefined>) =>
    nativeLearningExecutionRequest(headers, deps.learnerSubject, deps.schoolLearningRequest)
  const courseRequest = (headers: Record<string, string | undefined>): LearningCourseRequest => {
    // A identidade vem primeiro: pedido sem `x-auth-user-id` é 401, não indisponibilidade (503).
    const request = learningExecutionRequest(headers, deps.learnerSubject)
    const expires = InstantSchema.safeParse(headers[SESSION_EXPIRATION_HEADER])
    if (!expires.success) throw new LearningIdentityUnavailableError()
    return {
      ...request,
      actor: {
        ...request.actor,
        sessionExpiresAt: expires.data,
        // Jornada única (J4c): o app e o vínculo de equipe decidem onde o curso vale.
        session: resolveCourseSession(headers),
      },
    }
  }
  const zappyAccess = async (
    headers: Record<string, string | undefined>,
    audience: 'kids' | 'adult' = 'kids',
  ) => {
    if (audience === 'adult') {
      if (headers['x-auth-kids-context']) throw new AccessDeniedError('Use sua conta adulta.')
      return assertAdultCreativeAccess(
        deps,
        {
          userId: resolveUserId(headers),
          accountId: resolveAccountId(headers),
          privileged: isPrivilegedActor(headers),
        },
        'studio',
      )
    }
    if (isPrivilegedActor(headers)) return
    const access = await deps.accessCheck.execute(
      resolveAccountId(headers),
      ['estudio-completo'],
      headers['x-auth-kids-context'] === 'student' ? resolveUserId(headers) : undefined,
    )
    if (
      !access.grants.includes('estudio-completo') &&
      !access.communities.includes('estudio-completo')
    ) {
      throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo')
    }
  }
  const zappy = () => {
    if (!deps.zappy) throw new Error('Zappy não configurado')
    return deps.zappy
  }
  const zappyKnowledge = () => {
    if (!deps.zappyKnowledge) throw new Error('Base de conhecimento do Zappy não configurada')
    return deps.zappyKnowledge
  }
  const zappyWriteAccess = async (
    headers: Record<string, string | undefined>,
    audience: 'kids' | 'adult' = 'kids',
  ) => {
    await zappyAccess(headers, audience)
    if (headers['x-auth-impersonator-id']) {
      throw new AccessDeniedError('Impersonação não pode conversar com o Zappy')
    }
  }
  const requireParentControls = () => {
    if (!deps.parentControls)
      throw new AccessDeniedError('As chaves dos pais ainda não estão disponíveis.')
    return deps.parentControls
  }
  const requireUsageTime = () => {
    if (!deps.usageTime) throw new AccessDeniedError('O tempo de uso ainda não está disponível.')
    return deps.usageTime
  }
  // Só a criança na própria sessão conta tempo: a equipe (passe livre, inclusive no perfil da
  // própria conta) e o suporte (`x-auth-impersonator-id`) olham sem contar nem ser fechados.
  const usageActor = (headers: Record<string, string | undefined>) => ({
    userId: resolveUserId(headers),
    accountId: resolveAccountId(headers),
    firstClock: () => ownGamification().firstUsageClock(gamificationActor(headers, 'kids')),
    counted: headers['x-auth-kids-context'] === 'student' && !headers['x-auth-impersonator-id'],
  })
  const zappyActorAccess = async (actor: {
    userId: string
    accountId: string
    privileged: boolean
    audience?: 'kids' | 'adult'
  }) => {
    if (actor.audience === 'adult') return assertAdultCreativeAccess(deps, actor, 'studio')
    if (actor.privileged) return
    const access = await deps.accessCheck.execute(
      actor.accountId,
      ['estudio-completo'],
      actor.userId,
    )
    if (
      !access.grants.includes('estudio-completo') &&
      !access.communities.includes('estudio-completo')
    ) {
      throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo')
    }
  }
  return (
    new Elysia({ prefix: '/members' })
      .onRequest(({ request, set }) => {
        if (
          /^\/members\/(?:avatar(?:\/photo|\/parts\/[^/]+\/buy)?|room(?:\/items\/[^/]+\/buy)?|house(?:\/buy)?)$/.test(
            new URL(request.url).pathname,
          )
        )
          set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .get('/parents/family-trial', ({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.familyTrial?.(parentActor(headers), 'read') ?? { state: 'hidden' }
      })
      .post(
        '/parents/family-trial',
        ({ headers, set, body }) => {
          set.headers['cache-control'] = 'private, no-store'
          return deps.familyTrial?.(parentActor(headers), body.action) ?? { state: 'hidden' }
        },
        {
          body: t.Object(
            {
              action: t.Union([
                t.Literal('show'),
                t.Literal('activate'),
                t.Literal('remind'),
                t.Literal('mute'),
                t.Literal('resume'),
                t.Literal('dismiss'),
              ]),
            },
            { additionalProperties: false },
          ),
        },
      )
      // Listagens por VITRINE: `?audience=adult|kids` (ausente → adult; inválido → 400).
      .onBeforeHandle(({ headers, query }) => {
        if (query.audience === 'adult') resolveAdultLearnerId(headers)
      })
      .get(
        '/courses',
        ({ headers, query }) =>
          deps.courseExecution.collection.list(
            courseRequest(headers),
            query.audience ?? 'adult',
            query.learner ?? 'child',
          ),
        { query: CourseListQuery },
      )
      // Catálogo "Todos os cursos" (published da audiência + flag hasAccess do aluno).
      .get(
        '/catalog',
        async ({ headers, query, set }) => {
          const userId = resolveUserId(headers)
          const accountId = resolveAccountId(headers)
          const learner = query.learner ?? 'child'
          // Curso para pais é da CONTA do responsável: a sessão de perfil não lista os dele.
          if (learner === 'parents') {
            set.headers['cache-control'] = 'private, no-store'
            if (accountId !== userId) return { courses: [] }
            return deps.courseExecution.parentCatalog.list(
              courseRequest(headers),
              query.audience ?? 'adult',
            )
          }
          return {
            courses: await deps.listCatalog.execute(
              userId,
              isPrivilegedActor(headers),
              query.audience ?? 'adult',
              accountId,
              learner,
              resolveCourseSession(headers),
            ),
          }
        },
        { query: CourseListQuery },
      )
      .get(
        '/internal/commerce/access',
        async ({ headers, query, set }) => {
          if (!deps.internalToken || headers['x-consumer-id'] !== 'funnel') {
            set.status = 403
            return { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }
          }
          return { items: await deps.accessCheck.commerceAccess(query.userId) }
        },
        { query: t.Object({ userId: t.String({ format: 'uuid' }) }) },
      )
      .get('/commerce/access', async ({ headers }) => ({
        items: await deps.accessCheck.commerceAccess(resolveAccountId(headers)),
      }))
      // "Esta CONTA tem acesso a estes produtos?" — gate de produtos que NÃO são
      // curso de trilha (ex.: o Estúdio Completo como produto vendável). Resolve pela
      // CONTA (responsável compra; em sessão de perfil o acesso é da conta) e reporta
      // POR REF: matrícula específica (curso/comunidade) OU chave-mestra da vitrine.
      // Mesmo motor do `/internal/access-check` (que o hub usa S2S), mas fronteado por
      // JWT p/ o app do aluno consumir num Server Component.
      .get(
        '/access',
        async ({ headers, query }) =>
          withCreationSource(
            deps.creationSource,
            (async (): Promise<{ access: Record<string, boolean> }> => {
              // TODA ref pedida volta no mapa: as de formato inválido (que não vão à query)
              // recebem `false` EXPLÍCITO — em vez de sumir e o chamador não distinguir
              // "sem acesso" de "ref descartada".
              const requested = splitRequestedRefs(query.refs)
              // Passe livre da equipe (mesma régua dos cursos): superadmin/admin/staff acessam
              // TODO produto vendável (ex.: o Estúdio Completo) sem matrícula — testar/verificar
              // o Kids como um aluno comprador. O `x-auth-user-role` é confiável (gateway).
              if (isPrivilegedActor(headers)) {
                const access: Record<string, boolean> = {}
                for (const ref of requested) access[ref] = true
                return { access }
              }
              const valid = parseAccessRefs(query.refs)
              const audience = query.audience ?? 'kids'
              const result = await deps.accessCheck.execute(
                resolveAccountId(headers),
                valid.map((ref) => creativeToolAccessRef(ref, audience)),
                audience === 'kids' && headers['x-auth-kids-context'] === 'student'
                  ? resolveUserId(headers)
                  : undefined,
                {
                  adultTools:
                    audience === 'adult' &&
                    !headers['x-auth-kids-context'] &&
                    resolveUserId(headers) === resolveAccountId(headers),
                },
              )
              const validSet = new Set(valid)
              const access: Record<string, boolean> = {}
              // A chave de cursos, sozinha, não libera ferramentas. O serviço já inclui
              // nas comunidades as oficinas cobertas pela assinatura vigente do perfil.
              for (const ref of requested) {
                access[ref] =
                  validSet.has(ref) &&
                  (result.grants.includes(creativeToolAccessRef(ref, audience)) ||
                    result.communities.includes(creativeToolAccessRef(ref, audience)))
              }
              // P1-03: sombra só na sessão da própria criança, depois de decidida a resposta antiga.
              if (
                audience === 'kids' &&
                headers['x-auth-kids-context'] === 'student' &&
                headers['x-auth-impersonator-id'] === undefined
              ) {
                try {
                  deps.accessShadow?.observeTools(resolveUserId(headers), access)
                } catch {
                  // A sombra nunca muda a resposta antiga (identidade incompleta só não é observada).
                }
              }
              return { access }
            })(),
          ),
        { query: AccessQuery },
      )
      // Teto de PERFIS (kids) da CONTA — o app dos pais usa p/ travar o botão
      // "Adicionar" e mostrar "X de Y". Acesso pela CONTA (`resolveAccountId`); equipe
      // interna (privileged) → ilimitado (espelha o bypass do auth ao criar perfil).
      .get('/profile-allowance', async ({ headers }) => {
        if (isPrivilegedActor(headers)) return { maxProfiles: Number.MAX_SAFE_INTEGER }
        return deps.profileAllowance.execute(resolveAccountId(headers))
      })
      // Consome 1 crédito de IA da CONTA (quota diária + mensal — o BFF chama ANTES
      // de cada ida ao provedor de LLM). Keyado pela CONTA (`resolveAccountId`):
      // irmãos da mesma conta kids dividem o teto (o custo é por cliente, não por
      // perfil). Recusa é DOMÍNIO (200 + `allowed:false` + `scope`), não erro —
      // o BFF decide a UX (recado gentil do Zappy / fallback manual). Equipe
      // usa a mesma cota da família paga; a dispensa comercial não cria créditos virtuais.
      .post(
        '/ai-usage/consume',
        async ({ headers, body, query }) => {
          if (query.audience === 'adult') {
            if (headers['x-auth-kids-context']) throw new AccessDeniedError('Use sua conta adulta.')
            await assertAdultCreativeAccess(
              deps,
              {
                userId: resolveUserId(headers),
                accountId: resolveAccountId(headers),
                privileged: isPrivilegedActor(headers),
              },
              body.feature.startsWith('pensa') ? 'pensa' : 'studio',
            )
          }
          // Conversa com IA desligada pelos pais ou pela regra do Zappy da escola (E6): recusa de
          // DOMÍNIO, como a cota (o BFF mostra o recado e não chama o provedor). Nada é consumido.
          // O escopo diz quem desligou (`parent` ou `school`), e a frase vai junto.
          const blocked =
            query.audience !== 'adult' && deps.parentControls
              ? await deps.parentControls.aiChatBlock({
                  userId: resolveUserId(headers),
                  accountId: resolveAccountId(headers),
                  privileged: isPrivilegedActor(headers),
                })
              : null
          if (blocked) {
            const credits = await deps.aiCredits.execute(resolveAccountId(headers), false)
            return {
              allowed: false,
              scope: blocked.by,
              message: blocked.message,
              usedDay: credits.dayLimit - credits.dayRemaining,
              usedMonth: credits.monthLimit - credits.monthRemaining,
              credits,
            }
          }
          return deps.consumeAiUsage.execute(resolveAccountId(headers), body.feature, false)
        },
        { body: AiUsageConsumeBody, query: AudienceQuery },
      )
      // Quanto AINDA resta da ajuda de IA da conta — leitura pura, NÃO consome.
      // Antes disto o único jeito de saber o saldo era chamar o `/consume`, que
      // gasta um crédito para responder: mostrar "restam 13" custava um dos 13.
      // Mesma identidade do consume (a CONTA), então irmãos veem o mesmo número.
      .get(
        '/ai-usage/me',
        async ({ headers, query }) => {
          if (query.audience === 'adult') {
            if (
              headers['x-auth-kids-context'] ||
              resolveUserId(headers) !== resolveAccountId(headers) ||
              !deps.adultTools
            )
              throw new AccessDeniedError('Use sua conta adulta.')
            await deps.adultTools.assert(resolveUserId(headers), 'ai', isPrivilegedActor(headers))
          }
          return deps.aiCredits.execute(resolveAccountId(headers), false)
        },
        { query: AudienceQuery },
      )
      // Histórico do Zappy é isolado por perfil + projeto local. Snapshot/código
      // não atravessam estas rotas e nunca são persistidos no members.
      .get(
        '/zappy/history',
        async ({ headers, query }) => {
          await zappyAccess(headers, query.audience)
          return zappy().history(resolveUserId(headers), query.projectId, query.before)
        },
        { query: ZappyHistoryQuery },
      )
      .delete(
        '/zappy/history',
        async ({ headers, query }) => {
          await zappyWriteAccess(headers, query.audience)
          await zappy().delete(resolveUserId(headers), query.projectId)
          return { ok: true }
        },
        { query: ZappyHistoryQuery },
      )
      .post(
        '/internal/zappy/questions',
        async ({ headers, body }) => {
          assertMemberShellConsumer(headers['x-consumer-id'])
          await zappyActorAccess(body.actor)
          // Pergunta nova só com a conversa liberada pelos pais (completar a já aceita segue).
          const refusal = deps.parentControls
            ? await deps.parentControls.aiChatRefusal(body.actor)
            : null
          if (refusal) throw new AccessDeniedError(refusal)
          return zappy().reserve({
            userId: body.actor.userId,
            accountId: body.actor.accountId,
            projectId: body.projectId,
            clientMessageId: body.clientMessageId,
            question: body.question.trim(),
            programmingLanguage: body.programmingLanguage,
          })
        },
        { body: ZappyInternalQuestionBody },
      )
      .put(
        '/internal/zappy/questions/:id/response',
        async ({ headers, params, body }) => {
          assertMemberShellConsumer(headers['x-consumer-id'])
          await zappyActorAccess(body.actor)
          return zappy().complete({
            userId: body.actor.userId,
            projectId: body.projectId,
            questionId: params.id,
            response: body.response,
            latencyMs: body.latencyMs,
            outcome: body.outcome,
            rejection: body.rejection,
          })
        },
        { params: ZappyQuestionParams, body: ZappyInternalResponseBody },
      )
      .post(
        '/zappy/feedback',
        async ({ headers, body, query }) => {
          await zappyWriteAccess(headers, query.audience)
          return {
            ok: await zappy().feedback(
              resolveUserId(headers),
              body.projectId,
              body.responseId,
              body.useful,
            ),
          }
        },
        { body: ZappyFeedbackBody, query: AudienceQuery },
      )
      .post(
        '/zappy/knowledge/search',
        async ({ headers, body, query }) => {
          await zappyWriteAccess(headers, query.audience)
          return {
            hits: await zappyKnowledge().search({
              userId: resolveUserId(headers),
              accountId: resolveAccountId(headers),
              privileged: isPrivilegedActor(headers),
              audience: query.audience,
              query: body.query,
              limit: body.limit,
            }),
          }
        },
        {
          query: AudienceQuery,
          body: t.Object({
            query: t.String({ minLength: 1, maxLength: 1_000 }),
            limit: t.Optional(t.Integer({ minimum: 1, maximum: 10 })),
          }),
        },
      )
      // Perfil de gamificação do aluno NA VITRINE (`?audience=`, default adult —
      // XP/streak/badges são segregados por audiência) — recurso do PRÓPRIO
      // usuário (sem CheckAccess: qualquer conta ativa; sem perfil → zeros).
      // É do PERFIL (userId) — não usa accountId; o XP é da criança, não da conta.
      // `?ranking=true` inclui a colocação no ranking de XP da mesma vitrine.
      .get('/kids/platform-context', async ({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return ownGamification().platformContext(gamificationActor(headers, 'kids', 'read'))
      })
      .get(
        '/gamification/me',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return ownGamification().me(
            gamificationActor(headers, query.audience, 'read'),
            query.audience,
            query.ranking === 'true',
          )
        },
        { query: GamificationQuery },
      )
      // Paleta do Estúdio livre montada pelo CURRÍCULO (08/2026): a UNIÃO dos blocos
      // dos cursos elegíveis deste PERFIL: bônus Kids concluído ou curso qualificado.
      // Rota ENXUTA e à parte do `/gamification/me` de propósito — a lista pode ter
      // centenas de ids e o `me`
      // é buscado em TODA página do kids; aqui só quem vai montar a paleta paga.
      .get(
        '/studio/unlocks',
        async ({ headers, query }) =>
          query.source === 'course'
            ? deps.getStudioUnlocks.read(resolveUserId(headers), query.audience ?? 'kids', {
                source: 'course',
              })
            : deps.getStudioUnlocks.execute(
                resolveUserId(headers),
                query.audience ?? 'kids',
                resolveAccountId(headers),
                studioAdultActor(headers, query.audience),
              ),
        {
          query: t.Object({ ...AudienceQuery.properties, source: t.Optional(t.Literal('course')) }),
        },
      )
      .get(
        '/studio/free-options',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.authorizeFreeRuntime)
            throw new AccessDeniedError('O ambiente ainda não está disponível.')
          return deps.authorizeFreeRuntime.options(
            resolveStudioFreeActor(headers, query.audience ?? 'kids'),
          )
        },
        { query: AudienceQuery },
      )
      .post(
        '/studio/free-runtime',
        async ({ headers, body, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.authorizeFreeRuntime)
            throw new AccessDeniedError('O ambiente ainda não está disponível.')
          return deps.authorizeFreeRuntime.execute(
            resolveStudioFreeActor(headers, query.audience ?? 'kids'),
            body,
          )
        },
        { body: StudioFreeRuntimeRequestSchema, query: AudienceQuery },
      )
      // "Meus testes" no Pro (proposta aprovada em 20/11/2026): roda os testes da criança no
      // executor do "Verificar projeto" e devolve passou ou não por teste. Nada é guardado.
      .post(
        '/studio/student-tests',
        async ({ headers, body, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.studioStudentTests)
            throw new AccessDeniedError('Os testes do servidor ainda não estão disponíveis.')
          return deps.studioStudentTests.run(
            resolveStudioFreeActor(headers, query.audience ?? 'kids'),
            body,
          )
        },
        {
          body: t.Object({ project: t.Unknown(), tests: t.Array(t.Unknown(), { maxItems: 20 }) }),
          query: AudienceQuery,
        },
      )
      // Desafio do MÊS (game jam): tema determinístico global + `entered` do perfil.
      // A posse (Clube+Estúdio) gateia só a UI (via /members/access); o gate REAL do
      // publish com a tag é o do hub.
      .get(
        '/gamification/challenge',
        async ({ headers, query }) =>
          deps.getChallenge.execute(resolveUserId(headers), query.audience ?? 'kids'),
        { query: AudienceQuery },
      )
      // ── Missões (diárias/semanais/mensais) — recurso do PRÓPRIO perfil ──────
      // Progresso pelo PERFIL (userId); a posse que gateia missões (Clube) pela CONTA
      // (resolveAccountId); equipe (privileged) vê todas as missões gated.
      .get(
        '/gamification/missions/me',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return ownGamification().missions(
            gamificationActor(headers, query.audience, 'read'),
            query.audience,
          )
        },
        { query: AudienceQuery },
      )
      // Resgata o prêmio (XP+moedas) de uma missão concluída (idempotente; 409 se não concluiu).
      .post(
        '/gamification/missions/:slug/claim',
        async ({ headers, params, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return ownGamification().claimMission(
            gamificationActor(headers, query.audience),
            query.audience,
            params.slug,
          )
        },
        { params: MissionSlugParams, query: AudienceQuery },
      )
      // Abre o BAÚ de fim de unidade e paga o prêmio (idempotente; 409 se a unidade
      // ainda não fechou). Até 09/2026 esse XP caía sozinho ao concluir a última
      // aula — agora é a criança que abre.
      .post(
        '/courses/:slug/units/:moduleId/chest/claim',
        async ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return ownGamification().unitChest(
            gamificationActor(headers),
            params.slug,
            params.moduleId,
          )
        },
        { params: UnitChestParams },
      )
      // Marco B (B5): o baú no fim de uma unidade da trilha (só a criança; todos os itens da
      // unidade feitos; abre os baús dos módulos dos cursos dela e grava um por unidade e perfil).
      // Na trilha sem unidades, a "Unidade 1" implícita tem o id da trilha.
      .post(
        '/band-tracks/:id/units/:unitId/chest/claim',
        async ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return ownGamification().trackUnitChest(
            gamificationActor(headers, 'kids'),
            resolveCourseSession(headers),
            params.id,
            params.unitId,
          )
        },
        { params: TrackUnitChestParams },
      )
      // Registra o REMIX de um jogo do Mural ("Fazer a minha versão") — marco de missão
      // gated por estudio-completo. O service valida posse + playId no hub + não-self.
      // Best-effort do lado do cliente: SELF_REMIX é 200 inerte; hub fora → 503.
      .post(
        '/gamification/remix',
        async ({ headers, body, query, set }) => {
          const result = await deps.recordRemix.execute({
            userId: resolveUserId(headers),
            accountId: resolveAccountId(headers),
            audience: query.audience ?? 'kids',
            playId: body.playId,
            privileged: isPrivilegedActor(headers),
          })
          if (!result.recorded && result.reason === 'PLAY_NOT_FOUND') set.status = 404
          else if (
            !result.recorded &&
            (result.reason === 'HUB_UNAVAILABLE' || result.reason === 'AWARD_FAILED')
          ) {
            set.status = 503
          }
          return result
        },
        { body: StudioRemixBody, query: AudienceQuery },
      )
      // XP DIÁRIO de CRIAR no Estúdio (retenção pós-cursos): 1×/dia, MOVE o streak,
      // gated por posse do Estúdio (anti-farm). Sem corpo — é só "criou hoje". O
      // cliente dispara best-effort no autosave; AWARD_FAILED → 503 (ignorado lá).
      .post(
        '/gamification/activity',
        async ({ headers, query, set }) => {
          const result = await deps.recordStudioActivity.execute({
            userId: resolveUserId(headers),
            accountId: resolveAccountId(headers),
            audience: query.audience ?? 'kids',
            privileged: isPrivilegedActor(headers),
          })
          if (!result.recorded) set.status = 503
          return result
        },
        { query: AudienceQuery },
      )
      // O protetor de sequência não é mais vendido (Famílias e Escolas, lote 3): a rota fica para
      // o app antigo receber uma recusa clara (410) em vez de 404. Os já guardados seguem valendo
      // (o protetor grátis do mês e as férias continuam).
      .post(
        '/gamification/streak-freeze/buy',
        () => {
          throw new StreakFreezeRetiredError()
        },
        { query: AudienceQuery },
      )
      // Agenda/limpa as férias (pausa a sequência sem culpa). `from=to=null` limpa.
      .put(
        '/gamification/vacation',
        async ({ headers, body, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return ownGamification().vacation(
            gamificationActor(headers, query.audience),
            query.audience,
            body,
          )
        },
        { body: VacationBody, query: AudienceQuery },
      )
      // Liga semanal: tier (resolvido lazy) + board da coorte por XP da semana.
      .get(
        '/gamification/league/me',
        async ({ headers, query, set }) => {
          if (!deps.currentRanking) throw new LearningIdentityUnavailableError()
          set.headers['cache-control'] = 'private, no-store'
          const league = await deps.currentRanking.league(
            gamificationActor(headers, query.audience),
            query.audience,
            query.view,
          )
          return query.view === 'position'
            ? { tier: league.tier, myPosition: league.myPosition }
            : league
        },
        {
          query: t.Object({ ...AudienceQuery.properties, view: t.Optional(t.Literal('position')) }),
        },
      )
      .get(
        '/gamification/ranking',
        async ({ query, headers }) => {
          if (!deps.currentRanking) throw new LearningIdentityUnavailableError()
          return deps.currentRanking.monthly(gamificationActor(headers, query.audience, 'read'), {
            audience: query.audience,
            limit: query.limit ?? 20,
            cursor: query.cursor,
          })
        },
        { query: RankingQuery },
      )
      // ── Avatar (guarda-roupa por camadas) — recurso do PRÓPRIO perfil ───────
      // Estado: equipado + catálogo (owned/locked/price) + saldo Zappy (a lojinha).
      .get(
        '/avatar',
        async ({ headers, query }) =>
          ownPersona().avatar(ownPersonaReadActor(headers), query.audience),
        { query: AudienceQuery },
      )
      // Compra uma peça PAGA com moedas (idempotente; já possuída → no-op; sem saldo → 402).
      .post(
        '/avatar/parts/:partId/buy',
        async ({ headers, params, query }) =>
          ownPersona().buyAvatar(ownPersonaActor(headers), query.audience, params.partId),
        { params: AvatarPartParams, query: AudienceQuery },
      )
      // Salva a config equipada (ESTRITO: toda peça grátis OU possuída → senão 403/400).
      .put(
        '/avatar',
        async ({ headers, body, query }) => {
          const equipped = await ownPersona().equip(ownPersonaActor(headers), query.audience, {
            slots: body.slots,
            ...(body.filter ? { filter: body.filter } : {}),
            ...(body.framing ? { framing: body.framing } : {}),
          })
          return {
            equipped: equipped.slots,
            style: equipped.style,
            filter: equipped.filter ?? null,
            photoFraming: equipped.photoFraming ?? null,
          }
        },
        { body: AvatarConfigBody, query: AudienceQuery },
      )
      // Salva a URL do snapshot (a "foto" do avatar) — o BFF sobe o PNG p/ o R2 e manda a URL.
      .put(
        '/avatar/photo',
        async ({ headers, body, query }) =>
          ownPersona().photo(ownPersonaActor(headers), query.audience, body.photoUrl),
        { body: AvatarPhotoBody, query: AudienceQuery },
      )
      // Perfil PÚBLICO de OUTRA criança (peer-viewable: qualquer aluno ativo lê). NÃO usa
      // CheckAccess — é recurso público da comunidade; o alvo é o `:profileId` (não o
      // viewer). Só dado de jogo (XP/ranking/conquistas-que-tem/avatar/quarto); o nome é
      // juntado pelo BFF (auth) e a flag dos pais gateia lá (404 se off).
      .get(
        '/profiles/:profileId/public/portfolio',
        async ({ params, query, headers }) => {
          if (!deps.kidsPeerAccess || !deps.publicPortfolio)
            throw new AccessDeniedError('Perfil indisponível.')
          return deps.kidsPeerAccess.read(
            ownPersonaReadActor(headers),
            [params.profileId],
            async (ids) => {
              if (!ids.includes(params.profileId))
                throw new AccessDeniedError('Perfil indisponível.')
              const result = await deps.publicPortfolio!.read(params.profileId, query.cursor)
              if (!result) throw new LearningIdentityUnavailableError()
              return result
            },
          )
        },
        {
          params: PublicProfileParams,
          query: t.Object({ cursor: t.Optional(t.String({ minLength: 1, maxLength: 1024 })) }),
        },
      )
      .get(
        '/profiles/:profileId/public',
        async ({ params, query, headers }) => {
          if (
            query.audience === 'adult' &&
            (resolveUserId(headers) !== resolveAccountId(headers) || headers['x-auth-kids-context'])
          )
            throw new AccessDeniedError('Use sua conta adulta.')
          if ((query.audience ?? 'kids') === 'kids') {
            if (!deps.kidsPeerAccess) throw new AccessDeniedError('Perfil indisponível.')
            return deps.kidsPeerAccess.read(
              ownPersonaReadActor(headers),
              [params.profileId],
              async (ids) => {
                if (!ids.includes(params.profileId))
                  throw new AccessDeniedError('Perfil indisponível.')
                const profile = await deps.getPublicProfile.execute(
                  params.profileId,
                  'kids',
                  resolveUserId(headers),
                  null,
                )
                const ranking =
                  (await deps.currentRanking?.publicPosition(
                    ownPersonaReadActor(headers),
                    params.profileId,
                  )) ?? null
                return { ...profile, ranking }
              },
            )
          }
          return deps.getPublicProfile.execute(
            params.profileId,
            query.audience ?? 'kids',
            // Trilhas por faixa (G1): quem vê (a criança fora do ranking não vê a posição).
            headers['x-auth-user-id'] ? resolveUserId(headers) : undefined,
          )
        },
        { params: PublicProfileParams, query: AudienceQuery },
      )
      // Avatar + NÍVEL em LOTE por profileId (peer-viewable, como o perfil público): o
      // BFF do Clube/Mural pinta rosto+aura de cada autor numa ida (sem N+1). Só dado
      // de jogo (foto do boneco 3D + slug do nível); nome/e-mail nunca passam por aqui.
      // ⚠️ No ADULTO a foto é escolha da pessoa (só sai de quem mostra o perfil, pelo
      // `/adult/profiles/public-identities`): aqui o adulto recebe só a PRÓPRIA (19/10/2026).
      .get(
        '/avatars',
        async ({ query, headers }) => {
          const audience = query.audience ?? 'kids'
          const ids = parseProfileIds(query.ids)
          const viewerId = resolveUserId(headers)
          if (audience === 'kids') {
            if (!deps.kidsPeerAccess) throw new AccessDeniedError('Perfis indisponíveis.')
            return deps.kidsPeerAccess.read(ownPersonaReadActor(headers), ids, async (allowed) => ({
              avatars: await deps.getAvatarsByProfiles.execute([...allowed], audience),
            }))
          }
          return {
            avatars: await deps.getAvatarsByProfiles.execute(
              ids.filter((id) => id === viewerId),
              audience,
            ),
          }
        },
        { query: AvatarsBatchQuery },
      )
      // A lista vem do reconhecimento do navegador no Auth. Apenas o BFF
      // autenticado por HMAC pode pedir as miniaturas, nunca um browser anônimo.
      .post(
        '/internal/device-avatars',
        async ({ headers, body }) => {
          assertMemberShellConsumer(headers['x-consumer-id'])
          return { photos: await deps.getAvatarsByProfiles.photos(body.profileIds, 'kids') }
        },
        {
          body: t.Object({
            profileIds: t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 50 }),
          }),
        },
      )
      .get(
        '/house',
        async ({ headers, query }) =>
          ownPersona().house(ownPersonaReadActor(headers), query.audience),
        { query: AudienceQuery },
      )
      .put(
        '/house',
        async ({ headers, query, body, set }) => {
          const parsed = MoradaHouseSchema.safeParse(body.house)
          if (!parsed.success) {
            set.status = 400
            return {
              code: 'MORADA_INVALID',
              message: 'Casa inválida.',
              issues: parsed.error.issues,
            }
          }
          try {
            return await ownPersona().saveHouse(ownPersonaActor(headers), query.audience, {
              house: parsed.data,
              revision: body.revision,
              scope: body.scope,
            })
          } catch (error) {
            if (error instanceof MoradaConflictError) {
              set.status = 409
              return { code: error.code, message: error.message, current: error.current }
            }
            throw error
          }
        },
        {
          query: AudienceQuery,
          body: t.Object({
            house: t.Unknown(),
            revision: t.Integer({ minimum: 0 }),
            scope: t.Optional(t.Union([t.Literal('room'), t.Literal('house')])),
          }),
        },
      )
      // Compra uma peça PAGA da Morada com moedas (idempotente; sem saldo → 402). O id da peça
      // tem barras (`moveis/sofas/…`): vai no corpo, não no caminho.
      .post(
        '/house/buy',
        async ({ headers, query, body }) =>
          ownPersona().buyHouse(ownPersonaActor(headers), query.audience, body.pieceId),
        {
          query: AudienceQuery,
          body: t.Object({ pieceId: t.String({ minLength: 1, maxLength: 200 }) }),
        },
      )
      // ── Quarto virtual (decore-do-seu-jeito) — recurso do PRÓPRIO perfil ────
      .get(
        '/room',
        async ({ headers, query }) =>
          ownPersona().room(ownPersonaReadActor(headers), query.audience),
        { query: AudienceQuery },
      )
      // Salva o quarto montado (canonicalizado contra o inventário; só itens possuídos).
      .put(
        '/room',
        async ({ headers, body, query }) =>
          ownPersona().saveRoom(
            ownPersonaActor(headers),
            query.audience,
            // `rot`/cores/piso/luz chegam frouxos (number/string) — `canonicalizeRoomState`
            // é o portão (normaliza rot, valida a paleta e a posse). Repassa o corpo inteiro.
            body as RoomState,
          ),
        { body: RoomStateBody, query: AudienceQuery },
      )
      // Compra um item/tema PAGO do quarto com moedas (idempotente; sem saldo → 402).
      .post(
        '/room/items/:itemId/buy',
        async ({ headers, params, query }) =>
          ownPersona().buyRoom(ownPersonaActor(headers), query.audience, params.itemId),
        { params: RoomItemParams, query: AudienceQuery },
      )
      // URL mantida para clientes existentes; cada perfil exige read_progress atual no Auth.
      .get(
        '/parents/children-stats',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const actor = parentActor(headers)
          if (query.audience && query.audience !== 'kids')
            throw new ValidationError('O acompanhamento parental usa somente a área infantil.')
          if (!deps.guardianChildrenStats) throw new ParentAuthorityUnavailableError()
          return deps.guardianChildrenStats.execute(
            actor,
            query.profileIds?.split(',').map((id) => id.trim()) ?? [],
          )
        },
        { query: ChildrenStatsQuery },
      )
      // Mesa da família (15/12/2026): só a faixa de cada criança, para a bolinha do menu do
      // Família. Mesma régua do resumo: `read_progress` atual de cada perfil no Auth.
      .get(
        '/parents/children-bands',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.guardianChildBands) throw new ParentAuthorityUnavailableError()
          return deps.guardianChildBands.execute(
            parentActor(headers),
            query.profileIds?.split(',').map((id) => id.trim()) ?? [],
          )
        },
        { query: ChildrenStatsQuery },
      )
      // Controles por criança: sessão parental atual e manage_consents revalidados no Auth. Lote F:
      // com vaga numa escola, `school` traz a vaga e a regra do Zappy da escola (ausente sem vaga; a
      // vaga que não deu para ler vem como `seatUnavailable`, nunca ausente).
      .get(
        '/parents/children/:profileId/controls',
        async ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const parentControls = requireParentControls()
          const { controls, school } = await parentControls.readWithSchool(
            parentActor(headers),
            params.profileId,
          )
          // Trilhas por faixa (G1): o padrão do ranking pela faixa da idade (`controls.ranking`
          // nulo) e, desde 07/12/2026, se o Zappy está hoje nas ferramentas (só os booleanos).
          const [rankingDefault, zappyInTools] = await Promise.all([
            parentControls.rankingDefault(params.profileId),
            parentControls.zappyInTools(params.profileId),
          ])
          return school
            ? { controls, rankingDefault, zappyInTools, school }
            : { controls, rankingDefault, zappyInTools }
        },
        { params: ParentChildParams },
      )
      .put(
        '/parents/children/:profileId/controls',
        async ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const parentControls = requireParentControls()
          const controls = await parentControls.save(parentActor(headers), params.profileId, body)
          return { controls, rankingDefault: await parentControls.rankingDefault(params.profileId) }
        },
        { params: ParentChildParams, body: ParentControlsBody },
      )
      // Tempo de uso para responsáveis com read_progress atual, sem depender de gestão financeira.
      .get(
        '/parents/children/:profileId/usage',
        async ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const usageTime = requireUsageTime()
          return { usage: await usageTime.childUsage(parentActor(headers), params.profileId) }
        },
        { params: ParentChildParams },
      )
      // Tempo de uso da área da criança (lote 4): o batimento soma e diz se o limite chegou; a
      // leitura (layout) só lê. Quem não conta (equipe, suporte) recebe o estado neutro.
      .post(
        '/usage/heartbeat',
        async ({ headers, body }) =>
          requireUsageTime().heartbeat(usageActor(headers), body.action, body.tabId),
        { body: UsageHeartbeatBody },
      )
      .get('/usage/today', async ({ headers }) => requireUsageTime().today(usageActor(headers)))
      // Preferência do REPORT SEMANAL dos pais (opt-out). Keyada na CONTA — em
      // sessão de perfil o userId é o perfil e não acha pref nenhuma (a criança
      // não desliga o report dos pais); o BFF gateia atrás do portão de senha.
      .get('/parents/report-prefs', async ({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        parentActor(headers)
        return deps.parentReportPrefs.getForCurrentParent(courseRequest(headers))
      })
      .put(
        '/parents/report-prefs',
        async ({ headers, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          parentActor(headers)
          return deps.parentReportPrefs.setForCurrentParent(courseRequest(headers), body.disabled)
        },
        { body: ParentReportPrefsBody },
      )
      // "Minha lista" (proposta Família 1.8): o literal `saved` vence o `:slug` no roteador.
      .get('/courses/saved', ({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.courseExecution.saved.list(courseRequest(headers))
      })
      // "Onde parei" do Seu percurso (Mesa da família, lote 4): as anotações da conta adulta em
      // todos os cursos. O literal `next-steps` vence o `:slug`, como o `saved`.
      .get('/courses/next-steps', ({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        if (!deps.courseExecution.nextStep?.list) throw new LearningIdentityUnavailableError()
        return deps.courseExecution.nextStep.list(courseRequest(headers))
      })
      .get(
        '/courses/:slug',
        async ({ headers, params, query }) => {
          // C2: the badge projects the course only through the school source (the institution
          // contract seat), never through an account license. Adult audience is never school.
          if (headers['x-auth-kids-context'] === 'school') {
            if (query.audience === 'adult' || !deps.schoolLearningRequest)
              throw new LearningIdentityUnavailableError()
            return deps.courseExecution.courses.schoolDetail(
              deps.schoolLearningRequest(headers),
              params.slug,
            )
          }
          if (query.audience === 'adult') await assertCopyNotMoved(deps, params.slug)
          return deps.courseExecution.courses.detail(
            courseRequest(headers),
            params.slug,
            query.audience,
          )
        },
        { params: SlugParams, query: AudienceQuery },
      )
      .get(
        '/courses/:slug/progress',
        ({ headers, params }) =>
          deps.courseExecution.courses.progress(courseRequest(headers), params.slug),
        { params: SlugParams },
      )
      // Classificação do curso (1 por aluno+curso; ver SaveCourseRatingService).
      .get(
        '/courses/:slug/rating',
        ({ headers, params }) =>
          deps.courseExecution.courses.rating(courseRequest(headers), params.slug),
        { params: SlugParams },
      )
      .put(
        '/courses/:slug/rating',
        async ({ headers, params, body }) => {
          return deps.courseExecution.courses.saveRating(courseRequest(headers), params.slug, {
            // Conversão nota↔ratingHalf SÓ aqui (entrada) e no mapper (saída).
            ratingHalf: body.rating * 2,
            comment: body.comment ?? null,
            feedbackAnswers: body.feedbackAnswers ?? null,
          })
        },
        { body: CourseRatingBody, params: SlugParams },
      )
      // Guardar/tirar da "Minha lista": sem corpo, idempotentes, mesma identidade da classificação.
      .put(
        '/courses/:slug/saved',
        ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return deps.courseExecution.saved.save(courseRequest(headers), params.slug)
        },
        { params: SlugParams },
      )
      .delete(
        '/courses/:slug/saved',
        ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return deps.courseExecution.saved.remove(courseRequest(headers), params.slug)
        },
        { params: SlugParams },
      )
      // O próximo passo do adulto (Realizador, 12/12/2026): "Parar e anotar onde parei" e "Leve
      // uma ideia para casa". Só a conta adulta; texto vazio apaga.

      .get(
        '/courses/:slug/tools',
        ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.courseExecution.tools) throw new LearningIdentityUnavailableError()
          return deps.courseExecution.tools.access(courseRequest(headers), params.slug)
        },
        { params: SlugParams },
      )
      .put(
        '/courses/:slug/tools',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.courseExecution.tools) throw new LearningIdentityUnavailableError()
          if (typeof body === 'object' && body && 'action' in body && body.action === 'plan') {
            const plan = planCommandSchema.safeParse(body)
            if (!plan.success) throw new ValidationError('Confira o plano.')
            return deps.courseExecution.tools.access(courseRequest(headers), params.slug, plan.data)
          }
          if (typeof body === 'object' && body && 'action' in body && body.action === 'crisis') {
            const parsed = crisisCommand.safeParse(body)
            if (!parsed.success) throw new ValidationError('Confira as opções.')
            return deps.courseExecution.tools.access(
              courseRequest(headers),
              params.slug,
              parsed.data,
            )
          }
          const cmd = toolCommandSchema.safeParse(body)
          if (!cmd.success) throw new ValidationError('Confira a ficha.')
          return deps.courseExecution.tools.access(courseRequest(headers), params.slug, cmd.data)
        },
        { params: SlugParams, body: t.Unknown() },
      )
      .get(
        '/courses/:slug/next-step',
        ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.courseExecution.nextStep) throw new LearningIdentityUnavailableError()
          return deps.courseExecution.nextStep.get(courseRequest(headers), params.slug)
        },
        { params: SlugParams },
      )
      .put(
        '/courses/:slug/next-step',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.courseExecution.nextStep) throw new LearningIdentityUnavailableError()
          const parsed = PutCourseNextStepBodySchema.safeParse(body)
          if (!parsed.success) throw new ValidationError('Revise a frase do próximo passo.')
          return deps.courseExecution.nextStep.put(courseRequest(headers), params.slug, parsed.data)
        },
        { params: SlugParams, body: t.Unknown() },
      )
      // "Marcar como feita" (e desfazer) da ideia para casa do curso (Mesa da família, lote 4).
      .patch(
        '/courses/:slug/next-step/idea',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.courseExecution.nextStep?.markIdeaDone)
            throw new LearningIdentityUnavailableError()
          const parsed = MarkCourseIdeaDoneBodySchema.safeParse(body)
          if (!parsed.success) throw new ValidationError('Diga se a ideia foi feita.')
          return deps.courseExecution.nextStep.markIdeaDone(
            courseRequest(headers),
            params.slug,
            parsed.data,
          )
        },
        { params: SlugParams, body: t.Unknown() },
      )
      .get(
        '/courses/:slug/lessons/:lessonId',
        async ({ headers, params, query }) => {
          if (query.audience === 'adult')
            await assertCopyNotMoved(deps, params.slug, params.lessonId)
          return deps.execution.open(
            learningRequest(headers),
            params.slug,
            params.lessonId,
            query.audience,
          )
        },
        { params: SlugLessonParams, query: AudienceQuery },
      )
      // "Ler a transcrição" (Mesa da família, lote 4): o texto limpo dos vídeos da aula, lido sob
      // demanda com o MESMO acesso da leitura da aula. Lista vazia = sem transcrição.
      .get(
        '/courses/:slug/lessons/:lessonId/transcripts',
        async ({ headers, params, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.lessonTranscripts) throw new LearningIdentityUnavailableError()
          if (query.audience === 'adult')
            await assertCopyNotMoved(deps, params.slug, params.lessonId)
          return deps.lessonTranscripts.read(
            learningRequest(headers),
            params.slug,
            params.lessonId,
            query.audience,
          )
        },
        { params: SlugLessonParams, query: AudienceQuery },
      )
      // A dúvida sobre o curso inteiro (Mesa da família, lote 4): vai a Recados como a da aula,
      // com o curso e o título do curso, sem aula nem parte.
      .post(
        '/courses/:slug/course-help',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.courseExecution.help) throw new LearningIdentityUnavailableError()
          const parsed = CourseHelpRequestSchema.safeParse(body)
          if (!parsed.success) throw new ValidationError('Escreva a sua dúvida.')
          return deps.courseExecution.help.ask(courseRequest(headers), params.slug, parsed.data)
        },
        { params: SlugParams, body: t.Unknown() },
      )
      // Resolução de download de anexo (consumida SÓ pelo servidor do community —
      // a `storageRef` devolvida nunca deve ser repassada ao browser).
      .get(
        '/courses/:slug/lessons/:lessonId/attachments/:attachmentId/resolve',
        ({ headers, params }) =>
          deps.courseExecution.downloads.attachment(
            courseRequest(headers),
            params.slug,
            params.lessonId,
            params.attachmentId,
          ),
        { params: AttachmentResolveParams },
      )
      .post(
        '/internal/material-downloads',
        async ({ headers, body }) => {
          assertMemberShellConsumer(headers['x-consumer-id'])
          const { actor, requesterAccountId, session, ...command } = body,
            captured = LearningCourseDeliveryActorSchema.parse(actor)
          if (
            (captured.kind === 'learner_profile' ? captured.actor.userId : captured.accountId) !==
            requesterAccountId
          )
            throw new AccessDeniedError()
          // Revisão da A4: a sessão verificada pelo BFF decide onde o curso vale, como nos caminhos
          // com os cabeçalhos da sessão (a trilha do Escola e o canônico da Jornada no Família).
          const request = await deps.courseExecution.materialActors.resolve(
            captured,
            resolveDeliveryCourseSession(captured.kind, session),
          )
          return deps.courseExecution.downloads.material(request, {
            ...command,
            readReceipt: LearningOwnReadReceiptSchema.parse(command.readReceipt),
          })
        },
        { body: MaterialDownloadBody },
      )
      // Resolução do PDF do bloco e-book (mesmo perfil do resolve de anexo:
      // consumida SÓ pelo servidor do community; storageRef nunca vai ao browser).
      .get(
        '/courses/:slug/lessons/:lessonId/blocks/:blockId/ebook/resolve',
        ({ headers, params }) =>
          deps.courseExecution.downloads.ebook(
            courseRequest(headers),
            params.slug,
            params.lessonId,
            params.blockId,
          ),
        { params: EbookResolveParams },
      )
      .post(
        '/lessons/:lessonId/complete',
        async ({ headers, params }) => {
          return deps.execution.complete(learningRequest(headers), params.lessonId)
        },
        { params: LessonIdParams },
      )
      .put(
        '/courses/:slug/lessons/:lessonId/position',
        async ({ headers, params, body }) => {
          return deps.execution.position(
            learningRequest(headers),
            params.slug,
            params.lessonId,
            body.positionSeconds,
          )
        },
        { body: VideoPositionBody, params: SlugLessonParams },
      )
      // Submete o quiz: score no servidor; gabarito SÓ na resposta (nunca no GET).
      .post(
        '/lessons/:lessonId/blocks/:blockId/quiz-attempts',
        async ({ headers, params, body }) => {
          return deps.execution.quiz(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            body.answers,
            body.operationId,
            body.revision,
            body.questionId,
            body.explanation,
          )
        },
        { body: QuizAttemptBody, params: QuizAttemptParams },
      )
      // Entrega do projeto do Estúdio (mesmo JSON do "Exportar projeto"). Upsert por
      // aluno+bloco; destrava a conclusão da aula (gate em mark-lesson-complete).
      .post(
        '/lessons/:lessonId/blocks/:blockId/studio-submission',
        async ({ headers, params, body, request }) => {
          return deps.execution.submit(
            learningRequest(headers),
            { ...body, ...params, kind: 'studio', project: body.project },
            { signal: request.signal },
          )
        },
        { body: StudioSubmissionBody, params: StudioSubmissionParams },
      )
      // GET do MESMO bloco: o projeto que o aluno ENVIOU (save na nuvem). 2ª prioridade ao abrir
      // a aula (depois do rascunho local): num navegador novo, retoma o trabalho enviado. Lazy.
      .get(
        '/lessons/:lessonId/blocks/:blockId/studio-submission',
        async ({ headers, params }) => {
          return deps.execution.ownSubmission(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
          )
        },
        { params: StudioSubmissionParams },
      )
      // Entrega do DESENHO do Pinta. Reusa o mesmo service e a mesma tabela do Estúdio (só o
      // kind exigido e o teto mudam) — ver `SubmissionBlockKind`. Path próprio porque o front
      // pede um ou outro, nunca "o que estiver lá".
      .post(
        '/lessons/:lessonId/blocks/:blockId/pinta-submission',
        async ({ headers, params, body, request }) => {
          return deps.execution.submit(
            learningRequest(headers),
            { ...body, ...params, kind: 'pinta', project: body.asset },
            { signal: request.signal },
          )
        },
        { body: PintaSubmissionBody, params: StudioSubmissionParams },
      )
      // GET do MESMO bloco: o desenho que a criança já enviou (retomar num navegador novo).
      .get(
        '/lessons/:lessonId/blocks/:blockId/pinta-submission',
        async ({ headers, params }) => {
          const { project } = await deps.execution.ownSubmission(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            'pinta',
          )
          // O campo se chama `asset` aqui: quem consome é o bloco de DESENHO, e chamar de
          // "project" obrigaria o front a traduzir o nome de ida e de volta.
          return { asset: project }
        },
        { params: StudioSubmissionParams },
      )
      // Entrega do MODELO 3D do Molda (29/11/2026). O mesmo service e a mesma tabela do Estúdio e
      // do Pinta; o service passa o modelo pelo leitor estrito da geração 2 e guarda o JSON
      // canônico (`sceneToJson`). Sem galeria e sem cadeia nesta versão.
      .post(
        '/lessons/:lessonId/blocks/:blockId/molda-submission',
        async ({ headers, params, body, request }) => {
          return deps.execution.submit(
            learningRequest(headers),
            { ...body, ...params, kind: 'molda', project: body.scene },
            { signal: request.signal },
          )
        },
        { body: MoldaSubmissionBody, params: StudioSubmissionParams },
      )
      // GET do MESMO bloco: o modelo que a criança já enviou (retomar num navegador novo).
      .get(
        '/lessons/:lessonId/blocks/:blockId/molda-submission',
        async ({ headers, params }) => {
          const { project } = await deps.execution.ownSubmission(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            'molda',
          )
          // `scene`, como no corpo do POST: o front do bloco 3D não traduz nome de ida e volta.
          return { scene: project }
        },
        { params: StudioSubmissionParams },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/pensa-submission',
        ({ headers, params, body, request }) =>
          deps.execution.submit(
            learningRequest(headers),
            { ...body, ...params, kind: 'pensa', project: body.board },
            { signal: request.signal },
          ),
        { body: PensaSubmissionBody, params: StudioSubmissionParams },
      )
      .get(
        '/lessons/:lessonId/blocks/:blockId/pensa-submission',
        async ({ headers, params }) => {
          const { project } = await deps.execution.ownSubmission(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            'pensa',
          )
          return { board: project }
        },
        { params: StudioSubmissionParams },
      )
      // Carrega o projeto da aula contínua anterior (mesma cadeia) p/ semear o editor
      // na 1ª abertura. Lazy: o front só chama quando o bloco tem `chain` e não há
      // rascunho local. `{ project: null }` = 1ª da cadeia / não enviou / independente.
      .get(
        '/lessons/:lessonId/blocks/:blockId/studio-carryover',
        ({ headers, params }) =>
          deps.execution.carryover(learningRequest(headers), params.lessonId, params.blockId),
        { params: StudioCarryoverParams },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/studio-context',
        async ({ headers, params, body, query }) => {
          return deps.execution.studioContext(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            query.audience ?? 'kids',
            body?.confirm,
          )
        },
        { params: StudioCarryoverParams, body: StudioLessonContextBody, query: AudienceQuery },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/studio-runtime',
        ({ headers, params, body, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return deps.execution.lessonRuntime(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            query.audience ?? 'kids',
            body,
          )
        },
        {
          params: StudioCarryoverParams,
          body: StudioLessonRuntimeRequestSchema,
          query: AudienceQuery,
        },
      )
      // O mesmo carryover, para o bloco de DESENHO. Cadeia de Pinta e cadeia de Estúdio são
      // independentes mesmo com o mesmo nome — o kind entra na busca.
      .get(
        '/lessons/:lessonId/blocks/:blockId/pinta-carryover',
        async ({ headers, params }) => {
          const { project } = await deps.execution.carryover(
            learningRequest(headers),
            params.lessonId,
            params.blockId,
            'pinta',
          )
          return { asset: project }
        },
        { params: StudioCarryoverParams },
      )
      // Os desenhos que o bloco de Estúdio importa (vagas de arte): para cada vaga, a última
      // entrega do PRÓPRIO perfil no bloco de Pinta que a preenche. Lazy como o carryover:
      // o member-shell chama ao montar o projeto do bloco.
      .get(
        '/lessons/:lessonId/blocks/:blockId/art-slots',
        ({ headers, params }) =>
          deps.execution.artSlots(learningRequest(headers), params.lessonId, params.blockId),
        { params: StudioCarryoverParams },
      )
      // Payload AUTORITATIVO da vitrine (Mural): o BFF chama no clique "Publicar no
      // Mural" p/ montar o post (título/resumo do admin) sem confiar no cliente.
      // `{ eligible:false }` = bloco não é vitrine / desabilitado / aluno não enviou.
      .get(
        '/lessons/:lessonId/blocks/:blockId/showcase-payload',
        ({ headers, params }) =>
          deps.execution.showcase(learningRequest(headers), params.lessonId, params.blockId),
        { params: ShowcasePayloadParams },
      )
      // Estado do bloco certificado p/ a UI (emitir vs baixar): `eligible` (aulas
      // anteriores concluídas) + `issued`/serial/data se já emitido.
      .get(
        '/lessons/:lessonId/blocks/:blockId/certificate',
        ({ headers, params }) =>
          deps.courseExecution.certificates.state(
            courseRequest(headers),
            params.lessonId,
            params.blockId,
          ),
        { params: CertificateParams },
      )
      // Emite o certificado (idempotente por aluno+curso). O nome do aluno vem dos
      // Auth atual do perfil Kids ou dos headers confiáveis da conta adulta, nunca do corpo. Devolve o
      // registro + a config do bloco (o BFF monta o PDF). 409 se não elegível.
      .post(
        '/lessons/:lessonId/blocks/:blockId/certificate',
        ({ headers, params }) =>
          deps.courseExecution.certificates.issue(
            courseRequest(headers),
            params.lessonId,
            params.blockId,
            resolveStudentName(headers),
          ),
        { params: CertificateParams },
      )
      .get(
        '/certificates',
        ({ headers, query }) => {
          if (Boolean(query.afterIssuedAt) !== Boolean(query.afterId))
            throw new ValidationError('Cursor de certificados incompleto.')
          return deps.courseExecution.certificates.list(
            courseRequest(headers),
            query.afterIssuedAt && query.afterId
              ? { after: { issuedAt: query.afterIssuedAt, id: query.afterId } }
              : undefined,
          )
        },
        {
          query: t.Object({
            afterIssuedAt: t.Optional(t.String()),
            afterId: t.Optional(t.String({ format: 'uuid' })),
          }),
        },
      )
      .get(
        '/certificates/:id/export',
        ({ headers, params }) =>
          deps.courseExecution.certificates.exported(courseRequest(headers), params.id),
        { params: t.Object({ id: t.String({ format: 'uuid' }) }) },
      )
  )
}
