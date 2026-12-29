import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { Elysia, t } from 'elysia'
import type { CreationCleanupService } from '../../../application/admin/creation-cleanup/creation-cleanup.service'
import type { PreflightUserDataPurgeService } from '../../../application/admin/purge-user-data/preflight-user-data-purge.service'
import type { PurgeUserDataService } from '../../../application/admin/purge-user-data/purge-user-data.service'
import type { GetAiUsageStatsService } from '../../../application/ai-usage/get-ai-usage-stats.service'
import type { GetCourseAnalyticsService } from '../../../application/analytics/get-course-analytics.service'
import type { ChallengeAdminService } from '../../../application/gamification/challenge-admin.service'
import type { GetGamificationService } from '../../../application/gamification/get-gamification.service'
import type { ListRankingService } from '../../../application/gamification/list-ranking.service'
import type { GetMemberActivityService } from '../../../application/get-member-activity/get-member-activity.service'
import type { GetMemberDetailService } from '../../../application/get-member-detail/get-member-detail.service'
import type {
  GrantManualCommand,
  GrantManualEntitlementService,
} from '../../../application/grant-manual-entitlement/grant-manual-entitlement.service'
import type { ListMembersService } from '../../../application/list-members/list-members.service'
import type { ManageEntitlementService } from '../../../application/manage-entitlement/manage-entitlement.service'
import type { GetPensaFunnelService } from '../../../application/pensa/pensa-funnel.service'
import type { GetProfilesOverviewService } from '../../../application/profiles-overview/get-profiles-overview.service'
import type { TeacherThreadsService } from '../../../application/teacher-threads/teacher-threads.service'
import type { GetMemberToolUsageService } from '../../../application/tool-usage/get-member-tool-usage.service'
import type { RevokeCertificateService } from '../../../application/validate-certificate/validate-certificate.service'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { InvalidEntitlementCommandError } from '../../../domain/entitlement/entitlement.errors'
import type { SkillsCoverageReader } from '../../../domain/learning/skills-coverage'
import type { CourseStartsReader } from '../../../domain/ports/course-starts.port'
import type { HubGateway } from '../../../domain/ports/hub-gateway.port'
import { assertInternalCaller, requireAdmin, resolveOptionalUserId } from '../auth'
import {
  AdminActivityQuery,
  AdminGamificationQuery,
  AdminRankingQuery,
  AiUsageStatsQuery,
  AudienceQuery,
  ChallengeMonthParams,
  ChallengeOverrideBody,
  ChallengeThemeBody,
  ChallengeThemePatchBody,
  CourseIdParams,
  CreationCleanupFailureBody,
  GrantEntitlementBody,
  IdParams,
  ListMembersQuery,
  ManageEntitlementBody,
  MemberDetailQuery,
  PensaFunnelQuery,
  ProfilesOverviewQuery,
  parseProfileIds,
  parseRankingUserIds,
  UserIdParams,
} from '../dtos'
import { teamToolUsageActor } from '../team-tool-usage-actor'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

export interface AdminRoutesDeps {
  requireAdminEnabled: boolean
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
  listMembers: ListMembersService
  getMemberDetail: GetMemberDetailService
  /** USO das ferramentas (Pensa/Pinta/Estúdio/Clube/Mural) por aprendiz — cartões da ficha. */
  getMemberToolUsage: Pick<GetMemberToolUsageService, 'execute'>
  /** Enriquecimento em lote da listagem de CRIANÇAS (nível/XP/ofensiva/pendências). */
  profilesOverview: GetProfilesOverviewService
  getMemberActivity: GetMemberActivityService
  getGamification: GetGamificationService
  ranking: ListRankingService
  analytics: GetCourseAnalyticsService
  /** Agregados de uso de IA (quota por conta) p/ o painel acompanhar o custo. */
  aiUsageStats: GetAiUsageStatsService
  /** Onde as crianças param no Pensa (contagens, sem texto). Opcional nos testes. */
  pensaFunnel?: GetPensaFunnelService
  grantManual: GrantManualEntitlementService
  manageEntitlement: ManageEntitlementService
  /** Canal de retorno professor↔aluno (caixa de entrada + responder). */
  teacherThreads: TeacherThreadsService
  /** Desafio do mês: tema por mês (override) + biblioteca de temas custom. */
  challengeAdmin: ChallengeAdminService
  revokeCertificate: RevokeCertificateService
  /** Purga TODOS os dados do aluno (exclusão de usuário pelo painel, superadmin-only no gateway). */
  purgeUserData: PurgeUserDataService
  /** Virada, lote V3b: a conferência prévia da purga (só leitura), antes do bloqueio no Auth. */
  preflightUserDataPurge: PreflightUserDataPurgeService
  /** Fila durável da limpeza R2 pós-TTL. */
  creationCleanup: CreationCleanupService
  /** Notifica o hub (comunidade) na concessão manual → invalida o cache de acesso na hora. */
  hub: HubGateway
  /** "Começaram o curso do presente" da campanha no Admin. Opcional nos testes. */
  courseStarts?: CourseStartsReader
  /** Cobertura do Mapa de habilidades (Famílias e Escolas, lote 6). */
  skillsCoverage?: SkillsCoverageReader
}

/** Contas por pedido do "começaram o curso" (o BFF manda em lotes). */
const COURSE_STARTS_MAX = 500

/**
 * Rotas ADMIN da área de membros (gestão de acesso pelo painel). O RBAC real é do
 * gateway (JWT + role); aqui `requireAdmin` confere os headers `X-Auth-User-*`
 * (defesa em profundidade). Caminho `/members/admin/*` distinto da API do aluno
 * (`/members/courses…`) p/ gating inequívoco. Também exige o `x-internal-token`
 * (header-inject do gateway): os X-Auth-User-* só são confiáveis se a chamada
 * passou pelo gateway — sem o token, qualquer processo que alcance o members
 * direto na rede interna forjaria um admin. Checado no `onTransform` (antes da
 * validação → 401 antes de 422, espelhando o HMAC dos webhooks); o `requireAdmin`
 * por rota roda depois (precisa só dos headers de role, sempre presentes).
 */
export function adminRoutes(deps: AdminRoutesDeps) {
  return (
    new Elysia({ prefix: '/members/admin' })
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .get(
        '/members',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.listMembers.execute({
            learner: query.learner,
            status: query.status,
            courseRef: query.courseRef,
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          })
        },
        { query: ListMembersQuery },
      )
      .get(
        '/members/:userId',
        async ({ params, query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          // `?profileIds=<csv>` → progresso POR PERFIL (estilo Netflix); ausente → só a conta.
          return deps.getMemberDetail.execute(params.userId, parseProfileIds(query.profileIds))
        },
        { params: UserIdParams, query: MemberDetailQuery },
      )
      // Enriquecimento em LOTE da LISTAGEM DE CRIANÇAS do painel (os profileIds
      // vêm da página de busca no auth): faixa/XP/ofensiva/última atividade +
      // pendências de entrega. 3 idas ao banco por página, nunca N+1.
      .get(
        '/profiles-overview',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.profilesOverview.execute(
            parseProfileIds(query.profileIds),
            query.audience ?? 'kids',
          )
        },
        { query: ProfilesOverviewQuery },
      )
      // USO das ferramentas (Pensa/Pinta/Estúdio + Clube/Mural via hub best-effort)
      // por aprendiz da FAMÍLIA — cartões da ficha, não é progresso de curso. Hub
      // fora → campos null (a rota nunca 500a). 1 chamada por família.
      .get(
        '/learners/:subjectKind/:subjectId/tool-usage',
        async ({ params, headers, request }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('Selecione somente o sujeito da consulta de uso.')
          const actor = teamToolUsageActor(headers)
          return deps.getMemberToolUsage.execute({
            actor,
            operationId: randomUUID(),
            subject:
              params.subjectKind === 'adult_account'
                ? { kind: 'adult_account', accountId: params.subjectId }
                : { kind: 'learner_profile', profileId: params.subjectId },
          })
        },
        {
          params: t.Object({
            subjectKind: t.Union([t.Literal('adult_account'), t.Literal('learner_profile')]),
            subjectId: t.String({ format: 'uuid' }),
          }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      // Gamificação do APRENDIZE (ficha admin): XP/nível/streak/badges/coins da vitrine
      // pedida. O `:userId` é o aprendiz (conta=adult / perfil=kids — o BFF passa a
      // audiência certa). Read-only: owner Kids vem do registro canônico; sem ranking nem
      // passe de equipe (o painel sempre vê o estado REAL do aluno).
      .get(
        '/members/:userId/gamification',
        async ({ params, query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.getGamification.inspect(params.userId, query.audience ?? 'adult')
        },
        { params: UserIdParams, query: AdminGamificationQuery },
      )
      .get(
        '/gamification/ranking',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.ranking.execute({
            audience: query.audience ?? 'adult',
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
            userIds: parseRankingUserIds(query.userIds),
          })
        },
        { query: AdminRankingQuery },
      )
      // Linha do tempo de atividade do aprendiz (aulas/quizzes/entregas), paginada.
      .get(
        '/members/:userId/activity',
        async ({ params, query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.getMemberActivity.execute(params.userId, {
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          })
        },
        { params: UserIdParams, query: AdminActivityQuery },
      )
      // "Começaram o curso do presente" (25/11/2026, staff+ no gateway): entre as contas
      // pedidas, as que começaram o curso, pela régua dos lembretes (perfil→conta + a conta).
      .post(
        '/course-starts',
        async ({ body, headers, set }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          if (!deps.courseStarts) {
            set.status = 424
            return { started: [] as string[] }
          }
          const started = await deps.courseStarts.startedAccounts(body.courseSlug, [
            ...new Set(body.userIds),
          ])
          if (started === null) throw new ContentNotFoundError('Curso não encontrado')
          return { started }
        },
        {
          body: t.Object({
            courseSlug: t.String({
              minLength: 1,
              maxLength: 200,
              pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
            }),
            userIds: t.Array(t.String({ format: 'uuid' }), { maxItems: COURSE_STARTS_MAX }),
          }),
        },
      )
      // Mapa de habilidades (Famílias e Escolas, lote 6, staff+ no gateway): quanto de cada curso
      // já está marcado com as habilidades (partes, objetivos e questões das aulas publicadas).
      .get(
        '/skills/coverage',
        async ({ headers, query, set }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          if (!deps.skillsCoverage) {
            set.status = 424
            return { courses: [] }
          }
          return { courses: await deps.skillsCoverage.coverage(query.audience ?? 'kids') }
        },
        {
          query: t.Object({
            audience: t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')])),
          }),
        },
      )
      // Analytics de aprendizado: overview por curso (conclusão) + funil por aula.
      // `/analytics/courses` (3 seg) e `/analytics/courses/:courseId` (4 seg) não
      // colidem com `/members/...` nem com `/courses/...` da autoria.
      .get('/analytics/courses', async ({ headers }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        return deps.analytics.overview()
      })
      .get(
        '/analytics/courses/:courseId',
        async ({ params, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.analytics.funnel(params.courseId)
        },
        { params: CourseIdParams },
      )
      // Uso de IA por conta (quota): agregados do mês p/ o painel acompanhar o
      // CUSTO (total/hoje/contas, breakdown por feature, série por dia, top contas
      // com a flag `privileged` p/ rotular a equipe). `?month=YYYY-MM` (ausente →
      // mês SP corrente). O painel hidrata os nomes das contas no auth.
      .get(
        '/ai-usage',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.aiUsageStats.execute(query.month, query.excludeAccountIds)
        },
        { query: AiUsageStatsQuery },
      )
      // O funil do Pensa (15/10/2026): jogos criados no período e onde param (perguntas
      // respondidas por toque ou do jeito delas, proposta, começo escolhido, missão, teste).
      .get(
        '/pensa/funnel',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          if (!deps.pensaFunnel) throw new ContentNotFoundError('Funil do Pensa indisponível.')
          return deps.pensaFunnel.execute(query.days, query.audience)
        },
        { query: PensaFunnelQuery },
      )
      // ── Desafio do mês (Sala do Professor) ────────────────────────────────
      // Janela de meses com o tema RESOLVIDO (definido pelo professor ou
      // sorteado como fallback), override por mês e biblioteca de temas custom.
      .get(
        '/challenge/months',
        async ({ headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.challengeAdmin.listMonths(query.audience ?? 'kids')
        },
        { query: AudienceQuery },
      )
      .put(
        '/challenge/months/:month',
        async ({ params, body, headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.challengeAdmin.setMonth(
            params.month,
            body,
            resolveOptionalUserId(headers),
            query.audience ?? 'kids',
          )
        },
        { params: ChallengeMonthParams, body: ChallengeOverrideBody, query: AudienceQuery },
      )
      .delete(
        '/challenge/months/:month',
        async ({ params, headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.challengeAdmin.clearMonth(params.month, query.audience ?? 'kids')
        },
        { params: ChallengeMonthParams, query: AudienceQuery },
      )
      .get(
        '/challenge/themes',
        async ({ headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.challengeAdmin.listThemes(query.audience ?? 'kids')
        },
        { query: AudienceQuery },
      )
      .post(
        '/challenge/themes',
        async ({ body, headers, set, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          set.status = 201
          return deps.challengeAdmin.createTheme(body, query.audience ?? 'kids')
        },
        { body: ChallengeThemeBody, query: AudienceQuery },
      )
      .patch(
        '/challenge/themes/:id',
        async ({ params, body, headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return deps.challengeAdmin.updateTheme(params.id, body, query.audience ?? 'kids')
        },
        { params: IdParams, body: ChallengeThemePatchBody, query: AudienceQuery },
      )
      .post(
        '/entitlements',
        async ({ body, headers, set }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          const expiresAt = parseDate(body.expiresAt)
          const cmd: GrantManualCommand =
            body.mode === 'offer'
              ? { mode: 'offer', userId: body.userId, offerRef: body.offerRef, expiresAt }
              : body.mode === 'course'
                ? { mode: 'course', userId: body.userId, courseRef: body.courseRef, expiresAt }
                : body.mode === 'all_kids_courses'
                  ? { mode: 'all_kids_courses', userId: body.userId, expiresAt }
                  : { mode: 'all_courses', userId: body.userId, expiresAt }
          const result = await deps.grantManual.execute(cmd)
          set.status = 201
          return result
        },
        { body: GrantEntitlementBody },
      )
      .patch(
        '/entitlements/:id',
        async ({ body, params, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          const result = await deps.manageEntitlement.execute({
            id: params.id,
            action: body.action,
            expiresAt: parseDate(body.expiresAt) ?? undefined,
          })
          return result
        },
        { body: ManageEntitlementBody, params: IdParams },
      )
      // Virada, lote V3b ("exclusão sem trava"): as recusas da purga abaixo, só lendo e sem trava.
      // O Admin chama depois da conferência do Auth e ANTES de bloquear a conta, com os perfis que
      // o Auth capturaria: a recusa volta igual (o mesmo status e código) e nada é bloqueado ou
      // apagado. 6 segmentos; `?profileIds=` como a purga.
      .get(
        '/users/:id/data/deletion-preflight',
        async ({ params, query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          await deps.preflightUserDataPurge.execute({
            userId: params.id,
            profileIds: parseProfileIds(query.profileIds),
          })
          return { ready: true as const }
        },
        { params: IdParams, query: MemberDetailQuery },
      )
      // Purga TODOS os dados do aluno (exclusão de usuário pelo painel). DESTRUTIVA:
      // o gateway restringe a `superadmin`. `?profileIds=<csv>` cobre os perfis kids
      // (dados keyados no id do perfil + na conta). 5 segmentos — não colide com
      // `/members/admin/members/:userId`. Idempotente (DELETEs).
      .delete(
        '/users/:id/data',
        async ({ params, query, headers, set }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          await deps.purgeUserData.execute({
            userId: params.id,
            profileIds: parseProfileIds(query.profileIds),
          })
          set.status = 204
        },
        { params: IdParams, query: MemberDetailQuery },
      )
      .post('/creation-cleanups/claim', async ({ headers, set }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        const job = await deps.creationCleanup.claim()
        if (!job) {
          set.status = 204
          return
        }
        return { job }
      })
      .post(
        '/creation-cleanups/:id/complete',
        async ({ headers, params }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return { completed: await deps.creationCleanup.complete(params.id) }
        },
        { params: IdParams },
      )
      .post(
        '/creation-cleanups/:id/fail',
        async ({ headers, params, body }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          return {
            released: await deps.creationCleanup.fail(params.id, body.error, body.attempts),
          }
        },
        { params: IdParams, body: CreationCleanupFailureBody },
      )
      // Revoga um certificado emitido (a validação pública passa a mostrar inválido).
      // `/members/admin/certificates/:id/revoke` (4 segmentos) não colide com as demais.
      .post(
        '/certificates/:id/revoke',
        async ({ params, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled)
          await deps.revokeCertificate.execute(params.id)
          return { revoked: true }
        },
        { params: IdParams },
      )
  )
}

function clampLimit(limit: number | undefined): number {
  if (limit === undefined) return DEFAULT_LIMIT
  return Math.min(Math.max(1, limit), MAX_LIMIT)
}

/** ISO-8601 → Date. `null`/ausente → `null`. Inválida → 400 (VALIDATION_ERROR). */
function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime()))
    throw new InvalidEntitlementCommandError('Data inválida (expiresAt)')
  return d
}
