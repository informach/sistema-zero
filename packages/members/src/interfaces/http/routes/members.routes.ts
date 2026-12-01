import { creativeToolAccessRef } from '@sistemazero/core/creations'
import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { MoradaHouseSchema } from '@sistemazero/core/morada'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import {
  StudioFreeRuntimeRequestSchema,
  StudioLessonRuntimeRequestSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import { Elysia, t } from 'elysia'
import type { AccessCheckService } from '../../../application/access-check/access-check.service'
import { assertAdultCreativeAccess } from '../../../application/adult-journey/adult-creative-access'
import type { AdultJourneyService } from '../../../application/adult-journey/adult-journey.service'
import type { ConsumeAiUsageService } from '../../../application/ai-usage/consume-ai-usage.service'
import type { GetAiCreditsService } from '../../../application/ai-usage/get-ai-credits.service'
import type { StudioAiAccountService } from '../../../application/ai-usage/studio-ai-account.service'
import type { StudioAiUsageService } from '../../../application/ai-usage/studio-ai-usage.service'
import type { BuyAvatarPartService } from '../../../application/avatar/buy-avatar-part.service'
import type { EquipAvatarService } from '../../../application/avatar/equip-avatar.service'
import type { GetAvatarService } from '../../../application/avatar/get-avatar.service'
import type { GetAvatarsByProfilesService } from '../../../application/avatar/get-avatars-by-profiles.service'
import type { SetAvatarPhotoService } from '../../../application/avatar/set-avatar-photo.service'
import type { GetChildrenStatsService } from '../../../application/children-stats/get-children-stats.service'
import type { CodePlanPayersService } from '../../../application/code-plan-payers/code-plan-payers.service'
import type { ClaimMissionService } from '../../../application/gamification/claim-mission.service'
import type { ClaimUnitChestService } from '../../../application/gamification/claim-unit-chest.service'
import type { GetChallengeService } from '../../../application/gamification/get-challenge.service'
import type { GetGamificationService } from '../../../application/gamification/get-gamification.service'
import type { GetLeagueService } from '../../../application/gamification/get-league.service'
import type { GetMissionsService } from '../../../application/gamification/get-missions.service'
import type { GetRankingLeaderboardService } from '../../../application/gamification/get-ranking-leaderboard.service'
import type { RecordStudioActivityDayService } from '../../../application/gamification/record-studio-activity-day.service'
import type { RecordStudioRemixService } from '../../../application/gamification/record-studio-remix.service'
import type { SetVacationService } from '../../../application/gamification/set-vacation.service'
import type { GetArtSlotsService } from '../../../application/get-art-slots/get-art-slots.service'
import type { GetAttachmentDownloadService } from '../../../application/get-attachment-download/get-attachment-download.service'
import type { RecordMaterialDownloadService } from '../../../application/get-attachment-download/record-material-download.service'
import type { GetCertificateService } from '../../../application/get-certificate/get-certificate.service'
import type { GetCourseProgressService } from '../../../application/get-course-progress/get-course-progress.service'
import type { GetCourseRatingService } from '../../../application/get-course-rating/get-course-rating.service'
import type { GetEbookDownloadService } from '../../../application/get-ebook-download/get-ebook-download.service'
import type { GetLessonService } from '../../../application/get-lesson/get-lesson.service'
import type { GetMyCourseService } from '../../../application/get-my-course/get-my-course.service'
import type { GetOwnStudioSubmissionService } from '../../../application/get-own-studio-submission/get-own-studio-submission.service'
import type { GetShowcasePayloadService } from '../../../application/get-showcase-payload/get-showcase-payload.service'
import type { GetStudioCarryoverService } from '../../../application/get-studio-carryover/get-studio-carryover.service'
import type { IssueCertificateService } from '../../../application/issue-certificate/issue-certificate.service'
import type { ListCatalogService } from '../../../application/list-catalog/list-catalog.service'
import type { ListMyCoursesService } from '../../../application/list-my-courses/list-my-courses.service'
import type { MarkLessonCompleteService } from '../../../application/mark-lesson-complete/mark-lesson-complete.service'
import {
  AI_CHAT_OFF_MESSAGE,
  type ParentControlsService,
} from '../../../application/parent-controls/parent-controls.service'
import type { ParentReportPrefsService } from '../../../application/parent-report/report-prefs.service'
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
import type { SaveVideoPositionService } from '../../../application/save-video-position/save-video-position.service'
import type { AuthorizeFreeRuntimeService } from '../../../application/studio/authorize-free-runtime.service'
import type { AuthorizeLessonRuntimeService } from '../../../application/studio/authorize-lesson-runtime.service'
import type { OpenLessonStudioService } from '../../../application/studio/open-lesson-studio.service'
import type { StudioStudentTestsService } from '../../../application/studio/studio-student-tests.service'
import type { StudioBuilderService } from '../../../application/studio-pro/studio-builder.service'
import type { GetStudioUnlocksService } from '../../../application/studio-unlocks/get-studio-unlocks.service'
import type { SubmitQuizAttemptService } from '../../../application/submit-quiz-attempt/submit-quiz-attempt.service'
import type { SubmitStudioProjectService } from '../../../application/submit-studio-project/submit-studio-project.service'
import type { TeacherThreadsService } from '../../../application/teacher-threads/teacher-threads.service'
import type { UsageTimeService } from '../../../application/usage-time/usage-time.service'
import type { ZappyHistoryService } from '../../../application/zappy/zappy-history.service'
import type { ZappyKnowledgeService } from '../../../application/zappy/zappy-knowledge.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { StreakFreezeRetiredError } from '../../../domain/gamification/gamification.errors'
import type { RoomState } from '../../../domain/room/room-catalog'
import {
  assertInternalCaller,
  assertMemberShellConsumer,
  isPrivilegedActor,
  resolveAccountId,
  resolveAdultLearnerId,
  resolveKidsStaffPreviewActor,
  resolveStudentName,
  resolveStudioFreeActor,
  resolveUserId,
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
  CodePlanPayersBody,
  CourseListQuery,
  CourseRatingBody,
  EbookResolveParams,
  GamificationQuery,
  IdParams,
  LessonIdParams,
  MaterialDownloadBody,
  MissionSlugParams,
  MoldaSubmissionBody,
  ParentChildParams,
  ParentControlsBody,
  ParentReportPrefsBody,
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
  TeacherThreadPageQuery,
  TeacherThreadReplyBody,
  TeacherThreadsQuery,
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

export interface MembersRoutesDeps {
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
  adultJourney?: AdultJourneyService
  studioAiAccount?: StudioAiAccountService
  studioAiUsage?: StudioAiUsageService
  studioBuilder?: StudioBuilderService
  listMyCourses: ListMyCoursesService
  listCatalog: ListCatalogService
  accessCheck: AccessCheckService
  /**
   * Lote 16: as contas que pagam o plano pelo código (rota interna do `institutions`). Sem ele
   * (testes antigos), a rota responde 404.
   */
  codePlanPayers?: CodePlanPayersService
  getMyCourse: GetMyCourseService
  getLesson: GetLessonService
  resolveAttachment: GetAttachmentDownloadService
  recordMaterialDownload: RecordMaterialDownloadService
  resolveEbook: GetEbookDownloadService
  markComplete: MarkLessonCompleteService
  getProgress: GetCourseProgressService
  savePosition: SaveVideoPositionService
  submitQuiz: SubmitQuizAttemptService
  submitStudio: SubmitStudioProjectService
  getStudioCarryover: GetStudioCarryoverService
  getArtSlots: GetArtSlotsService
  openLessonStudio?: OpenLessonStudioService
  authorizeLessonRuntime?: AuthorizeLessonRuntimeService
  authorizeFreeRuntime?: AuthorizeFreeRuntimeService
  /** "Meus testes" no Pro: os testes da criança no executor do servidor. */
  studioStudentTests?: StudioStudentTestsService
  getOwnStudioSubmission: GetOwnStudioSubmissionService
  teacherThreads: TeacherThreadsService
  getShowcasePayload: GetShowcasePayloadService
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
  childrenStats: GetChildrenStatsService
  parentReportPrefs: ParentReportPrefsService
  getAvatar: GetAvatarService
  buyAvatarPart: BuyAvatarPartService
  equipAvatar: EquipAvatarService
  setAvatarPhoto: SetAvatarPhotoService
  getAvatarsByProfiles: GetAvatarsByProfilesService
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
export function membersRoutes(deps: MembersRoutesDeps) {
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
    const access = await deps.accessCheck.execute(resolveAccountId(headers), ['estudio-completo'])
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
    counted:
      headers['x-auth-kids-context'] === 'student' &&
      !headers['x-auth-impersonator-id'] &&
      !isPrivilegedActor(headers),
  })
  // Só a conta do responsável: o gateway manda `x-auth-account-id` apenas em sessão de perfil.
  const parentActor = (headers: Record<string, string | undefined>) => {
    if (
      headers['x-auth-account-id'] ||
      headers['x-auth-kids-context'] !== 'parent' ||
      headers['x-auth-impersonator-id']
    )
      throw new AccessDeniedError('Use a sessão do responsável na área dos pais.')
    const actor = ParentProfileActorSchema.safeParse({
      userId: resolveUserId(headers),
      sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId],
    })
    if (!actor.success) throw new AccessDeniedError('Entre novamente na área dos responsáveis.')
    return actor.data
  }
  const zappyActorAccess = async (actor: {
    userId: string
    accountId: string
    privileged: boolean
    audience?: 'kids' | 'adult'
  }) => {
    if (actor.audience === 'adult') return assertAdultCreativeAccess(deps, actor, 'studio')
    if (actor.privileged) return
    const access = await deps.accessCheck.execute(actor.accountId, ['estudio-completo'])
    if (
      !access.grants.includes('estudio-completo') &&
      !access.communities.includes('estudio-completo')
    ) {
      throw new AccessDeniedError('Você não tem acesso ao Estúdio Completo')
    }
  }
  return (
    new Elysia({ prefix: '/members' })
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      // Listagens por VITRINE: `?audience=adult|kids` (ausente → adult; inválido → 400).
      .onBeforeHandle(({ headers, query }) => {
        if (query.audience === 'adult') resolveAdultLearnerId(headers)
      })
      .get(
        '/courses',
        async ({ headers, query }) => {
          const userId = resolveUserId(headers)
          const accountId = resolveAccountId(headers)
          const learner = query.learner ?? 'child'
          // Curso para pais é da CONTA do responsável: a sessão de perfil não lista os dele.
          if (learner === 'parents' && accountId !== userId) return { courses: [] }
          return {
            courses: await deps.listMyCourses.execute(
              userId,
              isPrivilegedActor(headers),
              query.audience ?? 'adult',
              accountId,
              learner,
            ),
          }
        },
        { query: CourseListQuery },
      )
      // Catálogo "Todos os cursos" (published da audiência + flag hasAccess do aluno).
      .get(
        '/catalog',
        async ({ headers, query }) => {
          const userId = resolveUserId(headers)
          const accountId = resolveAccountId(headers)
          const learner = query.learner ?? 'child'
          // Curso para pais é da CONTA do responsável: a sessão de perfil não lista os dele.
          if (learner === 'parents' && accountId !== userId) return { courses: [] }
          return {
            courses: await deps.listCatalog.execute(
              userId,
              isPrivilegedActor(headers),
              query.audience ?? 'adult',
              accountId,
              learner,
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
      // Lote 16: "destas contas, quais pagam o plano pelo código?" Só o `institutions` (a borda
      // re-injeta o `x-consumer-id` autenticado pelo HMAC), com o token interno configurado. A
      // resposta é o subconjunto pedido, sem nada do plano.
      .post(
        '/internal/families/code-plan-payers',
        async ({ headers, body, set }) => {
          if (!deps.internalToken || headers['x-consumer-id'] !== 'institutions') {
            set.status = 403
            return { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }
          }
          if (!deps.codePlanPayers) {
            set.status = 404
            return { error: { code: 'NOT_FOUND', message: 'Página não encontrada' } }
          }
          return deps.codePlanPayers.execute(body.accountIds)
        },
        { body: CodePlanPayersBody },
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
        async ({ headers, query }) => {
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
          )
          const validSet = new Set(valid)
          const access: Record<string, boolean> = {}
          // ⚠️ A chave-mestra (`all_courses`/`all_kids_courses`) é SÓ para CURSOS (decisão
          // do usuário). Esta rota gateia PRODUTOS NÃO-CURSO vendidos à parte (Estúdio,
          // e refs de comunidade), que exigem o PRÓPRIO acesso (`community`/matrícula
          // específica) — por isso NÃO aplicamos a chave-mestra aqui. (O acesso a curso
          // continua honrando a chave-mestra, mas pelo caminho do curso, não por esta rota.)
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
        },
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
      // (`isPrivilegedActor`) nunca é recusada, mas o uso é gravado (custo visível).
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
          // Conversa com IA desligada pelos pais: recusa de DOMÍNIO, como a cota (o BFF mostra o
          // recado e não chama o provedor). Nada é consumido.
          if (
            query.audience !== 'adult' &&
            deps.parentControls &&
            !(await deps.parentControls.aiChatAllowed({
              userId: resolveUserId(headers),
              accountId: resolveAccountId(headers),
              privileged: isPrivilegedActor(headers),
            }))
          ) {
            const credits = await deps.aiCredits.execute(resolveAccountId(headers), false)
            return {
              allowed: false,
              scope: 'parent' as const,
              usedDay: credits.dayLimit - credits.dayRemaining,
              usedMonth: credits.monthLimit - credits.monthRemaining,
              credits,
            }
          }
          return deps.consumeAiUsage.execute(
            resolveAccountId(headers),
            body.feature,
            isPrivilegedActor(headers),
          )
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
              !deps.adultJourney
            )
              throw new AccessDeniedError('Use sua conta adulta.')
            await deps.adultJourney.assert(resolveUserId(headers), 'ai', isPrivilegedActor(headers))
          }
          return deps.aiCredits.execute(resolveAccountId(headers), isPrivilegedActor(headers))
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
          if (deps.parentControls && !(await deps.parentControls.aiChatAllowed(body.actor)))
            throw new AccessDeniedError(AI_CHAT_OFF_MESSAGE)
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
      .get(
        '/gamification/me',
        async ({ headers, query }) => {
          const userId = resolveUserId(headers)
          if (query.audience === 'kids' && isPrivilegedActor(headers))
            resolveKidsStaffPreviewActor(headers)
          // XP/streak/badges pelo PERFIL (userId); a coorte do ranking pela CONTA.
          return deps.getGamification.execute(userId, resolveAccountId(headers), {
            audience: query.audience ?? 'adult',
            withRanking: query.ranking === 'true',
            // Equipe não ranqueia (só cliente conta) — o service omite o ranking.
            privileged: isPrivilegedActor(headers),
          })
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
          deps.getStudioUnlocks.execute(
            resolveUserId(headers),
            query.audience ?? 'kids',
            resolveAccountId(headers),
          ),
        { query: AudienceQuery },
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
        async ({ headers, query }) => {
          const audience = query.audience ?? 'kids'
          if (audience === 'kids' && isPrivilegedActor(headers))
            resolveKidsStaffPreviewActor(headers)
          return deps.getMissions.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            audience,
            isPrivilegedActor(headers),
          )
        },
        { query: AudienceQuery },
      )
      // Resgata o prêmio (XP+moedas) de uma missão concluída (idempotente; 409 se não concluiu).
      .post(
        '/gamification/missions/:slug/claim',
        async ({ headers, params, query }) =>
          deps.claimMission.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            query.audience ?? 'kids',
            params.slug,
            isPrivilegedActor(headers),
          ),
        { params: MissionSlugParams, query: AudienceQuery },
      )
      // Abre o BAÚ de fim de unidade e paga o prêmio (idempotente; 409 se a unidade
      // ainda não fechou). Até 09/2026 esse XP caía sozinho ao concluir a última
      // aula — agora é a criança que abre.
      .post(
        '/courses/:slug/units/:moduleId/chest/claim',
        async ({ headers, params }) =>
          deps.claimUnitChest.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            params.slug,
            params.moduleId,
            isPrivilegedActor(headers),
          ),
        { params: UnitChestParams },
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
        async ({ headers, body, query }) =>
          deps.setVacation.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            query.audience ?? 'kids',
            body.from,
            body.to,
          ),
        { body: VacationBody, query: AudienceQuery },
      )
      // Liga semanal: tier (resolvido lazy) + board da coorte por XP da semana.
      .get(
        '/gamification/league/me',
        async ({ headers, query }) =>
          deps.getLeague.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            query.audience ?? 'kids',
            isPrivilegedActor(headers),
          ),
        { query: AudienceQuery },
      )
      .get(
        '/gamification/ranking',
        async ({ query, headers }) =>
          deps.getRankingLeaderboard.execute(resolveUserId(headers), resolveAccountId(headers), {
            audience: query.audience ?? 'adult',
            limit: query.limit ?? 20,
            cursor: query.cursor,
            privileged: isPrivilegedActor(headers),
          }),
        { query: RankingQuery },
      )
      // ── Avatar (guarda-roupa por camadas) — recurso do PRÓPRIO perfil ───────
      // Estado: equipado + catálogo (owned/locked/price) + saldo Zappy (a lojinha).
      .get(
        '/avatar',
        async ({ headers, query }) => {
          const userId = resolveUserId(headers)
          return deps.getAvatar.execute(
            userId,
            query.audience ?? 'kids',
            isPrivilegedActor(headers),
          )
        },
        { query: AudienceQuery },
      )
      // Compra uma peça PAGA com moedas (idempotente; já possuída → no-op; sem saldo → 402).
      .post(
        '/avatar/parts/:partId/buy',
        async ({ headers, params, query }) => {
          const userId = resolveUserId(headers)
          return deps.buyAvatarPart.execute(
            userId,
            query.audience ?? 'kids',
            params.partId,
            isPrivilegedActor(headers),
          )
        },
        { params: AvatarPartParams, query: AudienceQuery },
      )
      // Salva a config equipada (ESTRITO: toda peça grátis OU possuída → senão 403/400).
      .put(
        '/avatar',
        async ({ headers, body, query }) => {
          const userId = resolveUserId(headers)
          const equipped = await deps.equipAvatar.execute(
            userId,
            resolveAccountId(headers),
            query.audience ?? 'kids',
            {
              slots: body.slots,
              ...(body.filter ? { filter: body.filter } : {}),
              ...(body.framing ? { framing: body.framing } : {}),
            },
          )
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
          deps.setAvatarPhoto.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            query.audience ?? 'kids',
            body.photoUrl,
          ),
        { body: AvatarPhotoBody, query: AudienceQuery },
      )
      // Perfil PÚBLICO de OUTRA criança (peer-viewable: qualquer aluno ativo lê). NÃO usa
      // CheckAccess — é recurso público da comunidade; o alvo é o `:profileId` (não o
      // viewer). Só dado de jogo (XP/ranking/conquistas-que-tem/avatar/quarto); o nome é
      // juntado pelo BFF (auth) e a flag dos pais gateia lá (404 se off).
      .get(
        '/profiles/:profileId/public',
        async ({ params, query, headers }) => {
          if (
            query.audience === 'adult' &&
            (resolveUserId(headers) !== resolveAccountId(headers) || headers['x-auth-kids-context'])
          )
            throw new AccessDeniedError('Use sua conta adulta.')
          return deps.getPublicProfile.execute(params.profileId, query.audience ?? 'kids')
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
          return {
            avatars: await deps.getAvatarsByProfiles.execute(
              audience === 'adult' ? ids.filter((id) => id === viewerId) : ids,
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
        async ({ headers, query, set }) => {
          if (!deps.moradaHouse) {
            set.status = 503
            return { code: 'MORADA_UNAVAILABLE', message: 'Casa indisponível.' }
          }
          return deps.moradaHouse.read(resolveUserId(headers), query.audience ?? 'kids')
        },
        { query: AudienceQuery },
      )
      .put(
        '/house',
        async ({ headers, query, body, set }) => {
          if (!deps.moradaHouse) {
            set.status = 503
            return { code: 'MORADA_UNAVAILABLE', message: 'Casa indisponível.' }
          }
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
            return await deps.moradaHouse.save(
              resolveUserId(headers),
              resolveAccountId(headers),
              query.audience ?? 'kids',
              { house: parsed.data, revision: body.revision, scope: body.scope },
            )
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
        async ({ headers, query, body, set }) => {
          if (!deps.buyMoradaPiece) {
            set.status = 503
            return { code: 'MORADA_UNAVAILABLE', message: 'Casa indisponível.' }
          }
          return deps.buyMoradaPiece.execute(
            resolveUserId(headers),
            query.audience ?? 'kids',
            body.pieceId,
            isPrivilegedActor(headers),
          )
        },
        {
          query: AudienceQuery,
          body: t.Object({ pieceId: t.String({ minLength: 1, maxLength: 200 }) }),
        },
      )
      // ── Quarto virtual (decore-do-seu-jeito) — recurso do PRÓPRIO perfil ────
      .get(
        '/room',
        async ({ headers, query }) =>
          deps.getRoom.execute(
            resolveUserId(headers),
            query.audience ?? 'kids',
            isPrivilegedActor(headers),
          ),
        { query: AudienceQuery },
      )
      // Salva o quarto montado (canonicalizado contra o inventário; só itens possuídos).
      .put(
        '/room',
        async ({ headers, body, query }) =>
          deps.saveRoom.execute(
            resolveUserId(headers),
            resolveAccountId(headers),
            query.audience ?? 'kids',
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
          deps.buyRoomItem.execute(
            resolveUserId(headers),
            query.audience ?? 'kids',
            params.itemId,
            isPrivilegedActor(headers),
          ),
        { params: RoomItemParams, query: AudienceQuery },
      )
      // Resumo de progresso dos FILHOS (área dos pais, kids). A conta vem do header
      // confiável `x-auth-user-id` (resolveUserId) — NÃO de query nem de resolveAccountId:
      // em sessão de PERFIL (criança) o userId é o perfil → não bate com nenhum
      // `account_id` → volta vazio (uma criança não enxerga os irmãos). O BFF chama isto
      // atrás do portão de senha; os `profileIds` vêm do auth e o members filtra por conta.
      .get(
        '/parents/children-stats',
        async ({ headers, query }) => {
          const accountId = resolveUserId(headers)
          return {
            children: await deps.childrenStats.execute(
              accountId,
              parseProfileIds(query.profileIds),
              {
                audience: query.audience ?? 'kids',
              },
            ),
          }
        },
        { query: ChildrenStatsQuery },
      )
      // Controles por criança: sessão parental atual e manage_consents revalidados no Auth.
      .get(
        '/parents/children/:profileId/controls',
        async ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const parentControls = requireParentControls()
          return {
            controls: await parentControls.read(parentActor(headers), params.profileId),
          }
        },
        { params: ParentChildParams },
      )
      .put(
        '/parents/children/:profileId/controls',
        async ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const parentControls = requireParentControls()
          return {
            controls: await parentControls.save(parentActor(headers), params.profileId, body),
          }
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
      .get('/parents/report-prefs', async ({ headers }) =>
        deps.parentReportPrefs.get(resolveUserId(headers)),
      )
      .put(
        '/parents/report-prefs',
        async ({ headers, body }) =>
          deps.parentReportPrefs.set(resolveUserId(headers), body.disabled),
        { body: ParentReportPrefsBody },
      )
      .get(
        '/courses/:slug',
        async ({ headers, params, query }) => {
          const userId = resolveUserId(headers)
          return deps.getMyCourse.execute(
            userId,
            params.slug,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
            query.audience,
          )
        },
        { params: SlugParams, query: AudienceQuery },
      )
      .get(
        '/courses/:slug/progress',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.getProgress.execute(
            userId,
            params.slug,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: SlugParams },
      )
      // Classificação do curso (1 por aluno+curso; ver SaveCourseRatingService).
      .get(
        '/courses/:slug/rating',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return {
            rating: await deps.getCourseRating.execute(
              userId,
              params.slug,
              isPrivilegedActor(headers),
              resolveAccountId(headers),
            ),
          }
        },
        { params: SlugParams },
      )
      .put(
        '/courses/:slug/rating',
        async ({ headers, params, body }) => {
          const userId = resolveUserId(headers)
          return deps.saveCourseRating.execute(
            userId,
            params.slug,
            {
              // Conversão nota↔ratingHalf SÓ aqui (entrada) e no mapper (saída).
              ratingHalf: body.rating * 2,
              comment: body.comment ?? null,
              feedbackAnswers: body.feedbackAnswers ?? null,
            },
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { body: CourseRatingBody, params: SlugParams },
      )
      .get(
        '/courses/:slug/lessons/:lessonId',
        async ({ headers, params, query }) => {
          const userId = resolveUserId(headers)
          return deps.getLesson.execute(
            userId,
            params.slug,
            params.lessonId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
            query.audience,
          )
        },
        { params: SlugLessonParams, query: AudienceQuery },
      )
      // Resolução de download de anexo (consumida SÓ pelo servidor do community —
      // a `storageRef` devolvida nunca deve ser repassada ao browser).
      .get(
        '/courses/:slug/lessons/:lessonId/attachments/:attachmentId/resolve',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.resolveAttachment.execute(
            userId,
            params.slug,
            params.lessonId,
            params.attachmentId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: AttachmentResolveParams },
      )
      .post(
        '/internal/material-downloads',
        async ({ headers, body }) => {
          assertMemberShellConsumer(headers['x-consumer-id'])
          return deps.recordMaterialDownload.execute({
            userId: body.actor.userId,
            accountId: body.actor.accountId,
            courseSlug: body.courseSlug,
            lessonId: body.lessonId,
            attachmentId: body.attachmentId,
            blockId: body.blockId,
            itemId: body.itemId,
            expectedRevision: body.expectedRevision,
            expectedStorageRefHash: body.expectedStorageRefHash,
          })
        },
        { body: MaterialDownloadBody },
      )
      // Resolução do PDF do bloco e-book (mesmo perfil do resolve de anexo:
      // consumida SÓ pelo servidor do community; storageRef nunca vai ao browser).
      .get(
        '/courses/:slug/lessons/:lessonId/blocks/:blockId/ebook/resolve',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.resolveEbook.execute(
            userId,
            params.slug,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: EbookResolveParams },
      )
      .post(
        '/lessons/:lessonId/complete',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.markComplete.execute(
            userId,
            params.lessonId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: LessonIdParams },
      )
      .put(
        '/courses/:slug/lessons/:lessonId/position',
        async ({ headers, params, body }) => {
          const userId = resolveUserId(headers)
          return deps.savePosition.execute(
            userId,
            params.slug,
            params.lessonId,
            body.positionSeconds,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { body: VideoPositionBody, params: SlugLessonParams },
      )
      // Submete o quiz: score no servidor; gabarito SÓ na resposta (nunca no GET).
      .post(
        '/lessons/:lessonId/blocks/:blockId/quiz-attempts',
        async ({ headers, params, body }) => {
          const userId = resolveUserId(headers)
          return deps.submitQuiz.execute(
            userId,
            params.lessonId,
            params.blockId,
            body.answers,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
            body.questionId,
          )
        },
        { body: QuizAttemptBody, params: QuizAttemptParams },
      )
      // Entrega do projeto do Estúdio (mesmo JSON do "Exportar projeto"). Upsert por
      // aluno+bloco; destrava a conclusão da aula (gate em mark-lesson-complete).
      .post(
        '/lessons/:lessonId/blocks/:blockId/studio-submission',
        async ({ headers, params, body, request }) => {
          const userId = resolveUserId(headers)
          return deps.submitStudio.execute(userId, params.lessonId, params.blockId, body.project, {
            message: body.message ?? null,
            messageSpoken: body.messageSpoken,
            privileged: isPrivilegedActor(headers),
            accountId: resolveAccountId(headers),
            authorName: resolveStudentName(headers) || null,
            kind: 'studio',
            fingerprint: body.fingerprint ?? null,
            signal: request.signal,
          })
        },
        { body: StudioSubmissionBody, params: StudioSubmissionParams },
      )
      // GET do MESMO bloco: o projeto que o aluno ENVIOU (save na nuvem). 2ª prioridade ao abrir
      // a aula (depois do rascunho local): num navegador novo, retoma o trabalho enviado. Lazy.
      .get(
        '/lessons/:lessonId/blocks/:blockId/studio-submission',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.getOwnStudioSubmission.execute(
            userId,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: StudioSubmissionParams },
      )
      // Entrega do DESENHO do Pinta. Reusa o mesmo service e a mesma tabela do Estúdio (só o
      // kind exigido e o teto mudam) — ver `SubmissionBlockKind`. Path próprio porque o front
      // pede um ou outro, nunca "o que estiver lá".
      .post(
        '/lessons/:lessonId/blocks/:blockId/pinta-submission',
        async ({ headers, params, body }) => {
          const userId = resolveUserId(headers)
          return deps.submitStudio.execute(userId, params.lessonId, params.blockId, body.asset, {
            message: body.message ?? null,
            messageSpoken: body.messageSpoken,
            privileged: isPrivilegedActor(headers),
            accountId: resolveAccountId(headers),
            authorName: resolveStudentName(headers) || null,
            kind: 'pinta',
            fingerprint: body.fingerprint ?? null,
          })
        },
        { body: PintaSubmissionBody, params: StudioSubmissionParams },
      )
      // GET do MESMO bloco: o desenho que a criança já enviou (retomar num navegador novo).
      .get(
        '/lessons/:lessonId/blocks/:blockId/pinta-submission',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          const { project } = await deps.getOwnStudioSubmission.execute(
            userId,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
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
          const userId = resolveUserId(headers)
          return deps.submitStudio.execute(userId, params.lessonId, params.blockId, body.scene, {
            message: body.message ?? null,
            messageSpoken: body.messageSpoken,
            privileged: isPrivilegedActor(headers),
            accountId: resolveAccountId(headers),
            authorName: resolveStudentName(headers) || null,
            kind: 'molda',
            fingerprint: body.fingerprint ?? null,
            signal: request.signal,
          })
        },
        { body: MoldaSubmissionBody, params: StudioSubmissionParams },
      )
      // GET do MESMO bloco: o modelo que a criança já enviou (retomar num navegador novo).
      .get(
        '/lessons/:lessonId/blocks/:blockId/molda-submission',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          const { project } = await deps.getOwnStudioSubmission.execute(
            userId,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
            'molda',
          )
          // `scene`, como no corpo do POST: o front do bloco 3D não traduz nome de ida e volta.
          return { scene: project }
        },
        { params: StudioSubmissionParams },
      )
      // Carrega o projeto da aula contínua anterior (mesma cadeia) p/ semear o editor
      // na 1ª abertura. Lazy: o front só chama quando o bloco tem `chain` e não há
      // rascunho local. `{ project: null }` = 1ª da cadeia / não enviou / independente.
      .get(
        '/lessons/:lessonId/blocks/:blockId/studio-carryover',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.getStudioCarryover.execute(
            userId,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: StudioCarryoverParams },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/studio-context',
        async ({ headers, params, body, query }) => {
          if (!deps.openLessonStudio) throw new Error('Contexto do Estúdio não configurado')
          return deps.openLessonStudio.execute({
            audience: query.audience ?? 'kids',
            userId:
              query.audience === 'adult' ? resolveAdultLearnerId(headers) : resolveUserId(headers),
            accountId: resolveAccountId(headers),
            privileged: isPrivilegedActor(headers),
            lessonId: params.lessonId,
            blockId: params.blockId,
            readOnly: Boolean(headers['x-auth-impersonator-id']),
            confirm: body?.confirm,
          })
        },
        { params: StudioCarryoverParams, body: StudioLessonContextBody, query: AudienceQuery },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/studio-runtime',
        ({ headers, params, body, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.authorizeLessonRuntime)
            throw new AccessDeniedError('O ambiente de execução ainda não está disponível.')
          return deps.authorizeLessonRuntime.execute(
            {
              audience: query.audience ?? 'kids',
              userId:
                query.audience === 'adult'
                  ? resolveAdultLearnerId(headers)
                  : resolveUserId(headers),
              accountId: resolveAccountId(headers),
              privileged: isPrivilegedActor(headers),
              readOnly: Boolean(headers['x-auth-impersonator-id']),
            },
            params,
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
          const userId = resolveUserId(headers)
          const { project } = await deps.getStudioCarryover.execute(
            userId,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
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
        async ({ headers, params }) =>
          deps.getArtSlots.execute(
            resolveUserId(headers),
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          ),
        { params: StudioCarryoverParams },
      )
      // Payload AUTORITATIVO da vitrine (Mural): o BFF chama no clique "Publicar no
      // Mural" p/ montar o post (título/resumo do admin) sem confiar no cliente.
      // `{ eligible:false }` = bloco não é vitrine / desabilitado / aluno não enviou.
      .get(
        '/lessons/:lessonId/blocks/:blockId/showcase-payload',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.getShowcasePayload.execute(
            userId,
            params.lessonId,
            params.blockId,
            isPrivilegedActor(headers),
            resolveAccountId(headers),
          )
        },
        { params: ShowcasePayloadParams },
      )
      // ── Conversas com o professor (canal de retorno) ─────────────────────────
      // Caixa de entrada do aluno + responder + marcar lido + contador do sino. O
      // aluno só RESPONDE a conversas SUAS (posse checada → 404 sem vazar); INICIAR é
      // do professor (Entregas/recado) ou do sistema (Mural). Segregado por vitrine.
      // `unread-count` vem ANTES de `:id` (rota estática não pode cair no param).
      .get(
        '/teacher-threads',
        async ({ headers, query }) => {
          const userId = resolveUserId(headers)
          const limit = query.limit ?? 30
          const offset = query.offset ?? 0
          const page = await deps.teacherThreads.listForStudent(
            userId,
            query.audience ?? 'adult',
            limit + 1,
            offset,
          )
          return {
            threads: page.slice(0, limit),
            nextOffset: page.length > limit ? offset + limit : null,
          }
        },
        { query: TeacherThreadsQuery },
      )
      .get(
        '/teacher-threads/unread-count',
        async ({ headers, query }) => {
          const userId = resolveUserId(headers)
          return deps.teacherThreads.unreadCountForStudent(userId, query.audience ?? 'adult')
        },
        { query: AudienceQuery },
      )
      .get(
        '/teacher-threads/:id',
        async ({ headers, params, query }) => {
          const userId = resolveUserId(headers)
          return deps.teacherThreads.getForStudent(
            userId,
            query.audience ?? 'adult',
            params.id,
            query.before,
          )
        },
        { params: IdParams, query: TeacherThreadPageQuery },
      )
      .post(
        '/teacher-threads/:id/messages',
        async ({ headers, params, query, body }) => {
          const userId = resolveUserId(headers)
          return deps.teacherThreads.studentReply(
            userId,
            query.audience ?? 'adult',
            params.id,
            body.body,
            { spoken: body.spoken },
          )
        },
        { params: IdParams, query: AudienceQuery, body: TeacherThreadReplyBody },
      )
      .post(
        '/teacher-threads/:id/read',
        async ({ headers, params, query }) => {
          const userId = resolveUserId(headers)
          return deps.teacherThreads.markReadByStudent(userId, query.audience ?? 'adult', params.id)
        },
        { params: IdParams, query: AudienceQuery },
      )
      // Estado do bloco certificado p/ a UI (emitir vs baixar): `eligible` (aulas
      // anteriores concluídas) + `issued`/serial/data se já emitido.
      .get(
        '/lessons/:lessonId/blocks/:blockId/certificate',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          return deps.getCertificate.execute({
            userId,
            accountId: resolveAccountId(headers),
            lessonId: params.lessonId,
            blockId: params.blockId,
            privileged: isPrivilegedActor(headers),
          })
        },
        { params: CertificateParams },
      )
      // Emite o certificado (idempotente por aluno+curso). O nome do aluno vem dos
      // headers CONFIÁVEIS do gateway (perfil kids / conta), NÃO do corpo. Devolve o
      // registro + a config do bloco (o BFF monta o PDF). 409 se não elegível.
      .post(
        '/lessons/:lessonId/blocks/:blockId/certificate',
        async ({ headers, params }) => {
          const userId = resolveUserId(headers)
          const accountId = resolveAccountId(headers)
          return deps.issueCertificate.execute({
            userId,
            accountId,
            profileSession:
              headers['x-auth-kids-context'] === 'student' ||
              headers['x-auth-profile-name'] !== undefined ||
              userId !== accountId,
            lessonId: params.lessonId,
            blockId: params.blockId,
            studentName: resolveStudentName(headers),
            privileged: isPrivilegedActor(headers),
          })
        },
        { params: CertificateParams },
      )
  )
}
