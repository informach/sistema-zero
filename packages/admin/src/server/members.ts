import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import type { SubjectToolUsage } from '@sistemazero/core/learning-identity/tool-usage'
import {
  isLessonSetStatus,
  type LessonSetCourseOption,
  type LessonSetView,
} from '@sistemazero/core/lesson-sets'
import type { StudioAuthoringOptions } from '@sistemazero/core/studio/authoring-catalog'
import type { ScoreboardPageRaw, ScoreboardPeriod, ScorecardView } from '@/lib/band-scoreboard'
import { LESSON_SET_NOT_FOUND_MESSAGE } from '@/lib/lesson-sets'
import type { PensaFunnelView } from '@/lib/pensa-funnel'
import type {
  AdminEntitlementView,
  AiUsageStatsView,
  CourseAnalyticsView,
  CourseFunnelView,
  CourseTreeView,
  CourseView,
  LessonContentView,
  MemberActivityPage,
  MemberCertificateView,
  MemberGamificationView,
  MemberRatingView,
  MemberSummaryView,
  Paginated,
  SkillsCoverageCourseView,
  TeacherThreadView,
} from '@/lib/types'
import { type GatewayResponse, gatewayFetch } from './gateway'

const enc = encodeURIComponent

export function getStudioAuthoringOptions(): Promise<GatewayResponse<StudioAuthoringOptions>> {
  return gatewayFetch('/members/admin/studio/authoring-options')
}

/**
 * Agregados de uso de IA por conta (quota 50/dia + 500/mês): totais do mês,
 * breakdown por recurso e top contas (o handler hidrata a identidade no auth).
 * `month` = `YYYY-MM` (ausente → mês corrente em SP).
 */
export function getAiUsageStats(
  month?: string,
  excludeAccountIds?: readonly string[],
): Promise<GatewayResponse<Omit<AiUsageStatsView, 'topAccounts'> & AiUsageStatsRaw>> {
  return gatewayFetch('/members/admin/ai-usage', {
    query: {
      month,
      ...(excludeAccountIds?.length ? { excludeAccountIds: excludeAccountIds.join(',') } : {}),
    },
  })
}

/** Cobertura do Mapa de habilidades por curso do público (Famílias e Escolas, lote 6), staff+. */
export function getSkillsCoverage(
  audience: 'kids' | 'adult',
): Promise<GatewayResponse<{ courses: SkillsCoverageCourseView[] }>> {
  return gatewayFetch('/members/admin/skills/coverage', { query: { audience } })
}

/** Onde as crianças param no Pensa (primeira versão dos jogos dos últimos `days` dias). */
export function getPensaFunnel(
  days: number,
  audience?: string,
): Promise<GatewayResponse<PensaFunnelView>> {
  return gatewayFetch('/members/admin/pensa/funnel', { query: { days, audience } })
}

interface AiUsageStatsRaw {
  topAccounts: { accountId: string; used: number; privileged: boolean }[]
}

export interface ListMembersParams {
  learner?: 'parents'
  status?: string
  courseRef?: string
  limit?: number
  offset?: number
}

export interface AdminRankingEntryRaw {
  userId: string
  accountId: string
  position: number
  xp: number
  lastActivityDate: string | null
  photoUrl: string | null
}

export interface AdminRankingPageRaw {
  items: AdminRankingEntryRaw[]
  totalParticipants: number
  totalMatches: number
  limit: number
  offset: number
  me: AdminRankingEntryRaw | null
}

/** Ranking geral acumulado; o filtro de ids preserva as posições da coorte completa. */
export function getAdminRanking(p: {
  audience: 'adult' | 'kids'
  limit?: number
  offset?: number
  userIds?: string[]
}): Promise<GatewayResponse<AdminRankingPageRaw>> {
  return gatewayFetch('/members/admin/gamification/ranking', {
    query: {
      audience: p.audience,
      limit: p.limit,
      offset: p.offset,
      // `-` chega ao Members e vira filtro vazio. Omitir a query significaria
      // "sem filtro" e uma busca Auth sem resultados mostraria todos os alunos.
      userIds: p.userIds === undefined ? undefined : p.userIds.join(',') || '-',
    },
  })
}

/**
 * Trilhas por faixa (U4): o placar de uma faixa ("XP e liga"), o ranking do mês ou da semana como
 * as crianças veem, mais quem está fora: `GET /members/admin/gamification/band-scoreboard`.
 */
export function getBandScoreboard(p: {
  band: AgeBand
  period: ScoreboardPeriod
  limit: number
  offset: number
}): Promise<GatewayResponse<ScoreboardPageRaw>> {
  return gatewayFetch('/members/admin/gamification/band-scoreboard', {
    query: { band: p.band, period: p.period, limit: p.limit, offset: p.offset },
  })
}

/** Trilhas por faixa (U4): a ficha da criança, "Trilhas e conquistas" (só leitura). */
export function getLearnerScorecard(profileId: string): Promise<GatewayResponse<ScorecardView>> {
  return gatewayFetch(`/members/admin/learner-scorecards/${enc(profileId)}`)
}

/** Lista membros (admin) via gateway: `GET /members/admin/members` (JWT + RBAC). */
export function listMembers(
  p: ListMembersParams,
): Promise<GatewayResponse<Paginated<MemberSummaryView>>> {
  return gatewayFetch('/members/admin/members', {
    query: {
      learner: p.learner,
      status: p.status,
      courseRef: p.courseRef,
      limit: p.limit,
      offset: p.offset,
    },
  })
}

interface CourseProgress {
  audience?: string | null
  learner?: 'child' | 'parents' | null
  courseRef: string
  title: string | null
  status: string | null
  completedLessons: number
  totalLessons: number
  percent: number
}

export interface MemberDetailResponse {
  userId: string
  entitlements: AdminEntitlementView[]
  progress: CourseProgress[]
  /** Progresso POR PERFIL (estilo Netflix) — presente quando o painel passa `profileIds`. */
  profilesProgress?: { userId: string; progress: CourseProgress[] }[]
}

/**
 * Detalhe de um membro: `GET /members/admin/members/:userId`. Com `profileIds` (os
 * perfis da conta, do auth), o members devolve TAMBÉM o progresso de cada perfil.
 */
export function getMember(
  userId: string,
  profileIds: string[] = [],
): Promise<GatewayResponse<MemberDetailResponse>> {
  return gatewayFetch(`/members/admin/members/${encodeURIComponent(userId)}`, {
    query: { profileIds: profileIds.length > 0 ? profileIds.join(',') : undefined },
  })
}

/** Uma linha do enriquecimento da listagem de crianças (espelha o members). */
export interface ProfileOverviewView {
  profileId: string
  xp: number
  /** Lote FK: a faixa do retrato guardado no lugar do posto (`null` sem retrato ou sem faixa). */
  ageBand: import('@sistemazero/core/age-bands').AgeBand | null
  streakCurrent: number
  lastActivityDate: string | null
  pendingSubmissions: number
}

/**
 * Enriquecimento em LOTE da listagem de CRIANÇAS: `GET /members/admin/profiles-overview`.
 * Os profileIds vêm da página de busca do auth (≤50 — o teto da página).
 */
export function getProfilesOverview(
  profileIds: string[],
  audience: 'adult' | 'kids' = 'kids',
): Promise<GatewayResponse<{ profiles: ProfileOverviewView[] }>> {
  return gatewayFetch('/members/admin/profiles-overview', {
    query: { profileIds: profileIds.join(','), audience },
  })
}

/**
 * USO das ferramentas (Pensa/Pinta/Estúdio/Clube/Mural) por aprendiz da família:
 * `GET /members/admin/members/:userId/tool-usage`. Clube/Mural são best-effort no
 * members (hub fora → campos `null`) — a chamada nunca vira 500 por causa do hub.
 */
export function getMemberToolUsage(
  subject: LearningSubject,
): Promise<GatewayResponse<SubjectToolUsage>> {
  const id = subject.kind === 'adult_account' ? subject.accountId : subject.profileId
  return gatewayFetch(
    `/members/admin/learners/${subject.kind}/${encodeURIComponent(id)}/tool-usage`,
  )
}

/**
 * Gamificação do aprendiz (ficha 360): `GET /members/admin/members/:userId/gamification`.
 * `audience` = `adult` para a conta, `kids` para um perfil (o BFF chama por aprendiz).
 */
export function getMemberGamification(
  userId: string,
  audience: 'adult' | 'kids',
): Promise<GatewayResponse<MemberGamificationView>> {
  return gatewayFetch(`/members/admin/members/${enc(userId)}/gamification`, {
    query: { audience },
  })
}

/** Linha do tempo de atividade do aprendiz: `GET /members/admin/members/:userId/activity`. */
export function getMemberActivity(
  userId: string,
  p: { limit?: number; offset?: number } = {},
): Promise<GatewayResponse<MemberActivityPage>> {
  return gatewayFetch(`/members/admin/members/${enc(userId)}/activity`, {
    query: { limit: p.limit, offset: p.offset },
  })
}

/** Certificados emitidos para o aprendiz: `GET /members/admin/members/:userId/certificates`. */
export function getMemberCertificates(
  userId: string,
  scope: import('@/lib/admin-learning-history').AdminHistoryScope,
): Promise<GatewayResponse<{ certificates: MemberCertificateView[] }>> {
  const { subjectKind, ...query } = scope
  return gatewayFetch(`/members/admin/learners/${enc(subjectKind)}/${enc(userId)}/certificates`, {
    query,
  })
}

/** Classificações dadas pelo aprendiz: `GET /members/admin/members/:userId/ratings`. */
export function getMemberRatings(
  userId: string,
  scope: import('@/lib/admin-learning-history').AdminHistoryScope,
): Promise<GatewayResponse<{ ratings: MemberRatingView[] }>> {
  const { subjectKind, ...query } = scope
  return gatewayFetch(`/members/admin/learners/${enc(subjectKind)}/${enc(userId)}/ratings`, {
    query,
  })
}

/** Revoga um certificado emitido: `POST /members/admin/certificates/:id/revoke`. */
export function revokeCertificate(id: string): Promise<GatewayResponse<{ revoked: boolean }>> {
  return gatewayFetch(`/members/admin/certificates/${enc(id)}/revoke`, { method: 'POST' })
}

/** Analytics de aprendizado — overview por curso: `GET /members/admin/analytics/courses`. */
export function getCourseAnalytics(): Promise<GatewayResponse<{ courses: CourseAnalyticsView[] }>> {
  return gatewayFetch('/members/admin/analytics/courses')
}

/** Funil por aula de um curso: `GET /members/admin/analytics/courses/:courseId`. */
export function getCourseFunnel(courseId: string): Promise<GatewayResponse<CourseFunnelView>> {
  return gatewayFetch(`/members/admin/analytics/courses/${enc(courseId)}`)
}

/** Concessão manual de acesso: `POST /members/admin/entitlements` (oferta ou curso). */
export function grantEntitlement(
  body: unknown,
): Promise<GatewayResponse<{ granted: AdminEntitlementView[] }>> {
  return gatewayFetch('/members/admin/entitlements', { method: 'POST', body })
}

/** Revogar/expirar/estender uma matrícula: `PATCH /members/admin/entitlements/:id`. */
export function manageEntitlement(
  id: string,
  body: unknown,
): Promise<GatewayResponse<AdminEntitlementView>> {
  return gatewayFetch(`/members/admin/entitlements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body,
  })
}

// ── Autoria de conteúdo (cursos → módulos → aulas → blocos/anexos) ──────────

export interface ListCoursesParams {
  catalog?: import('@sistemazero/core/course/distribution').CourseCatalog
  q?: string
  status?: string
  /** Plataforma (seletor global do painel) — o members filtra a listagem. */
  audience?: 'adult' | 'kids'
  /** Gravado × ao vivo (filtro da lista e o painel da Jornada, que só olha gravados). */
  modality?: 'recorded' | 'live'
  /** Para quem (só Kids): o filtro da lista e o painel da Jornada, que só olha os da criança. */
  learner?: 'child' | 'parents'
  limit?: number
  offset?: number
}

export function listCourses(p: ListCoursesParams): Promise<GatewayResponse<Paginated<CourseView>>> {
  return gatewayFetch('/members/admin/courses', {
    query: {
      q: p.q,
      status: p.status,
      audience: p.audience,
      ...(p.catalog ? { catalog: p.catalog } : {}),
      modality: p.modality,
      learner: p.learner,
      limit: p.limit,
      offset: p.offset,
    },
  })
}
export function createCourse(body: unknown): Promise<GatewayResponse<CourseView>> {
  return gatewayFetch('/members/admin/courses', { method: 'POST', body })
}
export function getCourse(id: string): Promise<GatewayResponse<CourseTreeView>> {
  return gatewayFetch(`/members/admin/courses/${enc(id)}`)
}
/** CLONA o curso p/ a outra plataforma (fork — edições não sincronizam). */
export function cloneCourse(id: string, body: unknown): Promise<GatewayResponse<CourseView>> {
  return gatewayFetch(`/members/admin/courses/${enc(id)}/clone`, { method: 'POST', body })
}
export function updateCourse(id: string, body: unknown): Promise<GatewayResponse<CourseView>> {
  return gatewayFetch(`/members/admin/courses/${enc(id)}`, { method: 'PATCH', body })
}
export function deleteCourse(id: string): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/courses/${enc(id)}`, { method: 'DELETE' })
}

export function createModule(courseId: string, body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/courses/${enc(courseId)}/modules`, { method: 'POST', body })
}
export function reorderModules(
  courseId: string,
  orderedIds: string[],
): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/courses/${enc(courseId)}/modules/reorder`, {
    method: 'POST',
    body: { orderedIds },
  })
}
export function updateModule(id: string, body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/modules/${enc(id)}`, { method: 'PATCH', body })
}
export function deleteModule(id: string): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/modules/${enc(id)}`, { method: 'DELETE' })
}

export function createLesson(moduleId: string, body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/modules/${enc(moduleId)}/lessons`, { method: 'POST', body })
}
export function reorderLessons(
  moduleId: string,
  orderedIds: string[],
): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/modules/${enc(moduleId)}/lessons/reorder`, {
    method: 'POST',
    body: { orderedIds },
  })
}
export function deleteLesson(id: string): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`/members/admin/lessons/${enc(id)}`, { method: 'DELETE' })
}
export function getLessonContent(id: string): Promise<GatewayResponse<LessonContentView>> {
  return gatewayFetch(`/members/admin/lessons/${enc(id)}/content`)
}

// ── Entregas do Estúdio (acompanhamento do professor) ──
/**
 * Entregas de TODAS as aulas de um curso (aba "Entregas" por curso):
 * `GET /members/admin/courses/:id/studio-submissions`. Cada linha traz a aula/módulo
 * e o `blockId` — o detalhe reusa a rota por-bloco (`getStudioSubmission`).
 */
export function listCourseStudioSubmissions(courseId: string): Promise<
  GatewayResponse<{
    submissions: {
      userId: string
      accountId: string | null
      blockId: string
      lessonId: string
      lessonTitle: string
      moduleTitle: string
      submittedAt: string
      /** Recado opcional do aluno ao professor. `null` = sem recado. */
      message: string | null
      /** O recado veio da fala transcrita (14/10/2026). OPCIONAL: members antigo não manda. */
      messageSpoken?: boolean
    }[]
  }>
> {
  return gatewayFetch(`/members/admin/courses/${enc(courseId)}/studio-submissions`)
}
/** Projeto de UMA entrega: `GET /members/admin/blocks/:id/studio-submissions/:userId`. */
export function getStudioSubmission(
  blockId: string,
  userId: string,
): Promise<
  GatewayResponse<{
    project: unknown
    submittedAt: string
    /** Recado opcional do aluno ao professor. `null` = sem recado. */
    message: string | null
    /** ISO do carimbo "já conferi"; `null` = nunca conferida. */
    reviewedAt: string | null
    /** O carimbo vale para a entrega ATUAL (um reenvio depois dele o invalida). */
    reviewed: boolean
    /** ISO da versão ANTERIOR (backup do reenvio); `null`/ausente = sem reenvio. */
    previousSubmittedAt?: string | null
  }>
> {
  return gatewayFetch(`/members/admin/blocks/${enc(blockId)}/studio-submissions/${enc(userId)}`)
}

/**
 * A versão ANTERIOR da entrega (backup do último reenvio):
 * `GET /members/admin/blocks/:id/studio-submissions/:userId/previous`. 404 quando
 * nunca houve reenvio — o viewer só chama quando o detalhe traz o timestamp.
 */
export function getStudioSubmissionPrevious(
  blockId: string,
  userId: string,
): Promise<GatewayResponse<{ project: unknown; submittedAt: string }>> {
  return gatewayFetch(
    `/members/admin/blocks/${enc(blockId)}/studio-submissions/${enc(userId)}/previous`,
  )
}

/**
 * Restaura a versão anterior (TROCA atual↔anterior; reversível — 2× volta):
 * `POST /members/admin/studio-submissions/:blockId/:userId/restore-previous`.
 * Zera a correção; preserva o "aprovado" sticky, o carimbo e o recado.
 */
export function restoreStudioSubmissionPrevious(
  blockId: string,
  userId: string,
): Promise<GatewayResponse<{ restored: true }>> {
  return gatewayFetch(
    `/members/admin/studio-submissions/${enc(blockId)}/${enc(userId)}/restore-previous`,
    { method: 'POST' },
  )
}

/**
 * Contagem de entregas do curso, agregada por bloco e por aula:
 * `GET /members/admin/courses/:id/submission-counts`. Alimenta o aviso "N
 * entregas serão apagadas junto" dos confirms de exclusão (as FKs em cascata
 * apagam `studio_submissions` em silêncio). Módulo = soma das aulas no cliente.
 */
export function getCourseSubmissionCounts(courseId: string): Promise<
  GatewayResponse<{
    total: number
    byLesson: Record<string, number>
    byBlock: Record<string, number>
  }>
> {
  return gatewayFetch(`/members/admin/courses/${enc(courseId)}/submission-counts`)
}

/**
 * "Já conferi esta entrega": `POST /members/admin/studio-submissions/:blockId/:userId/review`.
 * É o que fecha a entrega SEM recado (não há conversa para responder). `reviewed:
 * false` desfaz. Não manda recado nenhum ao aluno — só acende o selo dele.
 */
export function reviewStudioSubmission(
  blockId: string,
  userId: string,
  reviewed: boolean,
): Promise<GatewayResponse<{ reviewed: boolean; reviewedAt: string | null }>> {
  return gatewayFetch(`/members/admin/studio-submissions/${enc(blockId)}/${enc(userId)}/review`, {
    method: 'POST',
    body: { reviewed },
  })
}

// ── Conversas com o aluno (canal de retorno) ────────────────────────────────
/** Conversa da Entrega/Mural por CONTEXTO: `GET /members/admin/teacher-threads/by-context`. */
export function getTeacherThreadByContext(q: {
  subject: import('@sistemazero/core/learning-identity').LearningSubject
  contextType: string
  contextRef: string
  before?: string
}): Promise<GatewayResponse<{ thread: TeacherThreadView | null }>> {
  const qs = new URLSearchParams({
    subject: JSON.stringify(q.subject),
    contextType: q.contextType,
    contextRef: q.contextRef,
    ...(q.before ? { before: q.before } : {}),
  })
  return gatewayFetch(`/members/admin/teacher-threads/by-context?${qs.toString()}`)
}
/** Professor abre/continua uma conversa por CONTEXTO: `POST /members/admin/teacher-threads`. */
export function postTeacherThread(body: unknown): Promise<GatewayResponse> {
  return gatewayFetch('/members/admin/teacher-threads', { method: 'POST', body })
}

// ── Conjuntos de aulas (Famílias e Escolas, lote 18) ─────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.6, 10 e 14.3. A
// leitura é da equipe; criar, mudar, publicar, arquivar e apagar são de Admin (a borda separa
// `members-admin-lesson-sets-read|write`). Os corpos são remontados aqui só com os campos do
// contrato: lixo do navegador não chega ao members. Id fora do uuid para no BFF (404).

const LESSON_SETS = '/members/admin/lesson-sets'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O id de um conjunto (ou de um curso, no filtro) tem a forma de uuid? */
export function isLessonSetId(value: string): boolean {
  return UUID.test(value)
}

/** O 404 do BFF para um id fora do formato (o mesmo envelope e a mesma frase do members). */
export function lessonSetNotFoundResponse(): GatewayResponse<{
  error: { code: string; message: string }
}> {
  return {
    status: 404,
    body: { error: { code: 'LESSON_SET_NOT_FOUND', message: LESSON_SET_NOT_FOUND_MESSAGE } },
  }
}

function pickFields(body: unknown, keys: readonly string[]): Record<string, unknown> {
  const source =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {}
  const out: Record<string, unknown> = {}
  for (const key of keys) if (key in source) out[key] = source[key]
  return out
}

const CREATE_LESSON_SET_FIELDS = ['courseId', 'title', 'description', 'meetings', 'lessonIds']
const UPDATE_LESSON_SET_FIELDS = ['title', 'description', 'meetings', 'lessonIds', 'status']

/**
 * Os conjuntos, em todos os estados e com os avisos. O filtro só segue no formato certo: curso
 * por uuid, estado do vocabulário (o resto vira "sem filtro").
 */
export function listLessonSets(filter: {
  courseId?: string | null
  status?: string | null
}): Promise<GatewayResponse<{ sets: LessonSetView[] }>> {
  const courseId = filter.courseId && isLessonSetId(filter.courseId) ? filter.courseId : undefined
  const status = isLessonSetStatus(filter.status) ? filter.status : undefined
  return gatewayFetch(LESSON_SETS, { query: { courseId, status } })
}

/** Os cursos gravados para crianças, com as aulas em ordem e o número de cada uma. */
export function listLessonSetCourses(): Promise<
  GatewayResponse<{ courses: LessonSetCourseOption[] }>
> {
  return gatewayFetch(`${LESSON_SETS}/courses`)
}

export function getLessonSet(id: string): Promise<GatewayResponse<{ set: LessonSetView }>> {
  return gatewayFetch(`${LESSON_SETS}/${enc(id)}`)
}

/** Cria o conjunto (nasce rascunho): só curso, nome, descrição, encontros e aulas seguem. */
export function createLessonSet(body: unknown): Promise<GatewayResponse<{ set: LessonSetView }>> {
  return gatewayFetch(LESSON_SETS, {
    method: 'POST',
    body: pickFields(body, CREATE_LESSON_SET_FIELDS),
  })
}

/** Muda o conjunto e o estado (publicar, arquivar, voltar a usar): o curso não muda. */
export function updateLessonSet(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ set: LessonSetView }>> {
  return gatewayFetch(`${LESSON_SETS}/${enc(id)}`, {
    method: 'PATCH',
    body: pickFields(body, UPDATE_LESSON_SET_FIELDS),
  })
}

/** Apaga o rascunho (204); o publicado se arquiva (409 `LESSON_SET_STATE`). */
export function deleteLessonSet(id: string): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`${LESSON_SETS}/${enc(id)}`, { method: 'DELETE' })
}
