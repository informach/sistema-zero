import type {
  AssignableChildView,
  AssignmentEndReason,
  AssignmentKind,
  AssignmentLessonRef,
  AssignmentListState,
  AssignmentPhase,
  AssignmentResultView,
  AssignmentStatus,
  InstitutionAssignmentsAdminView,
  InstitutionContractMode,
  InstitutionGrade,
  InstitutionKind,
  InstitutionStaffRole,
  InstitutionStatus,
} from '@sistemazero/core/institutions'
import { LESSON_SET_MAX_LESSONS, type LessonSetOption } from '@sistemazero/core/lesson-sets'
import { isSkillId, type SkillId } from '@sistemazero/core/skills'
import type { GatewayResult } from './invitation'

// A tarefa e o plano combinado (Famílias e Escolas, lote 18). Contrato das rotas, tipos e erros em
// `docs/familias-e-escolas/contratos/lote-18-tarefas.md` (seções 4, 5, 7.2 e 8.2). As réguas, os
// fatos, a nota e as vistas moram em `@sistemazero/core/institutions` (`assignments.ts`).

// ── Erros (4.8) ─────────────────────────────────────────────────────────────────────────────

/** 400 `ASSIGNMENT_INVALID`, com a frase da régua do core (12.3). */
export class AssignmentInvalidError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AssignmentInvalidError'
  }
}

/**
 * 404 `ASSIGNMENT_NOT_FOUND`: de outra instituição, fora do alcance do papel (o professor e a do
 * colega; o profissional e a criança que não atende) ou inexistente. Nada se revela.
 */
export class AssignmentNotFoundError extends Error {
  constructor() {
    super('Não encontramos esta tarefa ou este plano.')
    this.name = 'AssignmentNotFoundError'
  }
}

/** 409 `ASSIGNMENT_STATE`: a mudança não cabe no estado de agora (a frase vem do core). */
export class AssignmentStateError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AssignmentStateError'
  }
}

/** 409 `PLAN_ALREADY_OPEN`: a criança já tem um plano aberto (rascunho ou em andamento) aqui. */
export class PlanAlreadyOpenError extends Error {
  constructor() {
    super(
      'Esta criança já tem um plano combinado aberto aqui. Encerre o plano antes de combinar outro.',
    )
    this.name = 'PlanAlreadyOpenError'
  }
}

/** 409 `ASSIGNMENT_GRADING_NOT_ALLOWED`: a nota fora da escola na grade, ou sem nada a conferir. */
export class AssignmentGradingNotAllowedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AssignmentGradingNotAllowedError'
  }
}

/** 409 `LESSON_SET_UNAVAILABLE`: o conjunto não existe, é rascunho ou não está usável agora. */
export class LessonSetUnavailableError extends Error {
  constructor() {
    super('Este conjunto não está disponível agora. Escolha outro.')
    this.name = 'LessonSetUnavailableError'
  }
}

/**
 * 409 `INSTITUTION_UNAVAILABLE` (o código reaproveitado do lote 11, com a frase da tarefa): pausada
 * ou encerrada, a instituição lê e encerra, mas não cria, não passa e não muda.
 */
export class AssignmentInstitutionUnavailableError extends Error {
  constructor() {
    super(
      'Esta instituição não está em uso agora. Dá para ver e encerrar, mas não passar nem mudar.',
    )
    this.name = 'AssignmentInstitutionUnavailableError'
  }
}

/** As frases do 403 (`FORBIDDEN`) da tarefa e do plano. */
export const ASSIGNMENT_FORBIDDEN_MESSAGES = {
  notAllowed: 'Esta parte é de quem passa as tarefas e os planos da instituição.',
  /** A coordenação da clínica e da parceira pedindo o detalhe (`Modelo.txt:214`). */
  facts: 'O plano e os fatos de cada criança ficam com o profissional e com a família.',
  supportWrite: 'A sessão de suporte não passa nem muda tarefas e planos.',
  linkEnded: 'Esta parte é de quem passa as tarefas e os planos da instituição.',
} as const

/** A nota pedida num conjunto sem objetivo obrigatório nem quiz (5.6: a nota não é oferecida). */
export const ASSIGNMENT_NOT_GRADABLE_MESSAGE =
  'As aulas deste conjunto não têm objetivo nem quiz que a plataforma confira: a nota não se aplica.'

// ── Registros ───────────────────────────────────────────────────────────────────────────────

/** O retrato do conjunto tirado ao criar e ao passar (seção 4.6). */
export interface AssignmentSnapshot {
  lessonSetId: string
  lessonSetTitle: string
  courseId: string
  courseTitle: string
  lessons: AssignmentLessonRef[]
}

/** A linha de `assignments`, com as datas em ISO. */
export interface AssignmentRecord extends AssignmentSnapshot {
  id: string
  institutionId: string
  kind: AssignmentKind
  status: AssignmentStatus
  endedReason: AssignmentEndReason | null
  requestId: string | null
  createdBy: string
  createdByName: string | null
  createdByRole: InstitutionStaffRole
  lessonIds: string[]
  draftProfileIds: string[]
  planProfileId: string | null
  startsAt: string | null
  dueAt: string | null
  passedAt: string | null
  acceptLate: boolean
  grading: boolean
  objective: string | null
  weeklyLessons: number | null
  reviewOn: string | null
  focusSkills: SkillId[]
  endedAt: string | null
  endedBy: string | null
  resultsRecordedAt: string | null
  closedAt: string | null
  resultAttempts: number
  /** A próxima tentativa de gravar o resultado depois de uma falha (nulo = pode já). */
  resultNextAttemptAt: string | null
  createdAt: string
  updatedAt: string
}

/**
 * Uma criança da tarefa (ou, no rascunho, uma das escolhidas), com a inscrição lida na hora:
 * `active` = a inscrição `confirmada` agora (quem sai deixa de ser ativo sem nada ser escrito).
 */
export interface AssignmentRecipientRecord {
  profileId: string
  enrollmentId: string
  childName: string
  grade: InstitutionGrade | null
  active: boolean
  professionalUserId: string | null
}

/** O resultado gravado de uma criança (5.7). */
export interface AssignmentResultRecord extends AssignmentResultView {
  profileId: string
}

/** A tarefa com as crianças e os resultados (o detalhe e a lista). */
export interface AssignmentAggregate {
  assignment: AssignmentRecord
  /** As linhas de `assignment_recipients`; no rascunho, as crianças de `draft_profile_ids`. */
  recipients: AssignmentRecipientRecord[]
  results: AssignmentResultRecord[]
}

/** A instituição como a tarefa a lê: o tipo, a situação e os modos (a nota). */
export interface AssignmentInstitution {
  id: string
  name: string
  kind: InstitutionKind
  status: InstitutionStatus
  contractModes: InstitutionContractMode[]
}

/** Quem a lista e o detalhe deixam ver (4.2): todas, as que passou, ou as das crianças atendidas. */
export type AssignmentScopeFilter =
  | { scope: 'todas' }
  | { scope: 'proprias'; userId: string }
  | { scope: 'atendidas'; userId: string }

/** As crianças que o papel pode escolher: todas as confirmadas, ou só as que o profissional atende. */
export interface ChildReach {
  professionalUserId: string | null
}

/** O que criar grava (já passado pela régua do core e com o retrato tirado). */
export interface NewAssignment {
  kind: AssignmentKind
  requestId: string | null
  createdBy: string
  createdByName: string | null
  createdByRole: InstitutionStaffRole
  snapshot: AssignmentSnapshot
  profileIds: string[]
  pass: boolean
  startsAt: Date | null
  dueAt: Date | null
  acceptLate: boolean
  grading: boolean
  objective: string | null
  weeklyLessons: number | null
  reviewOn: string | null
  focusSkills: SkillId[]
  now: Date
}

export type CreateAssignmentOutcome =
  | { outcome: 'created'; assignment: AssignmentRecord }
  | { outcome: 'request-exists'; assignment: AssignmentRecord }
  | { outcome: 'plan-open' }
  | { outcome: 'child-out-of-reach' }

/** Os campos do rascunho a mudar (só os presentes). */
export interface DraftChanges {
  snapshot?: AssignmentSnapshot
  profileIds?: string[]
  startsAt?: Date | null
  dueAt?: Date | null
  acceptLate?: boolean
  grading?: boolean
  objective?: string | null
  weeklyLessons?: number | null
  reviewOn?: string | null
  focusSkills?: SkillId[]
}

export type UpdateDraftOutcome =
  | { outcome: 'updated'; assignment: AssignmentRecord }
  | { outcome: 'not-draft' }
  | { outcome: 'plan-open' }
  | { outcome: 'child-out-of-reach' }

/** Os campos da tarefa passada (o prazo e o atraso) ou do plano em andamento. */
export interface ActiveChanges {
  dueAt?: Date
  acceptLate?: boolean
  objective?: string | null
  weeklyLessons?: number | null
  reviewOn?: string | null
  focusSkills?: SkillId[]
}

export type PassOutcome =
  | { outcome: 'passed'; assignment: AssignmentRecord }
  | { outcome: 'not-draft' }
  | { outcome: 'child-out-of-reach' }

// ── Portas ──────────────────────────────────────────────────────────────────────────────────

/**
 * As crianças que a instituição atende agora (lote 18: a inscrição `confirmada` do lote 14). No
 * Lote 28 entra também o aluno do cadastro da escola, pela mesma porta.
 */
export interface ActiveStudentsReader {
  /** As confirmadas (só as do profissional, com o `reach`), por nome, até `limit`. */
  assignableChildren(reach: ChildReach, limit: number): Promise<AssignableChildView[]>
}

/**
 * A porta do ESPAÇO de UMA instituição (`withInstitution`). ⚠️ As consultas não filtram por
 * `institution_id`: quem filtra é a política de linha do banco (um filtro aqui esconderia uma
 * política furada). O filtro do papel (`AssignmentScopeFilter`: as que passou, as das crianças que
 * atende) é de AUTORIZAÇÃO, não de isolamento. As escritas conferem as crianças NA MESMA
 * transação (inscrição confirmada; o profissional só as que atende).
 */
export interface AssignmentTenantRepository extends ActiveStudentsReader {
  readonly institutionId: string
  /** A instituição (tipo, situação e modos); `null` quando não existe (ou não é visível). */
  institution(): Promise<AssignmentInstitution | null>
  /** A tarefa criada com o `requestId` (a idempotência de criar). */
  findByRequestId(requestId: string): Promise<AssignmentRecord | null>
  /** A tarefa com as crianças e os resultados; `null` quando não existe (ou não é visível). */
  find(assignmentId: string): Promise<AssignmentAggregate | null>
  /** Se a tarefa está no alcance do papel (o filtro de autorização da lista). */
  reaches(assignment: AssignmentRecord, filter: AssignmentScopeFilter): Promise<boolean>
  /** As mais novas do alcance, sem as descartadas, com as crianças e os resultados. */
  list(
    filter: AssignmentScopeFilter,
    state: AssignmentListState,
    limit: number,
  ): Promise<AssignmentAggregate[]>
  create(input: NewAssignment, reach: ChildReach): Promise<CreateAssignmentOutcome>
  /** Muda o rascunho (só se ainda for rascunho), conferindo as crianças de novo quando mudam. */
  updateDraft(
    assignmentId: string,
    changes: DraftChanges,
    reach: ChildReach,
  ): Promise<UpdateDraftOutcome>
  /**
   * Muda a ativa. Com `dueAt`, só enquanto o resultado não foi gravado (`results_recorded_at`
   * nulo); `null` quando o estado não deixou.
   */
  updateActive(assignmentId: string, changes: ActiveChanges): Promise<AssignmentRecord | null>
  /** Passa o rascunho: o retrato novo, as crianças conferidas de novo e gravadas, `passed_at`. */
  pass(
    assignmentId: string,
    input: { snapshot: AssignmentSnapshot; startsAt: Date; now: Date },
    reach: ChildReach,
  ): Promise<PassOutcome>
  /**
   * Encerra: o rascunho vira `descartada`; a ativa, `encerrada` (com `closed_at` quando o resultado
   * já estava gravado). `null` quando já estava encerrada.
   */
  end(assignmentId: string, actorId: string, at: Date): Promise<AssignmentRecord | null>
}

/**
 * A porta do SISTEMA (`withStaff`): o ciclo, o Admin e a gravação do resultado. ⚠️ Toda consulta
 * filtra pelo id da tarefa ou pela `institution_id`: é filtro de AUTORIZAÇÃO (o papel da equipe vê
 * todas as instituições).
 */
export interface AssignmentSystemRepository {
  findById(assignmentId: string): Promise<AssignmentRecord | null>
  /**
   * `ativa`, prazo vencido e sem resultado; o prazo mais antigo primeiro, até `limit`. Só as que
   * já podem tentar de novo (`result_next_attempt_at` nulo ou vencido): a que falha sempre sai da
   * frente e não segura as outras.
   */
  pendingDue(now: Date, limit: number): Promise<AssignmentRecord[]>
  /** `encerrada` (por quem passou) sem resultado, até `limit`, com a mesma espera do prazo. */
  pendingEnded(now: Date, limit: number): Promise<AssignmentRecord[]>
  /** Com resultado e sem `closed_at` (a janela do atraso), a menos relida primeiro, até `limit`. */
  lateOpen(limit: number): Promise<AssignmentRecord[]>
  /**
   * As crianças ativas NO CORTE: alguma inscrição DO MESMO PERFIL na instituição confirmada até o
   * corte e não encerrada antes dele (`confirmed_at <= corte` e `ended_at` nulo ou depois). Quem
   * saiu e voltou (inscrição nova) continua na tarefa.
   */
  recipientsAt(assignmentId: string, cutoff: Date): Promise<string[]>
  /** `INSERT ... ON CONFLICT (assignment_id, profile_id) DO NOTHING`; devolve quantos entraram. */
  recordResults(
    assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
    results: readonly AssignmentResultRecord[],
  ): Promise<number>
  /**
   * `results_recorded_at = at` só se ainda nulo (e `closed_at` junto com `close`). `false` quando
   * outra réplica já tinha marcado.
   */
  markRecorded(assignmentId: string, close: boolean, at: Date): Promise<boolean>
  /**
   * Grava o resultado UMA vez, numa transação com a linha da tarefa travada (`for update`): só se
   * o resultado ainda não foi gravado (`already`) e o prazo é o mesmo da leitura (`stale`: alguém
   * prorrogou enquanto o ciclo esperava o members; nada é gravado e a volta é descartada). Os
   * resultados entram com `ON CONFLICT DO NOTHING` e a marca (com `closed_at` quando `close`, ou
   * quando a tarefa já foi encerrada) sai na mesma transação. O PATCH do prazo espera a trava e
   * depois não acha mais a linha sem resultado (409).
   */
  recordResultsOnce(
    assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
    results: readonly AssignmentResultRecord[],
    opts: { close: boolean; at: Date; expectedDueAt: string | null },
  ): Promise<'recorded' | 'already' | 'stale'>
  /**
   * Soma uma tentativa falha e marca a próxima (`result_next_attempt_at`); devolve o total.
   */
  addResultAttempt(assignmentId: string, nextAttemptAt: Date): Promise<number>
  /**
   * Os resultados de quem ainda não fez as aulas ou não cumpriu os objetivos, com a inscrição
   * confirmada AGORA (quem saiu não ganha resultado novo).
   */
  lateTargets(assignmentId: string): Promise<AssignmentResultRecord[]>
  /** Atualiza as contagens, os dois fatos e as datas (5.4); "no prazo" e a nota ficam. */
  updateLate(assignmentId: string, result: AssignmentResultRecord): Promise<void>
  /** Marca a tarefa relida agora (`updated_at`): a fila do atraso anda. */
  touch(assignmentId: string, at: Date): Promise<void>
  /** `closed_at = at` só se ainda nulo (e com o resultado gravado). */
  close(assignmentId: string, at: Date): Promise<boolean>
  /** O bloco do Admin: a contagem por fase e as `limit` mais novas; `null` sem a instituição. */
  adminList(
    institutionId: string,
    now: Date,
    limit: number,
  ): Promise<InstitutionAssignmentsAdminView | null>
}

/**
 * A trava do ciclo entre réplicas (lock de SESSÃO numa conexão reservada). `false` = outra volta
 * está com a trava, e `work` não rodou.
 */
export type AssignmentCycleLock = (work: () => Promise<void>) => Promise<boolean>

/** A primeira espera depois de uma falha ao gravar o resultado (o intervalo do ciclo). */
export const ASSIGNMENT_RETRY_BASE_MS = 5 * 60_000
/** O teto da espera: a tarefa que falha sempre tenta uma vez por dia. */
export const ASSIGNMENT_RETRY_MAX_MS = 24 * 60 * 60_000

/** A espera depois da tentativa número `attempts` (5 min, 10, 20, ... até 24 h). */
export function assignmentRetryDelayMs(attempts: number): number {
  const n = Math.max(1, Math.floor(attempts))
  return Math.min(ASSIGNMENT_RETRY_MAX_MS, ASSIGNMENT_RETRY_BASE_MS * 2 ** Math.min(n - 1, 20))
}

/** Quem passa, vê ou combina, pelo vínculo do cabeçalho (`assignmentActor`). */
export interface AssignmentActor {
  userId: string
  name: string | null
  role: InstitutionStaffRole
}

/** As fases zeradas (a base da contagem do Admin). */
export function emptyPhaseCounts(): Record<AssignmentPhase, number> {
  return { rascunho: 0, agendada: 0, em_andamento: 0, prazo_encerrado: 0, encerrada: 0 }
}

// ── O fio do members (as leituras internas dos conjuntos) ────────────────────────────────────

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

function readLesson(raw: unknown): LessonSetOption['lessons'][number] | null {
  if (!isRecord(raw) || !isUuid(raw.id) || typeof raw.title !== 'string') return null
  const number = raw.number
  if (number !== null && !(typeof number === 'number' && Number.isSafeInteger(number))) return null
  return { id: raw.id.toLowerCase(), number, title: raw.title }
}

/**
 * Um `LessonSetOption` do members, remontado campo a campo (campo a mais nunca passa adiante). Fora
 * da forma (id torto, sem aula, mais de 12, aula repetida): `null`.
 */
export function parseLessonSetOption(raw: unknown): LessonSetOption | null {
  if (!isRecord(raw) || !isUuid(raw.id) || typeof raw.title !== 'string') return null
  const { description, meetings, course, lessons, skills } = raw
  if (description !== null && typeof description !== 'string') return null
  if (meetings !== null && !(typeof meetings === 'number' && Number.isSafeInteger(meetings)))
    return null
  if (!isRecord(course) || !isUuid(course.id) || typeof course.title !== 'string') return null
  if (typeof course.slug !== 'string') return null
  if (!Array.isArray(lessons) || lessons.length < 1 || lessons.length > LESSON_SET_MAX_LESSONS)
    return null
  const read: LessonSetOption['lessons'] = []
  for (const item of lessons) {
    const lesson = readLesson(item)
    if (!lesson || read.some((l) => l.id === lesson.id)) return null
    read.push(lesson)
  }
  return {
    id: raw.id.toLowerCase(),
    title: raw.title,
    description,
    meetings,
    course: { id: course.id.toLowerCase(), title: course.title, slug: course.slug },
    lessons: read,
    skills: Array.isArray(skills) ? [...new Set(skills.filter(isSkillId))] : [],
  }
}

/** `GET /members/internal/lesson-sets` → os conjuntos usáveis; `null` = members fora ou torto. */
export function lessonSetsFrom(result: GatewayResult): LessonSetOption[] | null {
  if (result.status !== 200 || !isRecord(result.body) || !Array.isArray(result.body.sets))
    return null
  const sets: LessonSetOption[] = []
  for (const raw of result.body.sets) {
    const set = parseLessonSetOption(raw)
    if (set) sets.push(set)
  }
  return sets
}

/**
 * `GET /members/internal/lesson-sets/:id` → `{set, usable}`; `'missing'` no 404 (inexistente ou
 * rascunho); `null` = members fora ou resposta torta.
 */
export function lessonSetFrom(
  result: GatewayResult,
): { set: LessonSetOption; usable: boolean } | 'missing' | null {
  if (result.status === 404) return 'missing'
  if (result.status !== 200 || !isRecord(result.body)) return null
  const set = parseLessonSetOption(result.body.set)
  if (!set || typeof result.body.usable !== 'boolean') return null
  return { set, usable: result.body.usable }
}

/** O retrato tirado de um conjunto (o nome do curso cabe na coluna de 160). */
export function snapshotOf(set: LessonSetOption): AssignmentSnapshot {
  return {
    lessonSetId: set.id,
    lessonSetTitle: [...set.title].slice(0, 120).join(''),
    courseId: set.course.id,
    courseTitle: [...set.course.title].slice(0, 160).join(''),
    lessons: set.lessons.map((lesson) => ({ ...lesson })),
  }
}
