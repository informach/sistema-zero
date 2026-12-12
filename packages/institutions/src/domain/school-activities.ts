import type { GuardianAuthorizationRequest } from '@sistemazero/core/family-identity'
import {
  type AssignmentEndReason,
  type AssignmentStatus,
  assignmentDueDay,
  type InstitutionGrade,
  type InstitutionStaffRole,
  type SchoolActivityAudience,
  type SchoolActivityContentKind,
  type SchoolActivityContentView,
  type SchoolActivityInstructionView,
  type SchoolActivityListState,
  type SchoolActivityStudentView,
  type SchoolActivityView,
  type SchoolAttemptsRequest,
  type SchoolClassAgeBand,
  type SchoolClassSessionView,
  type SchoolContentRef,
  type SchoolEnrollmentStatus,
  type SchoolMessageAuthorKind,
  type SchoolMessageKind,
  type SchoolMessageView,
  type SchoolZappyRule,
  schoolSessionOpen,
  schoolZappyOn,
  schoolZappyWindowAllowed,
} from '@sistemazero/core/institutions'
import type { GatewayResult } from './invitation'
import type {
  ContractRecord,
  SchoolClassRecord,
  SchoolInstitution,
  SchoolRowLock,
  SchoolSpaceRepository,
  SchoolStaffPerson,
  SchoolYearRecord,
} from './school'

// Sistema Zero Escola, lote E4 (04/12/2026): a atividade da turma (a linha de `assignments` com
// `class_id`), quem recebe com a versão dele, as versões da instrução, os recados por atividade e a
// aula em sala com a janela do Zappy. O vocabulário e as vistas moram em
// `@sistemazero/core/institutions` (`school-activities.ts`).

// ── Erros ───────────────────────────────────────────────────────────────────────────────────

/**
 * 409 `SCHOOL_CONTENT_UNAVAILABLE`: a aula ou a atividade não está no ar, não é da Jornada, ou a
 * escola não contratou a biblioteca para a turma.
 */
export class SchoolContentUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SchoolContentUnavailableError'
  }
}

/**
 * 404 `SCHOOL_PROFILE_NOT_IN_CLASS` (revisão da E6): o perfil não tem matrícula ativa numa turma
 * desta escola. Só a rota interna da regra do Zappy responde assim; o Members lê esse código (e só
 * ele) como "sem regra da escola".
 */
export class SchoolProfileNotInClassError extends Error {
  constructor(message = 'Este aluno não está numa turma desta escola.') {
    super(message)
    this.name = 'SchoolProfileNotInClassError'
  }
}

export const SCHOOL_ACTIVITY_MESSAGES = {
  invalid: 'Confira os dados da atividade.',
  class: 'Não encontramos esta turma nesta escola.',
  classClosed: 'Esta turma já foi encerrada.',
  notYourClass: 'Esta turma não é sua. Peça à coordenação para pôr você como professor dela.',
  activity: 'Não encontramos esta atividade nesta escola.',
  content: 'Escolha uma aula de um curso das trilhas ou uma atividade da Biblioteca Escolar.',
  contentNotFound: 'Não encontramos esta aula ou atividade.',
  contentOffline: 'Esta aula ou atividade não está no ar agora.',
  notJourney:
    'Esta aula não é de um curso das trilhas das crianças. Escolha uma aula de um curso gravado das crianças.',
  notLibrary: 'Esta atividade não é da Biblioteca Escolar.',
  libraryNotContracted:
    'A escola não contratou a Biblioteca Escolar para esta turma. Turma sem biblioteca atribui só as aulas dos cursos.',
  instruction: 'Escreva o que a turma deve fazer em até 2.000 caracteres.',
  due: 'O prazo precisa ser um dia entre hoje e daqui a um ano.',
  duePassed: 'O prazo já passou. Escolha outro dia.',
  audience: 'Escolha a turma toda ou alguns alunos.',
  picked: 'Escolha de 1 a 40 alunos com matrícula ativa nesta turma.',
  pickedOnlyForSome: 'A lista de alunos só vale quando a atividade vai para alguns alunos.',
  noneToReceive: 'Nenhum dos alunos escolhidos tem a matrícula ativa nesta turma.',
  afterOpen:
    'Depois de atribuir, só dá para mudar a instrução, o prazo e o "pode continuar em casa". Para trocar a atividade, crie uma nova; esta continua guardada.',
  ended: 'Esta atividade já foi encerrada.',
  notOpen: 'Atribua a atividade antes.',
  draftOnly: 'Esta atividade já foi atribuída.',
  changed: 'A atividade mudou enquanto você atribuía. Abra de novo e confira.',
  student: 'Este aluno não recebeu esta atividade.',
  message: 'Escreva o recado em até 2.000 caracteres.',
  messageEnded: 'A atividade foi encerrada. Os recados ficam para ler.',
  messageDraft: 'Atribua a atividade antes de mandar recados.',
  joiners: 'Escolha de 1 a 40 alunos que entraram na turma depois.',
  session: 'Não encontramos esta aula em sala nesta escola.',
  sessionOpen: 'Esta turma já está em aula. Encerre a aula de agora antes de começar outra.',
  sessionEnded: 'Esta aula já terminou.',
  duration: 'A aula dura de 10 minutos até o teto da escola.',
  zappyNotHere: 'Nesta turma, a conversa com o Zappy não é ligada pela professora.',
  sessionActivity: 'Escolha uma atividade aberta desta turma.',
  cursor: 'Não deu para continuar a lista. Abra de novo.',
  pageSize: 'Peça menos itens por página.',
  child: 'Não encontramos esta criança na sua família.',
  studentActivity: 'Não encontramos esta atividade para este aluno.',
  studentEnrollment: 'Não encontramos a matrícula deste aluno nesta escola.',
  messageKind: 'Esse tipo de recado não existe.',
  notLibraryActivity: 'Esta atividade não é da Biblioteca Escolar.',
  requestTaken:
    'Este pedido já foi usado por uma tarefa antiga desta escola. Abra a página de novo e crie a atividade.',
} as const

/**
 * O único de `assignments` para o `request_id` (por escola). Duas criações com o mesmo pedido ao
 * mesmo tempo: a segunda cai nele, e o serviço relê a que venceu numa transação nova.
 */
export const ACTIVITY_REQUEST_UNIQUE = 'assignments_request_uq'

// ── Registros ───────────────────────────────────────────────────────────────────────────────

/** O conteúdo como ficou na atividade (o retrato do nome e a revisão presa). */
export interface ActivityContentSnapshot {
  kind: SchoolActivityContentKind
  id: string
  revisionId: string
  title: string
  parentId: string
  parentTitle: string
  number: number | null
}

/** A atividade da turma (a linha de `assignments` com `class_id`), com a turma e a instrução. */
export interface SchoolActivityRecord {
  id: string
  institutionId: string
  classId: string
  className: string
  grade: InstitutionGrade
  status: AssignmentStatus
  endedReason: AssignmentEndReason | null
  requestId: string | null
  createdBy: string
  createdByName: string | null
  createdByRole: InstitutionStaffRole
  content: ActivityContentSnapshot
  audience: SchoolActivityAudience
  draftEnrollmentIds: string[]
  instructionVersion: number
  /** A instrução de agora (a da `instructionVersion`), ou `null` sem instrução. */
  instruction: SchoolActivityInstructionView | null
  dueAt: string | null
  mayContinueAtHome: boolean
  passedAt: string | null
  endedAt: string | null
  endedBy: string | null
  createdAt: string
  updatedAt: string
  /** O `created_at` com os microssegundos (o cursor da lista; o `Date` perderia a ordem). */
  cursorAt: string
}

/** A atividade aberta que o aluno recebeu, com a matrícula dele que recebeu. */
export interface ReceivedActivityRecord {
  activity: SchoolActivityRecord
  enrollmentId: string
}

export interface ActivityInstructionRecord {
  version: number
  body: string
  createdBy: string
  createdAt: string
}

/** Um aluno da turma (a matrícula e o nome do cadastro). */
export interface ClassStudentRef {
  enrollmentId: string
  classId: string
  name: string
  profileId: string | null
  status: SchoolEnrollmentStatus
  activatedAt: string | null
}

/** Quem recebeu a atividade, com a versão dele e a matrícula de agora. */
export interface ActivityStudentRecord {
  /** O `recipientId` da origem `institution_assignment` no Members. */
  id: string
  classEnrollmentId: string
  name: string
  profileId: string | null
  enrollmentStatus: SchoolEnrollmentStatus
  contentRevisionId: string
  instructionVersion: number
  seenInstructionVersion: number | null
  firstOpenedAt: string | null
  lateJoin: boolean
  createdAt: string
}

export interface ActivityThreadRecord {
  id: string
  assignmentId: string
  classEnrollmentId: string
  createdAt: string
}

export interface ActivityMessageRecord {
  id: string
  threadId: string
  authorKind: SchoolMessageAuthorKind
  /** Lote K: `ajuda` é o "Chamar a professora" do tablet (só do aluno). */
  kind: SchoolMessageKind
  authorUserId: string
  body: string
  createdAt: string
  readByStudentAt: string | null
  readByTeacherAt: string | null
  /** O `created_at` com os microssegundos (o cursor da conversa). */
  cursorAt: string
}

export interface ClassSessionRecord {
  id: string
  classId: string
  assignmentId: string | null
  openedBy: string
  openedAt: string
  closesAt: string
  closedAt: string | null
  closedBy: string | null
  zappyWindow: boolean
  updatedAt: string
}

// ── Entradas ────────────────────────────────────────────────────────────────────────────────

export interface NewSchoolActivity {
  requestId: string | null
  classId: string
  createdBy: string
  createdByName: string | null
  createdByRole: InstitutionStaffRole
  content: ActivityContentSnapshot
  audience: SchoolActivityAudience
  draftEnrollmentIds: string[]
  dueAt: Date | null
  mayContinueAtHome: boolean
  now: Date
}

export interface SchoolActivityPatch {
  content?: ActivityContentSnapshot
  audience?: SchoolActivityAudience
  draftEnrollmentIds?: string[]
  dueAt?: Date | null
  mayContinueAtHome?: boolean
  /** Atribuir: a situação, o instante e a revisão de agora (o `content` relido). */
  open?: { at: Date }
  /** Encerrar (a aberta) ou descartar (o rascunho). */
  end?: { at: Date; by: string; reason: AssignmentEndReason }
}

export interface NewActivityStudent {
  classEnrollmentId: string
  contentRevisionId: string
  instructionVersion: number
  lateJoin: boolean
  addedBy: string
}

export interface NewActivityMessage {
  threadId: string
  authorKind: SchoolMessageAuthorKind
  /** Ausente: `recado`. O chamado (`ajuda`) é só do aluno (o banco recusa o da professora). */
  kind?: SchoolMessageKind
  authorUserId: string
  body: string
  at: Date
}

export interface NewClassSession {
  classId: string
  assignmentId: string | null
  openedBy: string
  openedAt: Date
  closesAt: Date
  zappyWindow: boolean
}

export interface ClassSessionPatch {
  zappyWindow?: boolean
  /**
   * Encerrar: agora, por quem encerrou; ou no fim marcado (`closes_at`, no próprio banco: o `Date`
   * do JavaScript perderia os microssegundos), quando ninguém encerrou a tempo.
   */
  closed?: { at: Date; by: string } | 'at_scheduled_end'
}

/** O filtro da lista: as turmas que a pessoa alcança (`null` = todas) e a situação. */
export interface ActivityListFilter {
  classIds: readonly string[] | null
  classId?: string
  state: SchoolActivityListState
}

/** A página: depois de qual atividade (a ordem é a mais nova primeiro) e quantas. */
export interface ActivityPage {
  after: { createdAt: string; id: string } | null
  limit: number
}

/** A página dos alunos que receberam (a ordem é o nome e a matrícula). */
export interface StudentPage {
  after: { name: string; id: string } | null
  limit: number
}

/** A página dos recados (os mais novos primeiro). */
export interface MessagePage {
  before: { createdAt: string; id: string } | null
  limit: number
}

/** Quem leu: a professora lê os recados do aluno; o aluno, os da professora. */
export type MessageReader = 'professor' | 'aluno'

// ── Portas ──────────────────────────────────────────────────────────────────────────────────

/**
 * O que o espaço da escola lê e grava numa transação (`withInstitution`). ⚠️ Sem filtro por
 * `institution_id`: quem filtra é a política de linha. Os filtros por pessoa, turma e perfil são de
 * AUTORIZAÇÃO.
 */
export interface SchoolActivitiesTx {
  institution(): Promise<SchoolInstitution | null>
  findClass(classId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord | null>
  /** Trilhas por faixa (G1b): o ano letivo da turma (o ranking só vale no ano em curso). */
  findYear(yearId: string): Promise<SchoolYearRecord | null>
  contractInForce(): Promise<ContractRecord | null>
  staffPeople(userIds: readonly string[]): Promise<SchoolStaffPerson[]>
  /** As turmas em que a pessoa dá aula (todas as situações). */
  teacherClassIds(userId: string): Promise<string[]>
  /** Os alunos da turma nas situações pedidas, em ordem de nome. */
  classStudents(
    classId: string,
    statuses: readonly SchoolEnrollmentStatus[],
  ): Promise<ClassStudentRef[]>
  enrollmentsByIds(ids: readonly string[]): Promise<ClassStudentRef[]>
  /** As matrículas abertas do perfil nesta escola (a sessão do aluno, E5). */
  enrollmentsOfProfile(profileId: string): Promise<ClassStudentRef[]>
  /** A atividade da turma (a tarefa antiga não aparece). Com `lock`, travada até o fim. */
  findActivity(id: string, lock?: SchoolRowLock): Promise<SchoolActivityRecord | null>
  findActivityByRequest(requestId: string): Promise<SchoolActivityRecord | null>
  listActivities(filter: ActivityListFilter, page: ActivityPage): Promise<SchoolActivityRecord[]>
  /**
   * As atividades abertas que alguma destas matrículas recebeu (a junção com `assignment_students`
   * vem antes do teto), as mais novas primeiro, até `limit`.
   */
  receivedActivities(
    enrollmentIds: readonly string[],
    limit: number,
  ): Promise<ReceivedActivityRecord[]>
  /**
   * Revisão do C2: a atividade aberta da Jornada para esta aula que alguma destas matrículas
   * recebeu (a mais nova), ou `null`. O rascunho e a encerrada não contam.
   */
  receivedLessonActivity(enrollmentIds: readonly string[], lessonId: string): Promise<string | null>
  createActivity(input: NewSchoolActivity): Promise<SchoolActivityRecord>
  /** Muda só se a situação ainda é uma das esperadas (`null` quando não). */
  updateActivity(
    id: string,
    expected: readonly AssignmentStatus[],
    patch: SchoolActivityPatch,
  ): Promise<SchoolActivityRecord | null>
  /** Grava uma versão nova da instrução e devolve o número dela. */
  addInstruction(activityId: string, body: string, createdBy: string, at: Date): Promise<number>
  /** As versões da instrução, da mais nova para a mais velha. */
  pedagogicalIndicatorContents(
    classId: string,
    query: import('@sistemazero/core/pedagogical-indicators').PedagogicalContentQuery,
  ): Promise<import('@sistemazero/core/pedagogical-indicators').PedagogicalContentOptions>
  pedagogicalIndicators(
    classId: string,
    filters: import('@sistemazero/core/pedagogical-indicators').PedagogicalIndicatorFilters,
  ): Promise<import('@sistemazero/core/pedagogical-indicators').PedagogicalIndicatorMeasure[]>
  pedagogicalObservations(
    activityId: string,
    enrollmentId: string,
  ): Promise<import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision[]>
  addPedagogicalObservation(
    activityId: string,
    enrollmentId: string,
    record: import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision,
  ): Promise<void>
  pedagogicalPlans(
    activityId: string,
  ): Promise<import('@sistemazero/core/pedagogical-planning').GuidePlanningRevision[]>
  addPedagogicalPlan(
    activityId: string,
    revision: import('@sistemazero/core/pedagogical-planning').GuidePlanningRevision,
  ): Promise<void>
  instructions(activityId: string): Promise<ActivityInstructionRecord[]>
  /** Quem recebeu, em ordem de nome (todos, ou uma página). */
  activityStudents(activityId: string, page?: StudentPage): Promise<ActivityStudentRecord[]>
  activityStudent(activityId: string, enrollmentId: string): Promise<ActivityStudentRecord | null>
  /** Quantos receberam cada atividade. */
  studentCounts(activityIds: readonly string[]): Promise<Map<string, number>>
  /** Grava quem recebe (quem já recebeu fica como está). Devolve quantos entraram. */
  addStudents(activityId: string, rows: readonly NewActivityStudent[]): Promise<number>
  /** Marca o que o aluno abriu: a versão de agora e, na primeira vez, quando. */
  markOpened(activityId: string, enrollmentId: string, version: number, at: Date): Promise<void>
  threadOf(activityId: string, enrollmentId: string): Promise<ActivityThreadRecord | null>
  /** A conversa de quem recebeu (cria se ainda não existe; repetir devolve a mesma). */
  ensureThread(activityId: string, enrollmentId: string): Promise<ActivityThreadRecord>
  messages(threadId: string, page: MessagePage): Promise<ActivityMessageRecord[]>
  addMessage(input: NewActivityMessage): Promise<ActivityMessageRecord>
  /**
   * Lote K: o chamado do aluno ("Chamar a professora") que a professora ainda não leu, o mais novo.
   * Chamar de novo antes de ela ler devolve este (nada de fila de chamados repetidos).
   */
  openHelpCall(threadId: string): Promise<ActivityMessageRecord | null>
  /**
   * Lote K: grava o chamado do aluno; com um chamado aberto na conversa (o único parcial
   * `assignment_messages_open_help_uq`, também em dois toques ao mesmo tempo), devolve esse.
   */
  addHelpCall(
    input: Omit<NewActivityMessage, 'authorKind' | 'kind'>,
  ): Promise<{ message: ActivityMessageRecord; created: boolean }>
  /** Marca como lidos os recados do outro lado. Devolve quantos. */
  markRead(threadId: string, reader: MessageReader, at: Date): Promise<number>
  /** Por matrícula, os recados do outro lado ainda não lidos por quem lê, nas atividades pedidas. */
  unread(
    activityIds: readonly string[],
    reader: MessageReader,
  ): Promise<Map<string, Map<string, number>>>
  /**
   * Revisão da A3 ("Pede sua atenção", P1): as atividades destas turmas (abertas e encerradas, nunca
   * o rascunho nem o descartado) com recado de aluno que a equipe ainda não leu, com quantos, as
   * mais novas primeiro, até `limit`. A turma é filtro de AUTORIZAÇÃO; a escola é a da política.
   */
  unreadActivities(
    classIds: readonly string[],
    limit: number,
  ): Promise<{ activity: SchoolActivityRecord; unread: number; helpCalls: number }[]>
  /** A aula aberta da turma (sem `closed_at`; pode ter passado do fim marcado). */
  openSessionOf(classId: string, lock?: SchoolRowLock): Promise<ClassSessionRecord | null>
  findSession(id: string, lock?: SchoolRowLock): Promise<ClassSessionRecord | null>
  createSession(input: NewClassSession): Promise<ClassSessionRecord>
  updateSession(id: string, patch: ClassSessionPatch): Promise<ClassSessionRecord | null>
}

/** A porta do espaço de UMA escola para a atividade (cada `run` é uma transação). */
export interface SchoolActivitiesTenantRepository
  extends SchoolSpaceRepository<SchoolActivitiesTx> {
  readonly institutionId: string
}

/** A conversa como a família lê (o perfil já conferido no auth). */
export interface FamilyThreadRecord {
  institutionName: string
  className: string
  activityId: string
  activityTitle: string
  messages: (ActivityMessageRecord & { authorName: string | null })[]
}

/**
 * Lote F: a matrícula ATIVA do filho numa escola, como a família lê (o perfil já conferido no auth).
 * Só o que a tela da família mostra: a escola, a turma, quem dá aula, desde quando e as atividades
 * que ele recebeu (nada do que fez, nada dos colegas).
 */
export interface FamilySchoolRecord {
  institutionName: string
  unitName: string | null
  className: string
  grade: InstitutionGrade
  teacherNames: string[]
  activeSince: string | null
  activities: {
    activityId: string
    content: ActivityContentSnapshot
    status: 'ativa' | 'encerrada'
    dueAt: string | null
    mayContinueAtHome: boolean
    receivedAt: string
    endedAt: string | null
  }[]
}

/** A turma e a aula aberta, para a rota interna do Members (a regra do Zappy, E6). */
export interface ClassSessionStatusRecord {
  classId: string
  grade: InstitutionGrade
  /** A faixa da turma: decide a regra do Zappy (decisão de 07/12/2026). */
  ageBand: SchoolClassAgeBand
  zappyRule: SchoolZappyRule | null
  session: ClassSessionRecord | null
}

/**
 * A porta do SISTEMA (`withStaff`). ⚠️ Toda consulta filtra pela escola e pela turma pedidas, ou
 * pelo perfil já conferido no auth: é a autorização.
 */
export interface SchoolActivitiesSystemRepository {
  /** A turma (pela matrícula aberta do perfil, quando vem o perfil) e a aula aberta dela. */
  classSessionStatus(
    institutionId: string,
    ref: { classId: string } | { profileId: string },
  ): Promise<ClassSessionStatusRecord | null>
  /** As conversas das atividades do perfil, em todas as escolas, as mais novas primeiro. */
  familyThreads(
    profileId: string,
    limits: { threads: number; messages: number },
  ): Promise<FamilyThreadRecord[]>
  /**
   * Lote F: as matrículas ATIVAS do perfil, em todas as escolas, com as atividades abertas e
   * encerradas que ele recebeu (as abertas primeiro, até `activities` por matrícula).
   */
  familySchool(profileId: string, limits: { activities: number }): Promise<FamilySchoolRecord[]>
  /**
   * Marco B (B3): as atividades ABERTAS que o perfil recebeu, em todas as matrículas ativas (também
   * as só de sala), com a escola, a turma, quem passou e os recados da professora ainda não lidos
   * por ele. O perfil já conferido (a sessão da própria criança, em casa). Prazo mais perto primeiro.
   */
  learnerHomeActivities(profileId: string, limit: number): Promise<LearnerHomeActivityRecord[]>
}

/** Marco B (B3): uma atividade da escola como a criança lê em casa. */
export interface LearnerHomeActivityRecord {
  activityId: string
  institutionName: string
  className: string
  content: ActivityContentSnapshot
  dueAt: string | null
  mayContinueAtHome: boolean
  teacherName: string | null
  unreadMessages: number
  receivedAt: string
}

/**
 * A borda pelo serviço para a atividade: a leitura do conteúdo e das tentativas no Members
 * (consumidor HMAC `institutions`).
 */
export interface SchoolContentGateway {
  /**
   * `POST /members/internal/school-content/resolve`: 200 `{content}`; 404 sem a aula ou atividade;
   * 409 `SCHOOL_CONTENT_UNAVAILABLE` na aula de curso que não é das crianças, gravado.
   */
  resolveSchoolContent(ref: SchoolContentRef): Promise<GatewayResult>
  /** `POST /members/internal/school-content/attempts`: 200 `{attempts}`. */
  schoolAttempts(input: SchoolAttemptsRequest): Promise<GatewayResult>
}

/**
 * Revisão do lote F: a guarda de agora no Auth (`POST /auth/internal/guardian-authorization`, a
 * mesma consulta do Members e do resgate do bilhete): o adulto, com a sessão de responsável de
 * agora, tem a guarda do perfil com aquela permissão? 200 com a decisão do core
 * (`GuardianAuthorizationDecisionSchema`).
 */
export interface FamilyGuardianGateway {
  guardianAuthorization(input: GuardianAuthorizationRequest): Promise<GatewayResult>
}

// ── Vistas ──────────────────────────────────────────────────────────────────────────────────

export function contentView(content: ActivityContentSnapshot): SchoolActivityContentView {
  return { ...content }
}

export function activityView(record: SchoolActivityRecord, students: number): SchoolActivityView {
  return {
    id: record.id,
    classId: record.classId,
    className: record.className,
    grade: record.grade,
    status: record.status,
    content: contentView(record.content),
    audience: record.audience,
    instruction: record.instruction ? { ...record.instruction } : null,
    dueAt: record.dueAt,
    dueOn: record.dueAt ? assignmentDueDay(record.dueAt) : null,
    mayContinueAtHome: record.mayContinueAtHome,
    createdBy: {
      userId: record.createdBy,
      name: record.createdByName,
      role: record.createdByRole,
    },
    createdAt: record.createdAt,
    openedAt: record.passedAt,
    endedAt: record.endedAt,
    students,
  }
}

export function activityStudentView(
  record: ActivityStudentRecord,
  unread: number,
): SchoolActivityStudentView {
  return {
    enrollmentId: record.classEnrollmentId,
    name: record.name,
    active: record.enrollmentStatus === 'ativa',
    hasProfile: record.profileId !== null,
    contentRevisionId: record.contentRevisionId,
    instructionVersion: record.instructionVersion,
    seenInstructionVersion: record.seenInstructionVersion,
    firstOpenedAt: record.firstOpenedAt,
    lateJoin: record.lateJoin,
    addedAt: record.createdAt,
    unreadMessages: unread,
  }
}

export function messageView(
  record: ActivityMessageRecord,
  authorName: string | null,
): SchoolMessageView {
  return {
    id: record.id,
    author: record.authorKind,
    kind: record.kind,
    authorName,
    body: record.body,
    createdAt: record.createdAt,
    readAt: record.authorKind === 'professor' ? record.readByStudentAt : record.readByTeacherAt,
  }
}

export function sessionView(
  record: ClassSessionRecord,
  rule: SchoolZappyRule,
  now: Date,
): SchoolClassSessionView {
  const open = schoolSessionOpen(record, now)
  return {
    id: record.id,
    classId: record.classId,
    assignmentId: record.assignmentId,
    openedBy: record.openedBy,
    openedAt: record.openedAt,
    closesAt: record.closesAt,
    closedAt: record.closedAt,
    open,
    zappy: rule,
    zappyWindowAllowed: schoolZappyWindowAllowed(rule),
    // A janela só vale com a aula aberta: a que passou do fim marcado já está desligada.
    zappyWindow: open && record.zappyWindow,
    zappyOn: schoolZappyOn(rule, record, now),
  }
}
