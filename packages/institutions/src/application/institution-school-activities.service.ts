import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
  type ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  ASSIGNMENT_HORIZON_DAYS,
  addSchoolDays,
  assignmentDueAt,
  assignmentDueDay,
  emptySchoolProgressCounts,
  isSchoolActivityAudience,
  isSchoolActivityListState,
  isSchoolDay,
  normalizeSchoolText,
  parseSchoolAttemptsResponse,
  parseSchoolContentRef,
  parseSchoolContentResolution,
  SCHOOL_ACTIVITY_INSTRUCTION_MAX,
  SCHOOL_ACTIVITY_MAX_PICKED,
  SCHOOL_ACTIVITY_PAGE_MAX,
  SCHOOL_ACTIVITY_PAGE_SIZE,
  SCHOOL_ACTIVITY_PROGRESS_UNKNOWN,
  SCHOOL_ACTIVITY_RESULTS_PAGE_MAX,
  SCHOOL_ACTIVITY_RESULTS_PAGE_SIZE,
  SCHOOL_ATTEMPTS_MAX_PROFILES,
  SCHOOL_ATTENTION_MAX_ACTIVITIES,
  SCHOOL_FAMILY_ACTIVITIES_MAX,
  SCHOOL_HELP_CALL_TEXT,
  SCHOOL_LEARNER_HOME_ACTIVITIES_MAX,
  SCHOOL_MESSAGE_MAX,
  SCHOOL_MESSAGES_PAGE_MAX,
  SCHOOL_MESSAGES_PAGE_SIZE,
  SCHOOL_SESSION_CONFIGURED_MAX_MINUTES,
  SCHOOL_SESSION_DEFAULT_MINUTES,
  SCHOOL_SESSION_MAX_MINUTES,
  SCHOOL_SESSION_MIN_MINUTES,
  type SchoolActivitiesPageView,
  type SchoolActivityAudience,
  type SchoolActivityDetailView,
  type SchoolActivityResultRowView,
  type SchoolActivityResultsView,
  type SchoolActivityRowProgress,
  type SchoolAttemptView,
  type SchoolClassSessionStatusView,
  type SchoolClassSessionView,
  type SchoolClassStudentView,
  type SchoolContentRef,
  type SchoolFamilyChildView,
  type SchoolFamilyThreadView,
  type SchoolLearnerHomeActivityView,
  type SchoolMessageView,
  type SchoolStaffRole,
  type SchoolStudentActivityView,
  type SchoolStudentLessonAssignmentView,
  type SchoolStudentRecipientView,
  type SchoolTeacherAttentionItemView,
  type SchoolTeacherAttentionView,
  type SchoolThreadView,
  schoolActivityProgressLabel,
  schoolAttemptProgress,
  schoolClassZappyRule,
  schoolHelpCallText,
  schoolLessonProgress,
  schoolModuleForLibrary,
  schoolSessionOpen,
  schoolZappyOn,
  schoolZappyWindowAllowed,
} from '@sistemazero/core/institutions'
import {
  type LessonEvidenceResponse,
  parseLessonEvidenceResponse,
} from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import { indicatorGuideReferences } from '@sistemazero/core/pedagogical-guide/indicator-references'
import { validatePedagogicalObservation } from '@sistemazero/core/pedagogical-guide/observation'
import { validateGuidePlanningReference } from '@sistemazero/core/pedagogical-guide/planning'
import {
  observationIndicatorGroups,
  PedagogicalContentQuerySchema,
  PedagogicalIndicatorFiltersSchema,
  type PedagogicalIndicators,
} from '@sistemazero/core/pedagogical-indicators'
import {
  PedagogicalObservationSaveSchema,
  PedagogicalObservationSchema,
} from '@sistemazero/core/pedagogical-observations'
import {
  type GuidePlanning,
  GuidePlanningSaveSchema,
  GuidePlanningSchema,
} from '@sistemazero/core/pedagogical-planning'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { type InstitutionsGateway, isSuccess, UpstreamUnavailableError } from '../domain/invitation'
import {
  libraryCovers,
  type SchoolActor,
  type SchoolClassRecord,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
} from '../domain/school'
import {
  ACTIVITY_REQUEST_UNIQUE,
  type ActivityContentSnapshot,
  type ActivityMessageRecord,
  type ActivityStudentRecord,
  activityStudentView,
  activityView,
  type ClassSessionRecord,
  contentView,
  type FamilyGuardianGateway,
  SCHOOL_ACTIVITY_MESSAGES as MSG,
  messageView,
  type SchoolActivitiesSystemRepository,
  type SchoolActivitiesTenantRepository,
  type SchoolActivitiesTx,
  type SchoolActivityPatch,
  type SchoolActivityRecord,
  type SchoolContentGateway,
  SchoolContentUnavailableError,
  SchoolProfileNotInClassError,
  sessionView,
} from '../domain/school-activities'
import { EVERYONE, SchoolAccess } from './school-access'

// Sistema Zero Escola, lote E4 (04/12/2026): a atividade da escola (P3, P5), o resultado (P7), os
// recados por atividade (P8, K4, a família lê) e a aula em sala com a janela do Zappy (P6). A
// atividade é a linha de `assignments` com `class_id`: aponta uma aula da Jornada presa à revisão
// publicada do curso, ou uma revisão de atividade da Biblioteca Escolar (só nas turmas cobertas pelo
// contrato). Quem recebe são as matrículas ATIVAS da turma, cada uma com a revisão e a versão da
// instrução de quando recebeu; quem entra depois só recebe com a confirmação da professora.
//
// Quem age: a professora da turma (`class_teachers`) ou a gestão e a coordenação. Toda leitura e
// escrita passa pela `SchoolAccess` (o convite aceito no banco a cada pedido; nas escritas, o vínculo
// no auth antes). Nenhuma chamada HTTP dentro de transação: o conteúdo é lido no Members antes, e as
// evidências e tentativas do resultado depois.
//
// Ordem das travas (a mesma em todos os caminhos): a turma (`share`) e depois a atividade
// (`update`); na aula em sala, a turma (`share`) e depois a aula (`update`).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MINUTE_MS = 60_000
/** A família lê as 20 conversas mais novas, com os 50 recados mais novos de cada uma. */
const FAMILY_THREADS = 20
const FAMILY_MESSAGES = 50
/** O aluno vê até 50 atividades abertas (a sessão do crachá, E5). */
const STUDENT_ACTIVITIES_MAX = 50

export interface SchoolActivitiesServiceDeps {
  tenant: (institutionId: string) => SchoolActivitiesTenantRepository
  system: SchoolActivitiesSystemRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink' | 'profileOwnership' | 'lessonEvidence'> &
    SchoolContentGateway &
    FamilyGuardianGateway
  logger: Logger
  clock?: () => Date
  /** O teto da aula em sala em minutos (`CLASS_SESSION_MAX_MINUTES`, 120 sem dizer). */
  sessionMaxMinutes?: number
}

/** O filtro e a página da lista das atividades. */
export interface SchoolActivitiesQuery {
  classId?: string
  state?: string
  cursor?: string
  limit?: string | number
}

/** A página do resultado e da conversa. */
export interface SchoolPageQuery {
  cursor?: string
  limit?: string | number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** O `error.code` da resposta da borda (`{error: {code}}`), ou `null`. */
function errorCode(body: unknown): string | null {
  const error = isRecord(body) ? body.error : null
  return isRecord(error) && typeof error.code === 'string' ? error.code : null
}

/** A outra criação com o mesmo `requestId` venceu: a transação desta caiu no único do pedido. */
function isRequestTaken(error: unknown): boolean {
  return error instanceof SchoolConflictError && error.constraint === ACTIVITY_REQUEST_UNIQUE
}

function bodyOf(input: unknown): Record<string, unknown> {
  if (input === undefined || input === null) return {}
  if (!isRecord(input)) throw new SchoolInvalidError(MSG.invalid)
  return input
}

function readUuid(raw: unknown, message: string): string {
  if (typeof raw !== 'string' || !UUID.test(raw)) throw new SchoolInvalidError(message)
  return raw.toLowerCase()
}

function readUuidList(raw: unknown, message: string, max: number): string[] {
  if (
    !Array.isArray(raw) ||
    raw.length < 1 ||
    raw.length > max ||
    !raw.every((id) => typeof id === 'string' && UUID.test(id))
  )
    throw new SchoolInvalidError(message)
  return [...new Set(raw.map((id: string) => id.toLowerCase()))]
}

function readFlag(raw: unknown, fallback: boolean): boolean {
  if (raw === undefined) return fallback
  if (typeof raw !== 'boolean') throw new SchoolInvalidError(MSG.invalid)
  return raw
}

/** O prazo: um dia de São Paulo de hoje a daqui a um ano (exclusivo no dia seguinte); `null` tira. */
function readDue(raw: unknown, now: Date): Date | null {
  if (raw === null) return null
  if (!isSchoolDay(raw)) throw new SchoolInvalidError(MSG.due)
  const today = saoPauloDayKey(now)
  if (raw < today || raw > addSchoolDays(today, ASSIGNMENT_HORIZON_DAYS))
    throw new SchoolInvalidError(MSG.due)
  return assignmentDueAt(raw)
}

function readInstruction(raw: unknown): string {
  const text = normalizeSchoolText(raw, SCHOOL_ACTIVITY_INSTRUCTION_MAX)
  if (text === null) throw new SchoolInvalidError(MSG.instruction)
  return text
}

function readLimit(raw: string | number | undefined, fallback: number, max: number): number {
  if (raw === undefined || raw === '') return fallback
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isInteger(n) || n < 1 || n > max) throw new SchoolInvalidError(MSG.pageSize)
  return n
}

/** O cursor opaco (base64url de uma lista de textos): `null` sem cursor; torto, 400 com a frase. */
function encodeCursor(parts: readonly string[]): string {
  return Buffer.from(JSON.stringify(parts), 'utf8').toString('base64url')
}

function decodeCursor(raw: string | undefined): [string, string] | null {
  if (raw === undefined || raw === '') return null
  try {
    const parts: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))
    if (
      Array.isArray(parts) &&
      parts.length === 2 &&
      typeof parts[0] === 'string' &&
      typeof parts[1] === 'string' &&
      UUID.test(parts[1])
    )
      return [parts[0], parts[1].toLowerCase()]
  } catch {
    // cai na frase abaixo
  }
  throw new SchoolInvalidError(MSG.cursor)
}

/** O cursor da lista e da conversa: o instante exato (com microssegundos) e o id. */
function decodeInstantCursor(raw: string | undefined): { createdAt: string; id: string } | null {
  const parts = decodeCursor(raw)
  if (!parts) return null
  if (!Number.isFinite(Date.parse(parts[0]))) throw new SchoolInvalidError(MSG.cursor)
  return { createdAt: parts[0], id: parts[1] }
}

function refOf(content: ActivityContentSnapshot): SchoolContentRef {
  return content.kind === 'jornada_aula'
    ? { kind: 'jornada_aula', lessonId: content.id }
    : { kind: 'biblioteca_atividade', activityId: content.id }
}

function refId(ref: SchoolContentRef): string {
  return ref.kind === 'jornada_aula' ? ref.lessonId : ref.activityId
}

/**
 * Uma atividade do "Pede sua atenção" lida na transação: os recados sem ler, quantos receberam e, na
 * biblioteca, os perfis de quem recebeu (para ler as tentativas no Members depois).
 */
interface AttentionRow {
  activity: SchoolActivityRecord
  unread: number
  helpCalls: number
  students: number
  profiles: string[] | null
}

/** Quantos receberam: no rascunho, os escolhidos; depois, as linhas de quem recebeu. */
function studentsOf(record: SchoolActivityRecord, counts: ReadonlyMap<string, number>): number {
  return record.status === 'rascunho'
    ? record.draftEnrollmentIds.length
    : (counts.get(record.id) ?? 0)
}

export class InstitutionSchoolActivitiesService {
  private readonly access: SchoolAccess<SchoolActivitiesTx>
  private readonly sessionMaxMinutes: number

  constructor(private readonly deps: SchoolActivitiesServiceDeps) {
    this.access = new SchoolAccess<SchoolActivitiesTx>(deps)
    this.sessionMaxMinutes = Math.min(
      deps.sessionMaxMinutes ?? SCHOOL_SESSION_CONFIGURED_MAX_MINUTES,
      SCHOOL_SESSION_MAX_MINUTES,
    )
  }

  private now(): Date {
    return this.deps.clock?.() ?? new Date()
  }

  // ── O conteúdo, lido no Members (fora de transação) ─────────────────────────────────────────

  /**
   * A aula da Jornada (com a revisão publicada do curso) ou a atividade da Biblioteca Escolar (com
   * a revisão de agora). Sem a aula: 404; fora do ar, de outra biblioteca ou de curso que não é das
   * crianças (o Members recusa com 409, a régua das evidências da aula): 409; Members fora: 502.
   */
  private async resolveContent(ref: SchoolContentRef): Promise<ActivityContentSnapshot> {
    const result = await this.deps.gateway.resolveSchoolContent(ref)
    if (result.status === 404) throw new SchoolNotFoundError(MSG.contentNotFound)
    if (result.status === 409 && errorCode(result.body) === 'SCHOOL_CONTENT_UNAVAILABLE')
      throw new SchoolContentUnavailableError(MSG.notJourney)
    if (!isSuccess(result)) {
      this.deps.logger.warn('institutions.school_activity.content_failed', {
        status: result.status,
        kind: ref.kind,
      })
      throw new UpstreamUnavailableError(
        'Não foi possível ler a aula agora. Tente de novo em instantes.',
      )
    }
    const content = parseSchoolContentResolution(result.body)
    if (!content || content.kind !== ref.kind || content.id !== refId(ref)) {
      this.deps.logger.warn('institutions.school_activity.content_unreadable', { kind: ref.kind })
      throw new UpstreamUnavailableError(
        'Não foi possível ler a aula agora. Tente de novo em instantes.',
      )
    }
    if (!content.available) throw new SchoolContentUnavailableError(MSG.contentOffline)
    if (
      content.kind === 'biblioteca_atividade' &&
      schoolModuleForLibrary(content.librarySlug) === null
    )
      throw new SchoolContentUnavailableError(MSG.notLibrary)
    return {
      kind: content.kind,
      id: content.id,
      revisionId: content.revisionId,
      title: content.title,
      parentId: content.parentId,
      parentTitle: content.parentTitle,
      number: content.kind === 'jornada_aula' ? content.number : null,
    }
  }

  /** A biblioteca só vale nas turmas que o contrato em vigor cobre (a Jornada vale em todas). */
  private async assertCovered(
    tx: SchoolActivitiesTx,
    content: ActivityContentSnapshot,
    classId: string,
  ): Promise<void> {
    if (content.kind !== 'biblioteca_atividade') return
    if (!libraryCovers(await tx.contractInForce(), classId))
      throw new SchoolContentUnavailableError(MSG.libraryNotContracted)
  }

  // ── Quem alcança o quê ──────────────────────────────────────────────────────────────────────

  /** A turma para escrever: travada (`share`), ativa e da professora (gestão e coordenação, todas). */
  private async classForWrite(
    tx: SchoolActivitiesTx,
    classId: string,
    role: SchoolStaffRole,
    userId: string,
  ): Promise<SchoolClassRecord> {
    const klass = await tx.findClass(classId, 'share')
    if (!klass) throw new SchoolNotFoundError(MSG.class)
    if (role === 'professor' && !klass.teacherIds.includes(userId))
      throw new ForbiddenError(MSG.notYourClass)
    if (klass.status !== 'ativa') throw new SchoolConflictError(MSG.classClosed)
    return klass
  }

  /** A turma para ler: a professora só vê as dela (a de outra é invisível: 404). */
  private async classForRead(
    tx: SchoolActivitiesTx,
    classId: string,
    role: SchoolStaffRole,
    userId: string,
  ): Promise<SchoolClassRecord> {
    const klass = await tx.findClass(classId)
    if (!klass || (role === 'professor' && !klass.teacherIds.includes(userId)))
      throw new SchoolNotFoundError(MSG.class)
    return klass
  }

  /** A atividade que a pessoa alcança (a de turma que não é da professora é invisível: 404). */
  private async visibleActivity(
    tx: SchoolActivitiesTx,
    id: string,
    role: SchoolStaffRole,
    userId: string,
  ): Promise<SchoolActivityRecord> {
    const activity = await tx.findActivity(id)
    if (!activity) throw new SchoolNotFoundError(MSG.activity)
    if (role === 'professor') {
      const klass = await tx.findClass(activity.classId)
      if (!klass?.teacherIds.includes(userId)) throw new SchoolNotFoundError(MSG.activity)
    }
    return activity
  }

  /** A atividade para mudar: a turma travada (`share`) antes da atividade (`update`). */
  private async lockActivity(
    tx: SchoolActivitiesTx,
    id: string,
    role: SchoolStaffRole,
    userId: string,
  ): Promise<{ activity: SchoolActivityRecord; klass: SchoolClassRecord }> {
    const peek = await tx.findActivity(id)
    if (!peek) throw new SchoolNotFoundError(MSG.activity)
    const klass = await tx.findClass(peek.classId, 'share')
    if (!klass || (role === 'professor' && !klass.teacherIds.includes(userId)))
      throw new SchoolNotFoundError(MSG.activity)
    const activity = await tx.findActivity(id, 'update')
    if (!activity) throw new SchoolNotFoundError(MSG.activity)
    return { activity, klass }
  }

  /** Os escolhidos ("alguns alunos"): todos com a matrícula ativa NESTA turma. */
  private async assertPicked(
    tx: SchoolActivitiesTx,
    classId: string,
    picked: readonly string[],
  ): Promise<void> {
    const found = await tx.enrollmentsByIds(picked)
    const ok = found.filter((s) => s.classId === classId && s.status === 'ativa')
    if (ok.length !== picked.length) throw new SchoolInvalidError(MSG.picked)
  }

  // ── As vistas ──────────────────────────────────────────────────────────────────────────────

  private async detail(
    tx: SchoolActivitiesTx,
    activity: SchoolActivityRecord,
  ): Promise<SchoolActivityDetailView> {
    const instructions = await tx.instructions(activity.id)
    const recipients = activity.status === 'rascunho' ? [] : await tx.activityStudents(activity.id)
    const unread = (await tx.unread([activity.id], 'professor')).get(activity.id) ?? new Map()
    const received = new Set(recipients.map((r) => r.classEnrollmentId))
    const joiners =
      activity.status === 'ativa' && activity.audience === 'turma'
        ? (await tx.classStudents(activity.classId, ['ativa'])).filter(
            (s) => !received.has(s.enrollmentId),
          )
        : []
    const picked =
      activity.status === 'rascunho' && activity.audience === 'alunos'
        ? await tx.enrollmentsByIds(activity.draftEnrollmentIds)
        : []
    const students =
      activity.status === 'rascunho' ? activity.draftEnrollmentIds.length : recipients.length
    return {
      ...activityView(activity, students),
      instructions: instructions.map((i) => ({
        version: i.version,
        text: i.body,
        createdAt: i.createdAt,
        createdBy: i.createdBy,
      })),
      recipients: recipients.map((r) =>
        activityStudentView(r, unread.get(r.classEnrollmentId) ?? 0),
      ),
      joiners: joiners.map((s) => ({
        enrollmentId: s.enrollmentId,
        name: s.name,
        activatedAt: s.activatedAt,
      })),
      picked: picked.map((s) => ({ enrollmentId: s.enrollmentId, name: s.name })),
    }
  }

  // ── A atividade (P3, P5) ───────────────────────────────────────────────────────────────────

  /** As atividades da escola (a professora, só as das turmas dela), as mais novas primeiro. */
  async list(
    institutionId: string,
    actor: SchoolActor,
    query: SchoolActivitiesQuery = {},
  ): Promise<SchoolActivitiesPageView> {
    const state = query.state ?? 'abertas'
    if (!isSchoolActivityListState(state)) throw new SchoolInvalidError(MSG.invalid)
    const classId = query.classId ? readUuid(query.classId, MSG.class) : undefined
    const limit = readLimit(query.limit, SCHOOL_ACTIVITY_PAGE_SIZE, SCHOOL_ACTIVITY_PAGE_MAX)
    const after = decodeInstantCursor(query.cursor)
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      const classIds = role === 'professor' ? await tx.teacherClassIds(actor.userId) : null
      const rows = await tx.listActivities(
        { classIds, classId, state },
        { after, limit: limit + 1 },
      )
      const page = rows.slice(0, limit)
      const counts = await tx.studentCounts(
        page.filter((r) => r.status !== 'rascunho').map((r) => r.id),
      )
      const last = page.at(-1)
      return {
        items: page.map((r) => activityView(r, studentsOf(r, counts))),
        nextCursor: rows.length > limit && last ? encodeCursor([last.cursorAt, last.id]) : null,
      }
    })
  }

  async get(
    institutionId: string,
    activityId: string,
    actor: SchoolActor,
  ): Promise<SchoolActivityDetailView> {
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) =>
      this.detail(tx, await this.visibleActivity(tx, activityId, role, actor.userId)),
    )
  }

  /**
   * A3: os alunos da turma com a matrícula aberta (P2, aba Alunos, e P5, "Alguns alunos"), em ordem
   * de nome. A professora só lê as turmas dela (a de outra é invisível: 404); a gestão e a
   * coordenação, todas. Só o nome do cadastro, a situação e se o perfil existe.
   */
  async classStudents(
    institutionId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<{ students: SchoolClassStudentView[] }> {
    const id = readUuid(classId, MSG.class)
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      const klass = await this.classForRead(tx, id, role, actor.userId)
      const students = await tx.classStudents(klass.id, ['ativa', 'solicitada'])
      return {
        students: students.map((s) => ({
          enrollmentId: s.enrollmentId,
          name: s.name,
          status: s.status,
          hasProfile: s.profileId !== null,
          activatedAt: s.activatedAt,
        })),
      }
    })
  }

  /**
   * O mesmo pedido devolve a mesma atividade (`created: false`). O mesmo pedido de outra pessoa não
   * abre a atividade de uma turma que ela não alcança (404).
   */
  async pedagogicalIndicatorContents(
    institutionId: string,
    classId: string,
    input: unknown,
    actor: SchoolActor,
  ) {
    const parsed = PedagogicalContentQuerySchema.safeParse(input)
    if (!parsed.success) throw new SchoolInvalidError('Busca de conteúdos inválida.')
    const id = readUuid(classId, MSG.class)
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      await this.classForRead(tx, id, role, actor.userId)
      return tx.pedagogicalIndicatorContents(id, parsed.data)
    })
  }
  async pedagogicalIndicators(
    institutionId: string,
    classId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<PedagogicalIndicators> {
    const parsed = PedagogicalIndicatorFiltersSchema.safeParse(input),
      now = this.now()
    if (!parsed.success)
      throw new SchoolInvalidError(parsed.error.issues[0]?.message ?? MSG.invalid)
    const f = parsed.data,
      id = readUuid(classId, MSG.class)
    if (f.to > saoPauloDayKey(now))
      throw new SchoolInvalidError('O período não pode terminar no futuro.')
    if (f.objectiveRef && !indicatorGuideReferences(f).length)
      throw new SchoolInvalidError('O objetivo não pertence à faixa e à área escolhidas.')
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      await this.classForRead(tx, id, role, actor.userId)
      const measures = await tx.pedagogicalIndicators(id, f)
      return {
        version: 1,
        scope: 'class',
        generatedAt: now.toISOString(),
        window: { from: f.from, to: f.to, timeZone: 'America/Sao_Paulo' },
        groups: observationIndicatorGroups(measures),
        stock: null,
        coverage: {
          testExclusions: 'institution_context',
          notes: [
            'Somente registros desta turma autorizada, na instituição da sessão. Projetos particulares e conversas da família não entram nesta leitura.',
            'As observações usam a data observada e a última correção. Faixa de referência da tarefa, dificuldade e apoios são dimensões distintas.',
            'Grupos com menos de dez pessoas e seus complementos ficam protegidos. O acompanhamento individual continua no trabalho autorizado de cada aluno.',
            'O cadastro atual da turma aparece na área Alunos; ele não é usado como denominador das observações históricas. Matrículas sem perfil usam a identidade da inscrição escolar, nunca a conta pagadora.',
          ],
        },
      }
    })
  }
  async pedagogicalObservations(
    institutionId: string,
    activityId: string,
    enrollmentId: string,
    actor: SchoolActor,
  ) {
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      await this.visibleActivity(tx, activityId, role, actor.userId)
      if (!(await tx.activityStudent(activityId, enrollmentId)))
        throw new SchoolNotFoundError('Aluno não encontrado nesta atividade.')
      const rows = await tx.pedagogicalObservations(activityId, enrollmentId)
      return { history: rows.slice(0, 100), hasMore: rows.length > 100 }
    })
  }
  async savePedagogicalObservation(
    institutionId: string,
    activityId: string,
    enrollmentId: string,
    input: unknown,
    actor: SchoolActor,
  ) {
    const parsed = PedagogicalObservationSaveSchema.safeParse(input)
    if (!parsed.success)
      throw new SchoolInvalidError(parsed.error.issues[0]?.message ?? MSG.invalid)
    const command = parsed.data,
      now = this.now(),
      problem = validatePedagogicalObservation(command.observation, now)
    if (problem) throw new SchoolInvalidError(problem)
    // Evidence belongs to Members; a school observation records the work itself, never an unchecked ID.
    if (command.observation.evidenceId)
      throw new SchoolInvalidError(
        'Descreva a evidência no trabalho desta atividade, sem indicar um identificador externo.',
      )
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { activity } = await this.lockActivity(tx, activityId, role, actor.userId)
      if (!(await tx.activityStudent(activityId, enrollmentId)))
        throw new SchoolNotFoundError('Aluno não encontrado nesta atividade.')
      const history = await tx.pedagogicalObservations(activityId, enrollmentId)
      const same = history.find(
        (r) => r.id === command.id && r.revision === command.expectedRevision + 1,
      )
      if (
        same &&
        same.createdBy === actor.userId &&
        JSON.stringify(PedagogicalObservationSchema.parse(same.observation)) ===
          JSON.stringify(command.observation) &&
        same.correctionReason === command.correctionReason
      )
        return { history: history.slice(0, 100), hasMore: history.length > 100 }
      const current = history.find((r) => r.id === command.id)
      if ((current?.revision ?? 0) !== command.expectedRevision)
        throw new SchoolConflictError('A observação mudou. Recarregue antes de corrigir.')
      if (
        command.observation.transfer &&
        !history.some(
          (r) => r.id === command.observation.transfer?.priorObservationId && r.id !== command.id,
        )
      )
        throw new SchoolInvalidError(
          'A observação anterior precisa pertencer a este aluno nesta atividade.',
        )
      const plans = await tx.pedagogicalPlans(activityId)
      await tx.addPedagogicalObservation(activityId, enrollmentId, {
        id: command.id,
        revision: command.expectedRevision + 1,
        observation: command.observation,
        correctionReason: command.correctionReason,
        createdBy: actor.userId,
        createdByName: actor.name?.slice(0, 200) ?? null,
        createdAt: now.toISOString(),
        contentRevision: activity.content.revisionId,
        planningRevision: plans[0]?.revision ?? 0,
      })
      const rows = await tx.pedagogicalObservations(activityId, enrollmentId)
      return { history: rows.slice(0, 100), hasMore: rows.length > 100 }
    })
  }

  async pedagogicalPlan(institutionId: string, activityId: string, actor: SchoolActor) {
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      await this.visibleActivity(tx, activityId, role, actor.userId)
      return { history: await tx.pedagogicalPlans(activityId) }
    })
  }

  async savePedagogicalPlan(
    institutionId: string,
    activityId: string,
    input: unknown,
    actor: SchoolActor,
  ) {
    const parsed = GuidePlanningSaveSchema.safeParse(input)
    if (!parsed.success)
      throw new SchoolInvalidError(parsed.error.issues[0]?.message ?? MSG.invalid)
    const problem = validateGuidePlanningReference(parsed.data.plan)
    if (problem) throw new SchoolInvalidError(problem)
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { activity, klass } = await this.lockActivity(tx, activityId, role, actor.userId)
      if (activity.status === 'encerrada' || klass.status !== 'ativa')
        throw new SchoolConflictError('O planejamento desta atividade está encerrado.')
      const history = await tx.pedagogicalPlans(activityId)
      if ((history[0]?.revision ?? 0) !== parsed.data.expectedRevision)
        throw new SchoolConflictError('O planejamento mudou. Recarregue antes de salvar.')
      await tx.addPedagogicalPlan(activityId, {
        revision: parsed.data.expectedRevision + 1,
        plan: parsed.data.plan,
        instructionVersion: activity.instructionVersion,
        createdBy: actor.userId,
        createdAt: this.now().toISOString(),
      })
      return { history: await tx.pedagogicalPlans(activityId) }
    })
  }

  private async sameRequest(
    tx: SchoolActivitiesTx,
    existing: SchoolActivityRecord,
    role: SchoolStaffRole,
    userId: string,
  ): Promise<{ activity: SchoolActivityDetailView; created: boolean }> {
    await this.visibleActivity(tx, existing.id, role, userId)
    return { activity: await this.detail(tx, existing), created: false }
  }

  /**
   * Cria a atividade (rascunho) e, com `open: true`, já atribui. O mesmo `requestId` devolve a mesma
   * (`created: false`), também quando as duas criações correm ao mesmo tempo: a segunda cai no único
   * do pedido e relê a que venceu numa transação nova. O conteúdo é lido no Members antes da
   * transação.
   */
  async create(
    institutionId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<{ activity: SchoolActivityDetailView; created: boolean }> {
    const body = bodyOf(input)
    const now = this.now()
    const requestId =
      body.requestId === undefined || body.requestId === null
        ? null
        : readUuid(body.requestId, MSG.invalid)
    const classId = readUuid(body.classId, MSG.class)
    const ref = parseSchoolContentRef(body.content)
    if (!ref) throw new SchoolInvalidError(MSG.content)
    const instruction =
      body.instruction === undefined || body.instruction === null
        ? null
        : readInstruction(body.instruction)
    const planning =
      body.pedagogicalPlan === undefined
        ? undefined
        : GuidePlanningSchema.safeParse(body.pedagogicalPlan)
    if (planning && !planning.success)
      throw new SchoolInvalidError(planning.error.issues[0]?.message ?? MSG.invalid)
    const pedagogicalPlan = planning?.data
    const planningProblem = pedagogicalPlan ? validateGuidePlanningReference(pedagogicalPlan) : null
    if (planningProblem) throw new SchoolInvalidError(planningProblem)
    const dueAt = body.dueOn === undefined ? null : readDue(body.dueOn, now)
    const mayContinueAtHome = readFlag(body.mayContinueAtHome, false)
    const audience = this.readAudience(body.audience, 'turma')
    const picked = this.readPicked(audience, body.enrollmentIds)
    const open = readFlag(body.open, false)
    const content = await this.resolveContent(ref)
    const work = {
      classId,
      content,
      instruction,
      dueAt,
      mayContinueAtHome,
      audience,
      picked,
      open,
      pedagogicalPlan,
    }
    try {
      return await this.createNow(institutionId, actor, requestId, work, now)
    } catch (error) {
      if (!requestId || !isRequestTaken(error)) throw error
      // A outra criação com o mesmo pedido venceu (o único derrubou esta transação inteira): relê
      // numa transação nova, que já vê a que venceu, e devolve a mesma.
      return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
        const existing = await tx.findActivityByRequest(requestId)
        // O pedido é de uma tarefa antiga (lote 18, sem turma): nunca vira esta atividade.
        if (!existing) throw new SchoolConflictError(MSG.requestTaken)
        return this.sameRequest(tx, existing, role, actor.userId)
      })
    }
  }

  private createNow(
    institutionId: string,
    actor: SchoolActor,
    requestId: string | null,
    input: {
      classId: string
      content: ActivityContentSnapshot
      instruction: string | null
      dueAt: Date | null
      mayContinueAtHome: boolean
      audience: SchoolActivityAudience
      picked: string[]
      open: boolean
      pedagogicalPlan?: GuidePlanning
    },
    now: Date,
  ): Promise<{ activity: SchoolActivityDetailView; created: boolean }> {
    const { classId, content, instruction, dueAt, mayContinueAtHome, audience, picked, open } =
      input
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      if (requestId) {
        const existing = await tx.findActivityByRequest(requestId)
        if (existing) return this.sameRequest(tx, existing, role, actor.userId)
      }
      await this.classForWrite(tx, classId, role, actor.userId)
      await this.assertCovered(tx, content, classId)
      if (audience === 'alunos') await this.assertPicked(tx, classId, picked)
      let activity = await tx.createActivity({
        requestId,
        classId,
        createdBy: actor.userId,
        createdByName: actor.name,
        createdByRole: role,
        content,
        audience,
        draftEnrollmentIds: audience === 'alunos' ? picked : [],
        dueAt,
        mayContinueAtHome,
        now,
      })
      if (instruction !== null) {
        await tx.addInstruction(activity.id, instruction, actor.userId, now)
        activity = (await tx.findActivity(activity.id, 'update')) ?? activity
      }
      if (input.pedagogicalPlan)
        await tx.addPedagogicalPlan(activity.id, {
          revision: 1,
          plan: input.pedagogicalPlan,
          instructionVersion: activity.instructionVersion,
          createdBy: actor.userId,
          createdAt: now.toISOString(),
        })
      if (open) activity = await this.openNow(tx, activity, content, actor.userId, now)
      this.deps.logger.info('institutions.school_activity.created', {
        institutionId,
        activityId: activity.id,
        kind: content.kind,
        open,
      })
      return { activity: await this.detail(tx, activity), created: true }
    })
  }

  private readAudience(raw: unknown, fallback: SchoolActivityAudience): SchoolActivityAudience {
    if (raw === undefined) return fallback
    if (!isSchoolActivityAudience(raw)) throw new SchoolInvalidError(MSG.audience)
    return raw
  }

  private readPicked(audience: SchoolActivityAudience, raw: unknown): string[] {
    if (audience === 'turma') {
      if (raw !== undefined && !(Array.isArray(raw) && raw.length === 0))
        throw new SchoolInvalidError(MSG.pickedOnlyForSome)
      return []
    }
    return readUuidList(raw, MSG.picked, SCHOOL_ACTIVITY_MAX_PICKED)
  }

  /**
   * Atribui na transação (a atividade já travada): a revisão de agora, os alunos ativos da turma (ou
   * os escolhidos que continuam ativos nela) e, para cada um, a revisão e a versão da instrução.
   */
  private async openNow(
    tx: SchoolActivitiesTx,
    activity: SchoolActivityRecord,
    content: ActivityContentSnapshot,
    actorId: string,
    now: Date,
  ): Promise<SchoolActivityRecord> {
    if (activity.dueAt !== null && Date.parse(activity.dueAt) <= now.getTime())
      throw new SchoolInvalidError(MSG.duePassed)
    const students =
      activity.audience === 'turma'
        ? await tx.classStudents(activity.classId, ['ativa'])
        : (await tx.enrollmentsByIds(activity.draftEnrollmentIds)).filter(
            (s) => s.classId === activity.classId && s.status === 'ativa',
          )
    if (activity.audience === 'alunos' && students.length === 0)
      throw new SchoolInvalidError(MSG.noneToReceive)
    const opened = await tx.updateActivity(activity.id, ['rascunho'], {
      content,
      open: { at: now },
    })
    if (!opened) throw new SchoolConflictError(MSG.draftOnly)
    await tx.addStudents(
      opened.id,
      students.map((s) => ({
        classEnrollmentId: s.enrollmentId,
        contentRevisionId: content.revisionId,
        instructionVersion: opened.instructionVersion,
        lateJoin: false,
        addedBy: actorId,
      })),
    )
    return opened
  }

  /** Atribui o rascunho: lê de novo o conteúdo (a revisão publicada de agora) e grava quem recebe. */
  async open(
    institutionId: string,
    activityId: string,
    actor: SchoolActor,
  ): Promise<SchoolActivityDetailView> {
    const draft = await this.access.read(institutionId, actor, EVERYONE, (tx, _i, role) =>
      this.visibleActivity(tx, activityId, role, actor.userId),
    )
    if (draft.status === 'encerrada') throw new SchoolConflictError(MSG.ended)
    if (draft.status === 'ativa') return this.get(institutionId, activityId, actor)
    const content = await this.resolveContent(refOf(draft.content))
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { activity, klass } = await this.lockActivity(tx, activityId, role, actor.userId)
      // Dois cliques: o segundo devolve a atividade já atribuída.
      if (activity.status === 'ativa') return this.detail(tx, activity)
      if (activity.status !== 'rascunho') throw new SchoolConflictError(MSG.ended)
      if (activity.content.kind !== content.kind || activity.content.id !== content.id)
        throw new SchoolConflictError(MSG.changed)
      if (klass.status !== 'ativa') throw new SchoolConflictError(MSG.classClosed)
      await this.assertCovered(tx, content, activity.classId)
      const opened = await this.openNow(tx, activity, content, actor.userId, now)
      this.deps.logger.info('institutions.school_activity.opened', {
        institutionId,
        activityId,
      })
      return this.detail(tx, opened)
    })
  }

  /**
   * Muda a atividade. No rascunho, tudo; depois de atribuir, só a instrução (cada mudança é uma
   * versão nova), o prazo e o "pode continuar em casa". Encerrada, nada.
   */
  async update(
    institutionId: string,
    activityId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<SchoolActivityDetailView> {
    const body = bodyOf(input)
    const now = this.now()
    const ref = body.content === undefined ? null : parseSchoolContentRef(body.content)
    if (body.content !== undefined && !ref) throw new SchoolInvalidError(MSG.content)
    const instruction =
      body.instruction === undefined ? undefined : readInstruction(body.instruction)
    const dueAt = body.dueOn === undefined ? undefined : readDue(body.dueOn, now)
    const mayContinueAtHome =
      body.mayContinueAtHome === undefined ? undefined : readFlag(body.mayContinueAtHome, false)
    const audience =
      body.audience === undefined ? undefined : this.readAudience(body.audience, 'turma')
    if (
      ref === null &&
      instruction === undefined &&
      dueAt === undefined &&
      mayContinueAtHome === undefined &&
      audience === undefined &&
      body.enrollmentIds === undefined
    )
      throw new SchoolInvalidError(MSG.invalid)
    const content = ref ? await this.resolveContent(ref) : null
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { activity, klass } = await this.lockActivity(tx, activityId, role, actor.userId)
      if (activity.status === 'encerrada') throw new SchoolConflictError(MSG.ended)
      if (
        activity.status === 'ativa' &&
        (content !== null || audience !== undefined || body.enrollmentIds !== undefined)
      )
        throw new SchoolConflictError(MSG.afterOpen)
      if (klass.status !== 'ativa') throw new SchoolConflictError(MSG.classClosed)
      const patch: SchoolActivityPatch = {}
      if (content) {
        await this.assertCovered(tx, content, activity.classId)
        patch.content = content
      }
      if (audience !== undefined || body.enrollmentIds !== undefined) {
        const next = audience ?? activity.audience
        const picked = this.readPicked(next, body.enrollmentIds)
        if (next === 'alunos') await this.assertPicked(tx, activity.classId, picked)
        patch.audience = next
        patch.draftEnrollmentIds = picked
      }
      if (dueAt !== undefined) patch.dueAt = dueAt
      if (mayContinueAtHome !== undefined) patch.mayContinueAtHome = mayContinueAtHome
      let updated: SchoolActivityRecord | null = activity
      if (Object.keys(patch).length)
        updated = await tx.updateActivity(activity.id, [activity.status], patch)
      if (!updated) throw new SchoolConflictError(MSG.changed)
      // A mesma instrução não cria versão; a diferente cria (o aluno vê a de agora ao abrir).
      if (instruction !== undefined && instruction !== activity.instruction?.text) {
        await tx.addInstruction(activity.id, instruction, actor.userId, now)
        updated = (await tx.findActivity(activity.id)) ?? updated
      }
      return this.detail(tx, updated)
    })
  }

  /** Encerra a atribuída ou descarta o rascunho. Repetir devolve a mesma. */
  async close(
    institutionId: string,
    activityId: string,
    actor: SchoolActor,
  ): Promise<SchoolActivityDetailView> {
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { activity } = await this.lockActivity(tx, activityId, role, actor.userId)
      if (activity.status === 'encerrada') return this.detail(tx, activity)
      const ended = await tx.updateActivity(activity.id, [activity.status], {
        end: {
          at: now,
          by: actor.userId,
          reason: activity.status === 'rascunho' ? 'descartada' : 'encerrada',
        },
      })
      if (!ended) throw new SchoolConflictError(MSG.changed)
      return this.detail(tx, ended)
    })
  }

  /**
   * "Enviar para quem entrou depois": a professora confirma os alunos que entraram na turma (ou
   * ganharam o acesso) depois de a atividade abrir. Recebem a revisão presa e a versão de agora.
   */
  async addStudents(
    institutionId: string,
    activityId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<{ added: number; activity: SchoolActivityDetailView }> {
    const ids = readUuidList(bodyOf(input).enrollmentIds, MSG.joiners, SCHOOL_ACTIVITY_MAX_PICKED)
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { activity, klass } = await this.lockActivity(tx, activityId, role, actor.userId)
      if (activity.status === 'rascunho') throw new SchoolConflictError(MSG.notOpen)
      if (activity.status === 'encerrada') throw new SchoolConflictError(MSG.ended)
      if (klass.status !== 'ativa') throw new SchoolConflictError(MSG.classClosed)
      const found = (await tx.enrollmentsByIds(ids)).filter(
        (s) => s.classId === activity.classId && s.status === 'ativa',
      )
      if (found.length !== ids.length) throw new SchoolInvalidError(MSG.joiners)
      const added = await tx.addStudents(
        activity.id,
        found.map((s) => ({
          classEnrollmentId: s.enrollmentId,
          contentRevisionId: activity.content.revisionId,
          instructionVersion: activity.instructionVersion,
          lateJoin: true,
          addedBy: actor.userId,
        })),
      )
      return { added, activity: await this.detail(tx, activity) }
    })
  }

  // ── O resultado (P7) ───────────────────────────────────────────────────────────────────────

  /**
   * O que cada aluno fez, em páginas por nome: na aula da Jornada, as evidências da aula no Members;
   * na biblioteca, a tentativa mais nova com a origem desta atividade. Uma leitura do Members por
   * página (depois da transação). Sem perfil (até o E5): "Ainda sem acesso". Mostra prática, não nota.
   */
  async results(
    institutionId: string,
    activityId: string,
    actor: SchoolActor,
    query: SchoolPageQuery = {},
  ): Promise<SchoolActivityResultsView> {
    const limit = readLimit(
      query.limit,
      SCHOOL_ACTIVITY_RESULTS_PAGE_SIZE,
      SCHOOL_ACTIVITY_RESULTS_PAGE_MAX,
    )
    const cursor = decodeCursor(query.cursor)
    const after = cursor ? { name: cursor[0], id: cursor[1] } : null
    const read = await this.access.read(institutionId, actor, EVERYONE, async (tx, _i, role) => {
      const activity = await this.visibleActivity(tx, activityId, role, actor.userId)
      const rows = await tx.activityStudents(activity.id, { after, limit: limit + 1 })
      const total = (await tx.studentCounts([activity.id])).get(activity.id) ?? 0
      const unread = (await tx.unread([activity.id], 'professor')).get(activity.id) ?? new Map()
      return { activity, rows, total, unread }
    })
    const { activity, total, unread } = read
    const page = read.rows.slice(0, limit)
    const profiles = [
      ...new Set(page.map((r) => r.profileId).filter((id): id is string => id !== null)),
    ]
    const now = this.now()
    let evidence: LessonEvidenceResponse | null = null
    let attempts: Map<string, SchoolAttemptView> | null = null
    let progressUnavailable = false
    if (profiles.length) {
      if (activity.content.kind === 'jornada_aula') {
        const request = { lessonIds: [activity.content.id], profileIds: profiles }
        // E6 ("Feita antes"): quando cada aluno recebeu. O que ele fez antes só volta do Members
        // quando a família deixou compartilhar com a escola. Revisão: o `created_at` vem do relógio
        // do banco e o corte do relógio do processo; o Members recusa o pedido inteiro com um
        // instante depois do corte, então cada um fica no máximo no corte.
        const assignedSince: Record<string, string> = {}
        const untilMs = now.getTime()
        for (const row of page)
          if (row.profileId) {
            const at = Math.min(Date.parse(row.createdAt), untilMs)
            const current = assignedSince[row.profileId]
            if (!current || at < Date.parse(current))
              assignedSince[row.profileId] = new Date(at).toISOString()
          }
        const result = await this.deps.gateway.lessonEvidence({
          institutionId,
          ...request,
          until: now.toISOString(),
          assignedSince,
        })
        evidence = isSuccess(result) ? parseLessonEvidenceResponse(result.body, request) : null
        progressUnavailable = evidence === null
      } else {
        const result = await this.deps.gateway.schoolAttempts({
          institutionId,
          assignmentId: activity.id,
          profileIds: profiles,
        })
        const list = isSuccess(result) ? parseSchoolAttemptsResponse(result.body) : null
        attempts = list ? new Map(list.map((a) => [a.profileId, a])) : null
        progressUnavailable = list === null
      }
      if (progressUnavailable)
        this.deps.logger.warn('institutions.school_activity.results_unavailable', {
          institutionId,
          activityId: activity.id,
        })
    }
    const counts = emptySchoolProgressCounts()
    const rows = page.map((student): SchoolActivityResultRowView => {
      const row = this.resultRow(student, activity, evidence, attempts)
      // Sem a leitura do Members, a linha não entra nas contagens (nenhum "Não começou" inventado).
      if (row.progress !== SCHOOL_ACTIVITY_PROGRESS_UNKNOWN) counts[row.progress]++
      return { ...row, unreadMessages: unread.get(student.classEnrollmentId) ?? 0 }
    })
    const last = page.at(-1)
    return {
      activityId: activity.id,
      content: contentView(activity.content),
      rows,
      counts,
      total,
      nextCursor:
        read.rows.length > limit && last ? encodeCursor([last.name, last.classEnrollmentId]) : null,
      progressUnavailable,
    }
  }

  private resultRow(
    student: ActivityStudentRecord,
    activity: SchoolActivityRecord,
    evidence: LessonEvidenceResponse | null,
    attempts: ReadonlyMap<string, SchoolAttemptView> | null,
  ): Omit<SchoolActivityResultRowView, 'unreadMessages'> {
    const base = {
      enrollmentId: student.classEnrollmentId,
      name: student.name,
      active: student.enrollmentStatus === 'ativa',
    }
    const done = (
      progress: SchoolActivityRowProgress,
      rest: Partial<SchoolActivityResultRowView>,
    ) => ({
      ...base,
      progress,
      label: schoolActivityProgressLabel(progress),
      objectives: null,
      completedAt: null,
      updatedAt: null,
      ...rest,
    })
    if (student.profileId === null) return done('sem_acesso', {})
    // O Members não respondeu (evidências ou tentativas): a situação fica sem leitura, nunca "Não
    // começou".
    if (activity.content.kind === 'jornada_aula') {
      if (!evidence) return done(SCHOOL_ACTIVITY_PROGRESS_UNKNOWN, {})
      const lessonId = activity.content.id
      const lesson = evidence.lessons.find((l) => l.lessonId === lessonId)
      const required = (lesson?.objectives ?? []).filter((o) => !o.optional)
      const mine = evidence.profiles
        .find((p) => p.profileId === student.profileId)
        ?.lessons.find((l) => l.lessonId === lessonId)
      const passed = required.filter((o) =>
        mine?.objectives.some(
          (e) => e.sectionId === o.sectionId && e.checkId === o.checkId && e.passedAt !== null,
        ),
      ).length
      const progress = schoolLessonProgress({
        available: lesson?.available === true,
        opened: mine?.opened ?? false,
        completedAt: mine?.completedAt ?? null,
        objectivesTotal: required.length,
        objectivesPassed: passed,
        verifications: mine?.verifications ?? 0,
        assignedAt: student.createdAt,
      })
      return done(progress, {
        objectives: { passed, total: required.length },
        completedAt: mine?.completedAt ?? null,
        updatedAt: mine?.lastVerificationAt ?? mine?.completedAt ?? null,
      })
    }
    if (!attempts) return done(SCHOOL_ACTIVITY_PROGRESS_UNKNOWN, {})
    const attempt = attempts.get(student.profileId) ?? null
    return done(schoolAttemptProgress(attempt), {
      completedAt: attempt?.completedAt ?? null,
      updatedAt: attempt?.updatedAt ?? null,
    })
  }

  // ── O que pede a atenção de quem dá aula (P1, revisão da A3) ───────────────────────────────

  /**
   * Revisão da A3: o que pede a atenção de quem dá aula (P1), só nas turmas da própria pessoa
   * (`class_teachers`; quem é da gestão ou da coordenação vê as turmas em que dá aula). Entram as
   * atividades abertas e as encerradas com recado de aluno sem ler (cada parte até
   * `SCHOOL_ATTENTION_MAX_ACTIVITIES`, as mais novas primeiro), com os recados sem ler e, na
   * biblioteca, os trabalhos prontos para olhar: uma leitura das tentativas no Members por atividade,
   * depois da transação. Só volta a atividade que pede alguma coisa.
   */
  async attention(institutionId: string, actor: SchoolActor): Promise<SchoolTeacherAttentionView> {
    const read = await this.access.read(
      institutionId,
      actor,
      EVERYONE,
      async (tx): Promise<AttentionRow[]> => {
        const classIds = await tx.teacherClassIds(actor.userId)
        if (!classIds.length) return []
        const open = await tx.listActivities(
          { classIds, state: 'abertas' },
          { after: null, limit: SCHOOL_ATTENTION_MAX_ACTIVITIES },
        )
        const withUnread = await tx.unreadActivities(classIds, SCHOOL_ATTENTION_MAX_ACTIVITIES)
        const byId = new Map<
          string,
          { activity: SchoolActivityRecord; unread: number; helpCalls: number }
        >()
        for (const activity of open) byId.set(activity.id, { activity, unread: 0, helpCalls: 0 })
        for (const item of withUnread) byId.set(item.activity.id, item)
        const items = [...byId.values()].sort(
          (a, b) =>
            b.activity.cursorAt.localeCompare(a.activity.cursorAt) ||
            b.activity.id.localeCompare(a.activity.id),
        )
        const counts = await tx.studentCounts(items.map((item) => item.activity.id))
        const out: AttentionRow[] = []
        for (const item of items) {
          // Só a biblioteca tem "para olhar" (a tentativa em revisão); a aula da Jornada nunca tem.
          const profiles =
            item.activity.content.kind === 'biblioteca_atividade'
              ? [
                  ...new Set(
                    (await tx.activityStudents(item.activity.id)).flatMap((s) =>
                      s.profileId ? [s.profileId] : [],
                    ),
                  ),
                ]
              : null
          out.push({ ...item, students: studentsOf(item.activity, counts), profiles })
        }
        return out
      },
    )
    const looked = await Promise.all(
      read.map((item) =>
        item.profiles ? this.readyForReview(institutionId, item.activity.id, item.profiles) : 0,
      ),
    )
    let progressUnavailable = false
    const items: SchoolTeacherAttentionItemView[] = []
    read.forEach((item, i) => {
      const toLook = looked[i] ?? null
      if (toLook === null) progressUnavailable = true
      if (item.unread > 0 || toLook !== 0)
        items.push({
          activity: activityView(item.activity, item.students),
          unreadMessages: item.unread,
          helpCalls: item.helpCalls,
          toLook,
        })
    })
    if (progressUnavailable)
      this.deps.logger.warn('institutions.school_activity.attention_unavailable', {
        institutionId,
      })
    return { items, progressUnavailable }
  }

  /** Quantos destes perfis têm a tentativa mais nova da atividade em revisão; `null` sem leitura. */
  private async readyForReview(
    institutionId: string,
    assignmentId: string,
    profileIds: readonly string[],
  ): Promise<number | null> {
    let n = 0
    for (let i = 0; i < profileIds.length; i += SCHOOL_ATTEMPTS_MAX_PROFILES) {
      const result = await this.deps.gateway.schoolAttempts({
        institutionId,
        assignmentId,
        profileIds: profileIds.slice(i, i + SCHOOL_ATTEMPTS_MAX_PROFILES),
      })
      const list = isSuccess(result) ? parseSchoolAttemptsResponse(result.body) : null
      if (!list) return null
      n += list.filter((attempt) => schoolAttemptProgress(attempt) === 'para_olhar').length
    }
    return n
  }

  // ── Os recados por atividade (P8) ──────────────────────────────────────────────────────────

  private async teacherNames(
    tx: SchoolActivitiesTx,
    messages: readonly ActivityMessageRecord[],
  ): Promise<Map<string, string | null>> {
    const ids = [
      ...new Set(messages.filter((m) => m.authorKind === 'professor').map((m) => m.authorUserId)),
    ]
    const people = ids.length ? await tx.staffPeople(ids) : []
    return new Map(people.map((p) => [p.userId, p.name]))
  }

  private messageViews(
    messages: readonly ActivityMessageRecord[],
    names: ReadonlyMap<string, string | null>,
    studentName: string,
  ): SchoolMessageView[] {
    return messages.map((m) =>
      messageView(
        m,
        m.authorKind === 'professor' ? (names.get(m.authorUserId) ?? null) : studentName,
      ),
    )
  }

  /** A conversa da atividade com um aluno, os recados mais novos primeiro (ler não marca). */
  async thread(
    institutionId: string,
    activityId: string,
    enrollmentId: string,
    actor: SchoolActor,
    query: SchoolPageQuery = {},
  ): Promise<SchoolThreadView> {
    const limit = readLimit(query.limit, SCHOOL_MESSAGES_PAGE_SIZE, SCHOOL_MESSAGES_PAGE_MAX)
    const before = decodeInstantCursor(query.cursor)
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      const activity = await this.visibleActivity(tx, activityId, role, actor.userId)
      const student = await tx.activityStudent(activity.id, enrollmentId)
      if (!student) throw new SchoolNotFoundError(MSG.student)
      const thread = await tx.threadOf(activity.id, enrollmentId)
      const rows = thread ? await tx.messages(thread.id, { before, limit: limit + 1 }) : []
      const page = rows.slice(0, limit)
      const names = await this.teacherNames(tx, page)
      const last = page.at(-1)
      return {
        activityId: activity.id,
        enrollmentId,
        studentName: student.name,
        messages: this.messageViews(page, names, student.name),
        nextCursor: rows.length > limit && last ? encodeCursor([last.cursorAt, last.id]) : null,
      }
    })
  }

  /** A professora leu os recados do aluno nesta atividade. */
  async markThreadRead(
    institutionId: string,
    activityId: string,
    enrollmentId: string,
    actor: SchoolActor,
  ): Promise<{ read: number }> {
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const activity = await this.visibleActivity(tx, activityId, role, actor.userId)
      if (!(await tx.activityStudent(activity.id, enrollmentId)))
        throw new SchoolNotFoundError(MSG.student)
      const thread = await tx.threadOf(activity.id, enrollmentId)
      return { read: thread ? await tx.markRead(thread.id, 'professor', now) : 0 }
    })
  }

  /** O recado da professora para o aluno (a atividade atribuída ou encerrada). */
  async sendMessage(
    institutionId: string,
    activityId: string,
    enrollmentId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<SchoolMessageView> {
    const text = normalizeSchoolText(bodyOf(input).body, SCHOOL_MESSAGE_MAX)
    if (text === null) throw new SchoolInvalidError(MSG.message)
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const activity = await this.visibleActivity(tx, activityId, role, actor.userId)
      if (activity.status === 'rascunho') throw new SchoolConflictError(MSG.messageDraft)
      if (!(await tx.activityStudent(activity.id, enrollmentId)))
        throw new SchoolNotFoundError(MSG.student)
      const thread = await tx.ensureThread(activity.id, enrollmentId)
      const message = await tx.addMessage({
        threadId: thread.id,
        authorKind: 'professor',
        authorUserId: actor.userId,
        body: text,
        at: now,
      })
      return messageView(message, actor.name)
    })
  }

  // ── A aula em sala (P6) ────────────────────────────────────────────────────────────────────

  private readMinutes(raw: unknown): number {
    if (raw === undefined) return Math.min(SCHOOL_SESSION_DEFAULT_MINUTES, this.sessionMaxMinutes)
    if (
      typeof raw !== 'number' ||
      !Number.isInteger(raw) ||
      raw < SCHOOL_SESSION_MIN_MINUTES ||
      raw > this.sessionMaxMinutes
    )
      throw new SchoolInvalidError(MSG.duration)
    return raw
  }

  /**
   * Começa a aula em sala na turma (uma aberta por vez). A aula que passou do fim marcado sem ninguém
   * encerrar fecha no fim marcado. A janela do Zappy só onde a regra da turma é "quando o professor
   * liga" (do 6º ao 9º).
   */
  async openSession(
    institutionId: string,
    classId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<SchoolClassSessionView> {
    const body = bodyOf(input)
    const minutes = this.readMinutes(body.durationMinutes)
    const zappyWindow = readFlag(body.zappyWindow, false)
    const assignmentId =
      body.assignmentId === undefined || body.assignmentId === null
        ? null
        : readUuid(body.assignmentId, MSG.sessionActivity)
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const klass = await this.classForWrite(tx, classId, role, actor.userId)
      const rule = schoolClassZappyRule(klass.ageBand, klass.zappyRule)
      if (zappyWindow && !schoolZappyWindowAllowed(rule))
        throw new SchoolInvalidError(MSG.zappyNotHere)
      if (assignmentId) {
        const activity = await tx.findActivity(assignmentId)
        if (activity?.classId !== klass.id || activity.status !== 'ativa')
          throw new SchoolInvalidError(MSG.sessionActivity)
      }
      const current = await tx.openSessionOf(klass.id, 'update')
      if (current) {
        if (schoolSessionOpen(current, now)) throw new SchoolConflictError(MSG.sessionOpen)
        await tx.updateSession(current.id, { closed: 'at_scheduled_end' })
      }
      const session = await tx.createSession({
        classId: klass.id,
        assignmentId,
        openedBy: actor.userId,
        openedAt: now,
        closesAt: new Date(now.getTime() + minutes * MINUTE_MS),
        zappyWindow,
      })
      this.deps.logger.info('institutions.class_session.opened', {
        institutionId,
        sessionId: session.id,
        minutes,
        zappyWindow,
      })
      return sessionView(session, rule, now)
    })
  }

  /** A aula em sala aberta agora na turma (`null` sem aula, ou depois do fim marcado). */
  async currentSession(
    institutionId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<{ session: SchoolClassSessionView | null }> {
    const now = this.now()
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      const klass = await this.classForRead(tx, classId, role, actor.userId)
      const current = await tx.openSessionOf(klass.id)
      if (!current || !schoolSessionOpen(current, now)) return { session: null }
      return {
        session: sessionView(current, schoolClassZappyRule(klass.ageBand, klass.zappyRule), now),
      }
    })
  }

  /** A sessão para mudar: a turma travada (`share`) antes da aula (`update`). */
  private async lockSession(
    tx: SchoolActivitiesTx,
    sessionId: string,
    role: SchoolStaffRole,
    userId: string,
  ): Promise<{ session: ClassSessionRecord; klass: SchoolClassRecord }> {
    const peek = await tx.findSession(sessionId)
    if (!peek) throw new SchoolNotFoundError(MSG.session)
    const klass = await tx.findClass(peek.classId, 'share')
    if (!klass || (role === 'professor' && !klass.teacherIds.includes(userId)))
      throw new SchoolNotFoundError(MSG.session)
    const session = await tx.findSession(sessionId, 'update')
    if (!session) throw new SchoolNotFoundError(MSG.session)
    return { session, klass }
  }

  /** Liga ou desliga a janela do Zappy durante a aula. */
  async updateSession(
    institutionId: string,
    sessionId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<SchoolClassSessionView> {
    const body = bodyOf(input)
    if (typeof body.zappyWindow !== 'boolean') throw new SchoolInvalidError(MSG.invalid)
    const zappyWindow = body.zappyWindow
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { session, klass } = await this.lockSession(tx, sessionId, role, actor.userId)
      if (!schoolSessionOpen(session, now)) throw new SchoolConflictError(MSG.sessionEnded)
      const rule = schoolClassZappyRule(klass.ageBand, klass.zappyRule)
      if (zappyWindow && !schoolZappyWindowAllowed(rule))
        throw new SchoolInvalidError(MSG.zappyNotHere)
      const updated = await tx.updateSession(session.id, { zappyWindow })
      if (!updated) throw new SchoolConflictError(MSG.sessionEnded)
      return sessionView(updated, rule, now)
    })
  }

  /** Encerra a aula (a janela do Zappy desliga junto). Repetir devolve a mesma. */
  async closeSession(
    institutionId: string,
    sessionId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassSessionView> {
    const now = this.now()
    return this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const { session, klass } = await this.lockSession(tx, sessionId, role, actor.userId)
      const rule = schoolClassZappyRule(klass.ageBand, klass.zappyRule)
      if (session.closedAt !== null) return sessionView(session, rule, now)
      // Antes do fim marcado, encerra agora; depois, a aula já tinha acabado no fim marcado.
      const early = now.getTime() < Date.parse(session.closesAt)
      const closed = await tx.updateSession(session.id, {
        closed: early ? { at: now, by: actor.userId } : 'at_scheduled_end',
      })
      return sessionView(closed ?? session, rule, now)
    })
  }

  /**
   * A rota interna do Members (E6, a regra do Zappy): a turma (dita, ou a da matrícula ativa do
   * perfil nesta escola), a regra que vale e se há aula em sala aberta agora.
   */
  async classSessionStatus(input: unknown): Promise<SchoolClassSessionStatusView> {
    const body = bodyOf(input)
    const institutionId = readUuid(body.institutionId, MSG.invalid)
    const hasClass = body.classId !== undefined
    const hasProfile = body.profileId !== undefined
    if (hasClass === hasProfile) throw new SchoolInvalidError(MSG.invalid)
    const ref = hasClass
      ? { classId: readUuid(body.classId, MSG.class) }
      : { profileId: readUuid(body.profileId, MSG.invalid) }
    const found = await this.deps.system.classSessionStatus(institutionId, ref)
    // Revisão da E6: o perfil fora de uma turma tem o 404 próprio (o Members só lê esse código como
    // "sem regra da escola"); a turma que não existe segue `SCHOOL_NOT_FOUND`.
    if (!found && hasProfile) throw new SchoolProfileNotInClassError()
    if (!found) throw new SchoolNotFoundError(MSG.class)
    const now = this.now()
    const zappy = schoolClassZappyRule(found.ageBand, found.zappyRule)
    const open = schoolSessionOpen(found.session, now)
    return {
      institutionId,
      classId: found.classId,
      grade: found.grade,
      ageBand: found.ageBand,
      zappy,
      open,
      sessionId: open && found.session ? found.session.id : null,
      closesAt: open && found.session ? found.session.closesAt : null,
      zappyWindow: open && Boolean(found.session?.zappyWindow),
      zappyOn: schoolZappyOn(zappy, found.session, now),
    }
  }

  // ── O aluno (K3, K4, K7): costuras para a sessão do crachá do E5 ──────────────────────────────
  // Sem rota HTTP neste lote: a sessão do aluno da escola (o claim `school`) nasce no E5, e as rotas
  // entram com ela. Cada costura roda no espaço da escola da sessão e acha o aluno pelo perfil.

  private async asStudent<T>(
    institutionId: string,
    work: (tx: SchoolActivitiesTx) => Promise<T>,
  ): Promise<T> {
    const result = await this.deps.tenant(institutionId).run(null, async (tx) => {
      if (!(await tx.institution())) throw new SchoolNotFoundError(MSG.studentActivity)
      return work(tx)
    })
    if (!result.ok) throw new SchoolNotFoundError(MSG.studentActivity)
    return result.value
  }

  /** Quem recebeu a atividade entre as matrículas abertas do perfil nesta escola. */
  private async recipientOf(
    tx: SchoolActivitiesTx,
    profileId: string,
    activityId: string,
  ): Promise<{ activity: SchoolActivityRecord; student: ActivityStudentRecord }> {
    const activity = await tx.findActivity(activityId)
    if (!activity || activity.status === 'rascunho')
      throw new SchoolNotFoundError(MSG.studentActivity)
    for (const enrollment of await tx.enrollmentsOfProfile(profileId)) {
      const student = await tx.activityStudent(activity.id, enrollment.enrollmentId)
      if (student) return { activity, student }
    }
    throw new SchoolNotFoundError(MSG.studentActivity)
  }

  private studentActivityView(
    activity: SchoolActivityRecord,
    unread: number,
  ): SchoolStudentActivityView {
    return {
      id: activity.id,
      className: activity.className,
      content: contentView(activity.content),
      instruction: activity.instruction ? { ...activity.instruction } : null,
      dueAt: activity.dueAt,
      dueOn: activity.dueAt ? assignmentDueDay(activity.dueAt) : null,
      mayContinueAtHome: activity.mayContinueAtHome,
      teacherName: activity.createdByName,
      unreadMessages: unread,
    }
  }

  /** As atividades abertas que o aluno recebeu ("Da escola", em Para fazer). */
  async studentActivities(
    institutionId: string,
    profileId: string,
  ): Promise<SchoolStudentActivityView[]> {
    return this.asStudent(institutionId, async (tx) => {
      const enrollments = (await tx.enrollmentsOfProfile(profileId)).filter(
        (e) => e.status === 'ativa',
      )
      // Sem matrícula ativa do perfil nesta escola: 404, para a rota corrigir pelo Auth (o perfil
      // da família ligado). A matrícula sem atividade é a lista vazia de sempre.
      if (!enrollments.length) throw new SchoolNotFoundError(MSG.studentEnrollment)
      // Só as que o aluno recebeu, filtradas no banco ANTES do teto: as abertas da turma para
      // outros alunos não tomam o lugar das dele.
      const received = await tx.receivedActivities(
        enrollments.map((e) => e.enrollmentId),
        STUDENT_ACTIVITIES_MAX,
      )
      const unread = await tx.unread(
        received.map((r) => r.activity.id),
        'aluno',
      )
      const seen = new Set<string>()
      const out: SchoolStudentActivityView[] = []
      for (const { activity, enrollmentId } of received) {
        if (seen.has(activity.id)) continue
        seen.add(activity.id)
        out.push(
          this.studentActivityView(activity, unread.get(activity.id)?.get(enrollmentId) ?? 0),
        )
      }
      return out
    })
  }

  /**
   * O aluno abre a atividade: vê a instrução de AGORA, e a versão que viu fica guardada (a primeira
   * abertura também).
   */
  async studentOpen(
    institutionId: string,
    profileId: string,
    activityId: string,
  ): Promise<SchoolStudentActivityView> {
    const now = this.now()
    return this.asStudent(institutionId, async (tx) => {
      const { activity, student } = await this.recipientOf(tx, profileId, activityId)
      if (activity.status !== 'ativa') throw new SchoolNotFoundError(MSG.studentActivity)
      await tx.markOpened(activity.id, student.classEnrollmentId, activity.instructionVersion, now)
      const unread = await tx.unread([activity.id], 'aluno')
      return this.studentActivityView(
        activity,
        unread.get(activity.id)?.get(student.classEnrollmentId) ?? 0,
      )
    })
  }

  /** A conversa do aluno com a professora nesta atividade; abrir marca os recados dela como lidos. */
  async studentThread(
    institutionId: string,
    profileId: string,
    activityId: string,
    query: SchoolPageQuery = {},
  ): Promise<SchoolThreadView> {
    const limit = readLimit(query.limit, SCHOOL_MESSAGES_PAGE_SIZE, SCHOOL_MESSAGES_PAGE_MAX)
    const before = decodeInstantCursor(query.cursor)
    const now = this.now()
    return this.asStudent(institutionId, async (tx) => {
      const { activity, student } = await this.recipientOf(tx, profileId, activityId)
      const thread = await tx.threadOf(activity.id, student.classEnrollmentId)
      if (thread && !before) await tx.markRead(thread.id, 'aluno', now)
      const rows = thread ? await tx.messages(thread.id, { before, limit: limit + 1 }) : []
      const page = rows.slice(0, limit)
      const names = await this.teacherNames(tx, page)
      const last = page.at(-1)
      return {
        activityId: activity.id,
        enrollmentId: student.classEnrollmentId,
        studentName: student.name,
        messages: this.messageViews(page, names, student.name),
        nextCursor: rows.length > limit && last ? encodeCursor([last.cursorAt, last.id]) : null,
      }
    })
  }

  /** O recado do aluno para a professora (só com a atividade aberta). */
  async studentSend(
    institutionId: string,
    profileId: string,
    activityId: string,
    input: unknown,
  ): Promise<SchoolMessageView> {
    const body = bodyOf(input)
    // O chamado tem caminho próprio (`studentHelp`): aqui só o recado de sempre.
    if (body.kind !== undefined && body.kind !== 'recado')
      throw new SchoolInvalidError(MSG.messageKind)
    const text = normalizeSchoolText(body.body, SCHOOL_MESSAGE_MAX)
    if (text === null) throw new SchoolInvalidError(MSG.message)
    const now = this.now()
    return this.asStudent(institutionId, async (tx) => {
      const { activity, student } = await this.recipientOf(tx, profileId, activityId)
      if (activity.status !== 'ativa') throw new SchoolConflictError(MSG.messageEnded)
      const thread = await tx.ensureThread(activity.id, student.classEnrollmentId)
      const message = await tx.addMessage({
        threadId: thread.id,
        authorKind: 'aluno',
        authorUserId: profileId,
        body: text,
        at: now,
      })
      return messageView(message, student.name)
    })
  }

  /**
   * Lote K: "Chamar a professora" (K3). Um recado do aluno marcado como `ajuda` na conversa da
   * PRÓPRIA atividade (quem recebeu, pelo perfil da sessão, na escola da sessão), só com a atividade
   * aberta. O texto é o do aluno, ou a frase do chamado com a parte da aula em que ele está.
   * Chamar de novo antes de a professora ler devolve o mesmo chamado (`created: false`).
   */
  async studentHelp(
    institutionId: string,
    profileId: string,
    activityId: string,
    input: unknown,
  ): Promise<{ message: SchoolMessageView; created: boolean }> {
    const body = bodyOf(input)
    if (body.body !== undefined && typeof body.body !== 'string')
      throw new SchoolInvalidError(MSG.message)
    if (body.part !== undefined && typeof body.part !== 'string')
      throw new SchoolInvalidError(MSG.invalid)
    const typed =
      typeof body.body === 'string' ? normalizeSchoolText(body.body, SCHOOL_MESSAGE_MAX) : null
    // A frase do chamado passa pela mesma régua do recado (sem caractere de controle, até o teto).
    const text =
      typed ??
      normalizeSchoolText(
        schoolHelpCallText(body.part as string | undefined),
        SCHOOL_MESSAGE_MAX,
      ) ??
      SCHOOL_HELP_CALL_TEXT
    const now = this.now()
    return this.asStudent(institutionId, async (tx) => {
      const { activity, student } = await this.recipientOf(tx, profileId, activityId)
      if (activity.status !== 'ativa') throw new SchoolConflictError(MSG.messageEnded)
      const thread = await tx.ensureThread(activity.id, student.classEnrollmentId)
      const { message, created } = await tx.addHelpCall({
        threadId: thread.id,
        authorUserId: profileId,
        body: text,
        at: now,
      })
      return { message: messageView(message, student.name), created }
    })
  }

  /**
   * Lote K: o Members confirma, antes de gravar a tentativa da escola na atividade da biblioteca
   * (sem conta nem família), que o perfil da sessão do crachá recebeu esta atividade: a matrícula
   * ATIVA do perfil nesta escola, a atividade aberta e da biblioteca, quem recebeu (`recipientId`) e
   * a revisão PRESA de quando recebeu. Qualquer outro caso é 404 (sem dizer qual).
   */
  async studentRecipient(input: unknown): Promise<SchoolStudentRecipientView> {
    const body = bodyOf(input)
    const institutionId = readUuid(body.institutionId, MSG.invalid)
    const profileId = readUuid(body.profileId, MSG.invalid)
    const activityId = readUuid(body.activityId, MSG.invalid)
    return this.asStudent(institutionId, async (tx) => {
      const { activity, student } = await this.recipientOf(tx, profileId, activityId)
      if (activity.status !== 'ativa' || student.enrollmentStatus !== 'ativa')
        throw new SchoolNotFoundError(MSG.studentActivity)
      if (activity.content.kind !== 'biblioteca_atividade')
        throw new SchoolNotFoundError(MSG.notLibraryActivity)
      return {
        institutionId,
        activityId: activity.id,
        enrollmentId: student.classEnrollmentId,
        recipientId: student.id,
        libraryActivityId: activity.content.id,
        revisionId: student.contentRevisionId,
      }
    })
  }

  /**
   * Revisão do C2: o Members pergunta, antes de manter a trava de sequência da aula no tablet, se o
   * perfil da sessão do crachá recebeu, numa matrícula ATIVA desta escola, uma atividade aberta da
   * Jornada para esta aula. A resposta é só sim (com o id da atividade) ou não. Sem matrícula ativa
   * do perfil, 404 (a rota corrige o perfil pelo Auth uma vez e responde que não).
   */
  async studentLessonAssignment(input: unknown): Promise<SchoolStudentLessonAssignmentView> {
    const body = bodyOf(input)
    const institutionId = readUuid(body.institutionId, MSG.invalid)
    const profileId = readUuid(body.profileId, MSG.invalid)
    const lessonId = readUuid(body.lessonId, MSG.invalid)
    return this.asStudent(institutionId, async (tx) => {
      const enrollments = (await tx.enrollmentsOfProfile(profileId)).filter(
        (e) => e.status === 'ativa',
      )
      if (!enrollments.length) throw new SchoolNotFoundError(MSG.studentEnrollment)
      const assignmentId = await tx.receivedLessonActivity(
        enrollments.map((e) => e.enrollmentId),
        lessonId,
      )
      return assignmentId
        ? { assigned: true, assignmentId }
        : { assigned: false, assignmentId: null }
    })
  }

  // ── A família (aba Escola do Família): só lê ─────────────────────────────────────────────────

  /**
   * As conversas das atividades da escola do filho, só para ler. O auth confere ANTES que o perfil é
   * da conta ou que quem acompanha tem `read_progress` (`assertFamilyChild`); a leitura filtra pelo
   * perfil (filtro de AUTORIZAÇÃO).
   */
  async familyThreads(
    accountId: string,
    profileId: string,
    guardianSessionId: string | null = null,
  ): Promise<SchoolFamilyThreadView[]> {
    await this.assertFamilyChild(accountId, profileId, {
      permission: 'read_progress',
      guardianSessionId,
    })
    const threads = await this.deps.system.familyThreads(profileId, {
      threads: FAMILY_THREADS,
      messages: FAMILY_MESSAGES,
    })
    return threads.map((thread) => ({
      institutionName: thread.institutionName,
      className: thread.className,
      activityId: thread.activityId,
      activityTitle: thread.activityTitle,
      messages: thread.messages.map((m) => messageView(m, m.authorName)),
    }))
  }

  /**
   * Lote F: a escola do filho (F4, F5, F7), só para ler: as matrículas ativas, quem dá aula e as
   * atividades que ele recebeu. O auth confere ANTES que o perfil é da conta ou que quem acompanha
   * tem `read_progress` (a mesma permissão do progresso do filho no Família).
   */
  async familySchool(
    accountId: string,
    profileId: string,
    guardianSessionId: string | null = null,
  ): Promise<SchoolFamilyChildView> {
    await this.assertFamilyChild(accountId, profileId, {
      permission: 'read_progress',
      guardianSessionId,
    })
    const records = await this.deps.system.familySchool(profileId, {
      activities: SCHOOL_FAMILY_ACTIVITIES_MAX,
    })
    return {
      enrollments: records.map((record) => ({
        institutionName: record.institutionName,
        unitName: record.unitName,
        className: record.className,
        grade: record.grade,
        teacherNames: record.teacherNames,
        activeSince: record.activeSince,
        activities: record.activities.map((activity) => ({
          activityId: activity.activityId,
          title: activity.content.title,
          parentTitle: activity.content.parentTitle,
          kind: activity.content.kind,
          number: activity.content.number,
          status: activity.status,
          dueAt: activity.dueAt,
          dueOn: activity.dueAt ? assignmentDueDay(activity.dueAt) : null,
          mayContinueAtHome: activity.mayContinueAtHome,
          receivedAt: activity.receivedAt,
          endedAt: activity.endedAt,
        })),
      })),
    }
  }

  /**
   * Marco B (B3): o "Para fazer" de CASA da própria criança: as atividades abertas da escola que ela
   * recebeu (todas as matrículas ativas, também as só de sala), com o prazo, quem passou e os recados
   * da professora ainda não lidos. A sessão é a do perfil (a conta vem do token assinado); o Auth
   * confere de novo que o perfil é da conta. Ler aqui não marca recado nenhum como lido.
   */
  async learnerHomeActivities(
    accountId: string,
    profileId: string,
  ): Promise<SchoolLearnerHomeActivityView[]> {
    await this.assertFamilyChild(accountId, profileId, {
      permission: 'read_progress',
      guardianSessionId: null,
    })
    const records = await this.deps.system.learnerHomeActivities(
      profileId,
      SCHOOL_LEARNER_HOME_ACTIVITIES_MAX,
    )
    return records.map((record) => ({
      activityId: record.activityId,
      institutionName: record.institutionName,
      className: record.className,
      kind: record.content.kind,
      contentId: record.content.id,
      contentRevisionId: record.content.revisionId,
      title: record.content.title,
      parentId: record.content.parentId,
      parentTitle: record.content.parentTitle,
      number: record.content.number,
      dueAt: record.dueAt,
      dueOn: record.dueAt ? assignmentDueDay(record.dueAt) : null,
      mayContinueAtHome: record.mayContinueAtHome,
      teacherName: record.teacherName,
      unreadMessages: record.unreadMessages,
      receivedAt: record.receivedAt,
    }))
  }

  /**
   * O adulto alcança este perfil? Quem decide é o Auth, nunca um campo do navegador:
   * - a dona do perfil (`profileOwnership`), como no E4;
   * - revisão do lote F: quem acompanha o perfil, com a sessão de responsável de agora e a
   *   `permission` na guarda de agora (`guardianAuthorization`, a mesma consulta do resgate do
   *   bilhete: `organize_activities` na correção, `read_progress` nas leituras). Sem a sessão de
   *   responsável (suporte, por exemplo), só a dona.
   * 404 sem dizer se o perfil existe; o auth fora (ou a decisão fora da forma, de outra sessão ou
   * vencida) é 502, nunca uma lista vazia nem a guarda liberada.
   */
  async assertFamilyChild(
    accountId: string,
    profileId: string,
    access: { permission: ProfileGuardianPermission; guardianSessionId: string | null },
  ): Promise<void> {
    const ownership = await this.deps.gateway.profileOwnership({ accountId, profileId })
    const valid = (ownership.body as { valid?: unknown } | null)?.valid
    if (ownership.status === 200 && valid === true) return
    if (ownership.status !== 404 && (ownership.status !== 200 || valid !== false)) {
      this.deps.logger.warn('institutions.school_activity.family_check_failed', {
        status: ownership.status,
      })
      throw new UpstreamUnavailableError()
    }
    if (!access.guardianSessionId) throw new SchoolNotFoundError(MSG.child)
    await this.assertGuardian(accountId, profileId, access.permission, access.guardianSessionId)
  }

  /** A guarda de agora no Auth, com a resposta conferida contra o pedido (a régua do Members). */
  private async assertGuardian(
    userId: string,
    profileId: string,
    permission: ProfileGuardianPermission,
    sessionId: string,
  ): Promise<void> {
    const request = GuardianAuthorizationRequestSchema.safeParse({
      actor: { userId: userId.toLowerCase(), sessionId: sessionId.toLowerCase() },
      profileId: profileId.toLowerCase(),
      permission,
    })
    if (!request.success) throw new SchoolNotFoundError(MSG.child)
    const result = await this.deps.gateway.guardianAuthorization(request.data)
    const decision =
      result.status === 200 ? GuardianAuthorizationDecisionSchema.safeParse(result.body) : null
    const now = this.now().getTime()
    const until = decision?.success ? Date.parse(decision.data.validUntil) : Number.NaN
    if (
      !decision?.success ||
      decision.data.actor.userId !== request.data.actor.userId ||
      decision.data.actor.sessionId !== request.data.actor.sessionId ||
      decision.data.profileId !== request.data.profileId ||
      decision.data.permission !== request.data.permission ||
      !(until > now) ||
      until > now + 2_000
    ) {
      this.deps.logger.warn('institutions.school_activity.family_guardian_check_failed', {
        status: result.status,
      })
      throw new UpstreamUnavailableError()
    }
    if (!decision.data.allowed) throw new SchoolNotFoundError(MSG.child)
  }
}
