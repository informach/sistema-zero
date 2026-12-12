/**
 * Sistema Zero Escola, lote E4 (04/12/2026): a atividade da escola (a tarefa da turma, presa a uma
 * aula da Jornada pela revisão publicada do curso ou a uma revisão de atividade da Biblioteca
 * Escolar), a instrução com versões, a versão de cada aluno, os recados por atividade e a aula em
 * sala com a janela do Zappy. Os ids são gravados no banco do `institutions` (CHECKs): valor novo
 * é acréscimo, com CHECK novo lá. As vistas servem o app Escola (telas P3, P5, P6, P7 e P8), o Kids
 * (K3 e K4, pela sessão do crachá do E5) e o Família (aba Escola, só leitura).
 *
 * Também mora aqui o fio entre o `institutions` e o Members: a leitura do conteúdo
 * (`POST /members/internal/school-content/resolve`) e das tentativas das atividades com origem
 * `institution_assignment` (`POST /members/internal/school-content/attempts`).
 *
 * Sem zod e sem nada de servidor: roda no navegador.
 */

import type { AssignmentStatus } from './assignments'
import type { InstitutionGrade, InstitutionStaffRole } from './index'
import {
  SCHOOL_CLASS_MAX_STUDENTS,
  type SchoolClassAgeBand,
  type SchoolModule,
  type SchoolZappyRule,
} from './school'
import type { SchoolEnrollmentStatus } from './school-students'

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Instante ISO com fuso (`Z` ou `-03:00`), legível. */
function isInstant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  )
}

// ── O conteúdo da atividade ─────────────────────────────────────────────────────────────────

/**
 * O que a atividade aponta: uma aula da Jornada (presa à revisão publicada do curso) ou uma
 * atividade da Biblioteca Escolar (presa à revisão da atividade).
 */
export const SCHOOL_ACTIVITY_CONTENT_KINDS = ['jornada_aula', 'biblioteca_atividade'] as const
export type SchoolActivityContentKind = (typeof SCHOOL_ACTIVITY_CONTENT_KINDS)[number]

export const SCHOOL_ACTIVITY_CONTENT_KIND_LABELS: Readonly<
  Record<SchoolActivityContentKind, string>
> = {
  jornada_aula: 'Curso',
  biblioteca_atividade: 'Biblioteca Escolar',
}

export function isSchoolActivityContentKind(value: unknown): value is SchoolActivityContentKind {
  return includes(SCHOOL_ACTIVITY_CONTENT_KINDS, value)
}

/** Os módulos do contrato que são bibliotecas (as Oficinas são módulo, mas não biblioteca). */
export type SchoolLibraryModule = Exclude<SchoolModule, 'oficinas'>

/**
 * A biblioteca do Members que cada biblioteca do contrato cobre, pelo slug (imutável no Members).
 * A atividade de outra biblioteca não é atribuível pela escola.
 */
export const SCHOOL_MODULE_LIBRARY_SLUGS: Readonly<Record<SchoolLibraryModule, string>> = {
  biblioteca_escolar: 'biblioteca-escolar',
}

/** A biblioteca do contrato que cobre a biblioteca do Members com este slug (ou `null`). */
export function schoolModuleForLibrary(slug: string | null): SchoolLibraryModule | null {
  if (!slug) return null
  const found = (Object.keys(SCHOOL_MODULE_LIBRARY_SLUGS) as SchoolLibraryModule[]).find(
    (module) => SCHOOL_MODULE_LIBRARY_SLUGS[module] === slug,
  )
  return found ?? null
}

// ── Para quem, a situação e os limites ──────────────────────────────────────────────────────

/** Para quem: a turma toda (os alunos ativos de hoje) ou alguns alunos escolhidos da lista. */
export const SCHOOL_ACTIVITY_AUDIENCES = ['turma', 'alunos'] as const
export type SchoolActivityAudience = (typeof SCHOOL_ACTIVITY_AUDIENCES)[number]

export const SCHOOL_ACTIVITY_AUDIENCE_LABELS: Readonly<Record<SchoolActivityAudience, string>> = {
  turma: 'A turma toda',
  alunos: 'Alguns alunos',
}

export function isSchoolActivityAudience(value: unknown): value is SchoolActivityAudience {
  return includes(SCHOOL_ACTIVITY_AUDIENCES, value)
}

/**
 * A atividade reaproveita as situações da tarefa (`assignments.status`): o rascunho, a aberta
 * (`ativa`, quando a professora atribui) e a encerrada.
 */
export const SCHOOL_ACTIVITY_STATUS_LABELS: Readonly<Record<AssignmentStatus, string>> = {
  rascunho: 'Rascunho',
  ativa: 'Aberta',
  encerrada: 'Encerrada',
}

/** O filtro da lista das atividades. */
export const SCHOOL_ACTIVITY_LIST_STATES = ['abertas', 'rascunhos', 'encerradas'] as const
export type SchoolActivityListState = (typeof SCHOOL_ACTIVITY_LIST_STATES)[number]

export function isSchoolActivityListState(value: unknown): value is SchoolActivityListState {
  return includes(SCHOOL_ACTIVITY_LIST_STATES, value)
}

/** A instrução e cada recado têm até 2.000 caracteres. */
export const SCHOOL_ACTIVITY_INSTRUCTION_MAX = 2000
export const SCHOOL_MESSAGE_MAX = 2000
/** O título guardado do conteúdo (o retrato do nome da aula ou da atividade). */
export const SCHOOL_ACTIVITY_TITLE_MAX = 160
/** Os alunos escolhidos de uma vez: no máximo os de uma turma cheia. */
export const SCHOOL_ACTIVITY_MAX_PICKED = SCHOOL_CLASS_MAX_STUDENTS
/** A lista das atividades vem em páginas. */
export const SCHOOL_ACTIVITY_PAGE_SIZE = 50
export const SCHOOL_ACTIVITY_PAGE_MAX = 100
/** O resultado vem em páginas de alunos (uma leitura do Members por página). */
export const SCHOOL_ACTIVITY_RESULTS_PAGE_SIZE = 40
export const SCHOOL_ACTIVITY_RESULTS_PAGE_MAX = 60
/** Os recados de uma conversa vêm em páginas (os mais novos primeiro). */
export const SCHOOL_MESSAGES_PAGE_SIZE = 50
export const SCHOOL_MESSAGES_PAGE_MAX = 200

/**
 * O texto livre da instrução e do recado: NFC, quebras de linha `\n`, sem outro caractere de
 * controle, sem espaço sobrando nas pontas e no máximo uma linha em branco seguida. Vazio ou acima
 * de `max` caracteres (contados como o `char_length` do banco) devolve `null`.
 */
export function normalizeSchoolText(raw: unknown, max: number): string | null {
  if (typeof raw !== 'string') return null
  const text = raw
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[^\P{Cc}\n]/gu, '')
    .replace(/[ \u00a0]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (text === '') return null
  return [...text].length <= max ? text : null
}

// ── A aula em sala e a janela do Zappy ──────────────────────────────────────────────────────

/** A aula em sala dura 50 minutos quando a professora não diz outra duração. */
export const SCHOOL_SESSION_DEFAULT_MINUTES = 50
export const SCHOOL_SESSION_MIN_MINUTES = 10
/** O teto do banco (4 horas). O teto do serviço vem do env (`CLASS_SESSION_MAX_MINUTES`, 120). */
export const SCHOOL_SESSION_MAX_MINUTES = 240
export const SCHOOL_SESSION_CONFIGURED_MAX_MINUTES = 120

/** A aula em sala está aberta agora: não foi encerrada e o fim marcado ainda não chegou. */
export function schoolSessionOpen(
  session: { closesAt: string; closedAt: string | null } | null,
  now: Date,
): boolean {
  if (!session || session.closedAt !== null) return false
  const closesAt = Date.parse(session.closesAt)
  return Number.isFinite(closesAt) && now.getTime() < closesAt
}

/**
 * A janela do Zappy só existe onde a regra da turma é "quando o professor liga" (`em_aula`): do 6º
 * ao 9º ano e no médio que escolheu assim (`schoolClassZappyRule`).
 */
export function schoolZappyWindowAllowed(rule: SchoolZappyRule): boolean {
  return rule === 'em_aula'
}

/**
 * A conversa com o Zappy vale agora? `livre`, sempre; `desligado`, nunca; `em_aula`, só com a aula
 * em sala aberta e a janela ligada pela professora (desliga sozinha no fim da aula).
 */
export function schoolZappyOn(
  rule: SchoolZappyRule,
  session: { closesAt: string; closedAt: string | null; zappyWindow: boolean } | null,
  now: Date,
): boolean {
  if (rule === 'livre') return true
  if (rule === 'desligado') return false
  return Boolean(session?.zappyWindow) && schoolSessionOpen(session, now)
}

// ── A situação de cada aluno no resultado (P7) ──────────────────────────────────────────────

/**
 * O que o aluno fez nesta atividade da escola (nunca é nota): sem acesso ainda (sem perfil até o
 * E5), não começou, em andamento, parou no meio, para a professora olhar, concluiu (a aula da
 * Jornada), concluiu sem apoio e com apoio (a atividade da biblioteca) e fora do ar.
 */
export const SCHOOL_ACTIVITY_PROGRESS = [
  'sem_acesso',
  'nao_comecou',
  'em_andamento',
  'parou',
  'para_olhar',
  'concluiu',
  'concluiu_sem_apoio',
  'concluiu_com_apoio',
  'feita_antes',
  'fora_do_ar',
] as const
export type SchoolActivityProgress = (typeof SCHOOL_ACTIVITY_PROGRESS)[number]

export const SCHOOL_ACTIVITY_PROGRESS_LABELS: Readonly<Record<SchoolActivityProgress, string>> = {
  sem_acesso: 'Ainda sem acesso',
  nao_comecou: 'Não começou',
  em_andamento: 'Em andamento',
  parou: 'Parou no meio',
  para_olhar: 'Para você olhar',
  concluiu: 'Concluiu',
  concluiu_sem_apoio: 'Concluiu sem apoio',
  concluiu_com_apoio: 'Concluiu com apoio',
  feita_antes: 'Feita antes',
  fora_do_ar: 'Fora do ar',
}

export function emptySchoolProgressCounts(): Record<SchoolActivityProgress, number> {
  const out = {} as Record<SchoolActivityProgress, number>
  for (const key of SCHOOL_ACTIVITY_PROGRESS) out[key] = 0
  return out
}

/**
 * A linha sem a situação lida (revisão do E4): o Members não respondeu as evidências ou as
 * tentativas. Não é "Não começou" e fica fora das contagens (`progressUnavailable`). Quem não tem
 * perfil continua "Ainda sem acesso", que não depende do Members.
 */
export const SCHOOL_ACTIVITY_PROGRESS_UNKNOWN = 'sem_leitura'
export type SchoolActivityRowProgress =
  | SchoolActivityProgress
  | typeof SCHOOL_ACTIVITY_PROGRESS_UNKNOWN

/** A frase de cada situação da linha, também a da linha sem leitura. */
export function schoolActivityProgressLabel(progress: SchoolActivityRowProgress): string {
  return progress === SCHOOL_ACTIVITY_PROGRESS_UNKNOWN
    ? 'Sem informação agora'
    : SCHOOL_ACTIVITY_PROGRESS_LABELS[progress]
}

/** Os estados da tentativa no Members (`activity_attempts.state`). */
export const SCHOOL_ATTEMPT_STATES = [
  'created',
  'in_progress',
  'paused',
  'ready_for_review',
  'completed',
  'closed_pending_validation',
  'abandoned',
  'blocked_by_policy',
] as const
export type SchoolAttemptState = (typeof SCHOOL_ATTEMPT_STATES)[number]

export const SCHOOL_ATTEMPT_COMPLETION_MODES = ['independent', 'with_support'] as const
export type SchoolAttemptCompletionMode = (typeof SCHOOL_ATTEMPT_COMPLETION_MODES)[number]

/** A situação na atividade da biblioteca, pela tentativa mais nova com a origem da atividade. */
export function schoolAttemptProgress(
  attempt: { state: SchoolAttemptState; completionMode: SchoolAttemptCompletionMode | null } | null,
): SchoolActivityProgress {
  if (!attempt) return 'nao_comecou'
  switch (attempt.state) {
    case 'completed':
      return attempt.completionMode === 'with_support' ? 'concluiu_com_apoio' : 'concluiu_sem_apoio'
    case 'ready_for_review':
      return 'para_olhar'
    case 'abandoned':
    case 'blocked_by_policy':
      return 'parou'
    default:
      return 'em_andamento'
  }
}

/**
 * A situação na aula da Jornada, pelas evidências da aula: fora do ar quando a aula não está no
 * ar; concluiu com a aula concluída e os objetivos obrigatórios cumpridos; em andamento com algo
 * aberto ou feito; senão, não começou.
 */
export function schoolLessonProgress(input: {
  available: boolean
  opened: boolean
  completedAt: string | null
  objectivesTotal: number
  objectivesPassed: number
  verifications: number
  /**
   * E6 ("Feita antes"): quando o aluno recebeu a atividade. A conclusão de antes só chega à escola
   * quando a família deixou (o Members tira o resto), e aparece como "Feita antes".
   */
  assignedAt?: string | null
}): SchoolActivityProgress {
  if (!input.available) return 'fora_do_ar'
  if (
    input.completedAt !== null &&
    input.assignedAt &&
    Date.parse(input.completedAt) < Date.parse(input.assignedAt)
  )
    return 'feita_antes'
  if (input.completedAt !== null && input.objectivesPassed >= input.objectivesTotal)
    return 'concluiu'
  if (
    input.opened ||
    input.completedAt !== null ||
    input.objectivesPassed > 0 ||
    input.verifications > 0
  )
    return 'em_andamento'
  return 'nao_comecou'
}

// ── O fio com o Members ─────────────────────────────────────────────────────────────────────

/** O pedido de `POST /members/internal/school-content/resolve`. */
export type SchoolContentRef =
  | { kind: 'jornada_aula'; lessonId: string }
  | { kind: 'biblioteca_atividade'; activityId: string }

/** Lê o pedido (os ids em minúsculas); fora da forma, `null`. */
export function parseSchoolContentRef(input: unknown): SchoolContentRef | null {
  if (!isRecord(input)) return null
  if (input.kind === 'jornada_aula' && isUuid(input.lessonId))
    return { kind: 'jornada_aula', lessonId: input.lessonId.toLowerCase() }
  if (input.kind === 'biblioteca_atividade' && isUuid(input.activityId))
    return { kind: 'biblioteca_atividade', activityId: input.activityId.toLowerCase() }
  return null
}

/**
 * A resposta da leitura do conteúdo (200 `{content}`). Na Jornada, `id` é a aula, `revisionId` a
 * revisão publicada do curso (a mesma régua da execução da Jornada) e `parentId` o curso; na
 * biblioteca, `id` é a atividade, `revisionId` a revisão publicada de agora e `parentId` a
 * biblioteca, com o slug. `available`: o curso e a aula publicados; a biblioteca publicada e a
 * revisão sem retirada que bloqueia.
 */
export interface SchoolContentResolution {
  kind: SchoolActivityContentKind
  id: string
  revisionId: string
  title: string
  parentId: string
  parentTitle: string
  number: number | null
  librarySlug: string | null
  available: boolean
}

function shortTitle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const text = raw.replace(/\s+/g, ' ').trim()
  return text.length >= 1 ? [...text].slice(0, SCHOOL_ACTIVITY_TITLE_MAX).join('') : null
}

/** Lê a resposta do Members (o fio). Fora da forma, `null`; os títulos saem aparados e cortados. */
export function parseSchoolContentResolution(raw: unknown): SchoolContentResolution | null {
  const content = isRecord(raw) && isRecord(raw.content) ? raw.content : null
  if (!content) return null
  const title = shortTitle(content.title)
  const parentTitle = shortTitle(content.parentTitle)
  const number = content.number
  const slug = content.librarySlug
  if (
    !isSchoolActivityContentKind(content.kind) ||
    !isUuid(content.id) ||
    !isUuid(content.revisionId) ||
    !isUuid(content.parentId) ||
    title === null ||
    parentTitle === null ||
    typeof content.available !== 'boolean' ||
    !(number === null || (Number.isInteger(number) && (number as number) >= 1)) ||
    !(slug === null || typeof slug === 'string')
  )
    return null
  return {
    kind: content.kind,
    id: content.id.toLowerCase(),
    revisionId: content.revisionId.toLowerCase(),
    title,
    parentId: content.parentId.toLowerCase(),
    parentTitle,
    number: number === null ? null : Math.min(number as number, 999),
    librarySlug: content.kind === 'biblioteca_atividade' ? (slug as string | null) : null,
    available: content.available,
  }
}

/** Até 60 perfis por leitura das tentativas (o mesmo teto das evidências). */
export const SCHOOL_ATTEMPTS_MAX_PROFILES = 60

/** O pedido de `POST /members/internal/school-content/attempts`. */
export interface SchoolAttemptsRequest {
  institutionId: string
  assignmentId: string
  profileIds: string[]
}

/** Lê o pedido: 1 a 60 perfis sem repetir; os ids em minúsculas. Fora da forma, `null`. */
export function parseSchoolAttemptsRequest(input: unknown): SchoolAttemptsRequest | null {
  if (!isRecord(input) || !isUuid(input.institutionId) || !isUuid(input.assignmentId)) return null
  const raw = input.profileIds
  if (
    !Array.isArray(raw) ||
    raw.length < 1 ||
    raw.length > SCHOOL_ATTEMPTS_MAX_PROFILES ||
    !raw.every(isUuid)
  )
    return null
  const profileIds = raw.map((id) => id.toLowerCase())
  if (new Set(profileIds).size !== profileIds.length) return null
  return {
    institutionId: input.institutionId.toLowerCase(),
    assignmentId: input.assignmentId.toLowerCase(),
    profileIds,
  }
}

/** A tentativa mais nova de cada perfil com a origem `institution_assignment` desta atividade. */
export interface SchoolAttemptView {
  profileId: string
  attemptId: string
  revisionId: string
  state: SchoolAttemptState
  completionMode: SchoolAttemptCompletionMode | null
  startedAt: string
  updatedAt: string
  completedAt: string | null
}

/** Lê a resposta (200 `{attempts}`). Um item fora da forma recusa a lista inteira. */
export function parseSchoolAttemptsResponse(raw: unknown): SchoolAttemptView[] | null {
  if (!isRecord(raw) || !Array.isArray(raw.attempts)) return null
  const out: SchoolAttemptView[] = []
  for (const item of raw.attempts) {
    if (
      !isRecord(item) ||
      !isUuid(item.profileId) ||
      !isUuid(item.attemptId) ||
      !isUuid(item.revisionId) ||
      !includes(SCHOOL_ATTEMPT_STATES, item.state) ||
      !(
        item.completionMode === null ||
        includes(SCHOOL_ATTEMPT_COMPLETION_MODES, item.completionMode)
      ) ||
      !isInstant(item.startedAt) ||
      !isInstant(item.updatedAt) ||
      !(item.completedAt === null || isInstant(item.completedAt))
    )
      return null
    out.push({
      profileId: item.profileId.toLowerCase(),
      attemptId: item.attemptId.toLowerCase(),
      revisionId: item.revisionId.toLowerCase(),
      state: item.state,
      completionMode: item.completionMode,
      startedAt: item.startedAt,
      updatedAt: item.updatedAt,
      completedAt: item.completedAt,
    })
  }
  return out
}

// ── As vistas ───────────────────────────────────────────────────────────────────────────────

/** O conteúdo como ficou preso na atividade (o retrato do nome e a revisão). */
export interface SchoolActivityContentView {
  kind: SchoolActivityContentKind
  id: string
  revisionId: string
  title: string
  parentId: string
  parentTitle: string
  number: number | null
}

/** A instrução de agora (a versão que o aluno vê quando abre). */
export interface SchoolActivityInstructionView {
  version: number
  text: string
  createdAt: string
}

/** A atividade na lista (P3, P2) e no começo do detalhe. */
export interface SchoolActivityView {
  id: string
  classId: string
  className: string
  grade: InstitutionGrade
  status: AssignmentStatus
  content: SchoolActivityContentView
  audience: SchoolActivityAudience
  instruction: SchoolActivityInstructionView | null
  /** O prazo (exclusivo: a 00:00 de São Paulo do dia seguinte) e o dia da entrega. */
  dueAt: string | null
  dueOn: string | null
  mayContinueAtHome: boolean
  createdBy: { userId: string; name: string | null; role: InstitutionStaffRole }
  createdAt: string
  openedAt: string | null
  endedAt: string | null
  /** Quantos alunos receberam (no rascunho, os escolhidos; na turma toda sem abrir, 0). */
  students: number
}

/** Cada aluno que recebeu, com a versão dele. */
export interface SchoolActivityStudentView {
  enrollmentId: string
  name: string
  /** A matrícula na turma continua ativa. */
  active: boolean
  /** O perfil do aluno já existe (o E5 cria o perfil provisório da escola). */
  hasProfile: boolean
  contentRevisionId: string
  /** A versão da instrução de quando recebeu e a última que abriu. */
  instructionVersion: number
  seenInstructionVersion: number | null
  firstOpenedAt: string | null
  lateJoin: boolean
  addedAt: string
  /** Os recados do aluno que a professora ainda não leu. */
  unreadMessages: number
}

/** Quem entrou na turma depois de a atividade abrir e espera a confirmação. */
export interface SchoolActivityJoinerView {
  enrollmentId: string
  name: string
  activatedAt: string | null
}

/**
 * A3: um aluno da turma como quem dá aula nela lê (P2, aba Alunos, e P5, "Alguns alunos"): a
 * matrícula aberta, o nome do cadastro da escola e se o perfil já existe.
 */
export interface SchoolClassStudentView {
  enrollmentId: string
  name: string
  status: SchoolEnrollmentStatus
  hasProfile: boolean
  activatedAt: string | null
}

export interface SchoolActivityDetailView extends SchoolActivityView {
  /** As versões da instrução, da mais nova para a mais velha. */
  instructions: { version: number; text: string; createdAt: string; createdBy: string }[]
  recipients: SchoolActivityStudentView[]
  /** Só na turma toda e com a atividade aberta: quem entrou depois ("enviar para quem entrou"). */
  joiners: SchoolActivityJoinerView[]
  /** No rascunho com alguns alunos: os escolhidos. */
  picked: { enrollmentId: string; name: string }[]
}

export interface SchoolActivitiesPageView {
  items: SchoolActivityView[]
  nextCursor: string | null
}

/**
 * Revisão da A3: o teto de cada parte do "Pede sua atenção" (P1): as atividades abertas das turmas
 * de quem dá aula e as encerradas com recado de aluno sem ler, as mais novas primeiro.
 */
export const SCHOOL_ATTENTION_MAX_ACTIVITIES = 20

/** Uma atividade que pede a atenção de quem dá aula (P1). */
export interface SchoolTeacherAttentionItemView {
  activity: SchoolActivityView
  /** Os recados dos alunos que a equipe ainda não leu. */
  unreadMessages: number
  /** Lote K: quantos desses recados são o "Chamar a professora" do tablet (já contam acima). */
  helpCalls: number
  /**
   * Os trabalhos prontos para olhar (a tentativa da biblioteca em revisão). Na aula da Jornada, 0;
   * `null` quando a leitura das tentativas no Members falhou.
   */
  toLook: number | null
}

/**
 * Revisão da A3: `GET …/school/attention`. O que pede a atenção de quem dá aula, só nas turmas da
 * própria pessoa (`class_teachers`): as atividades abertas e as encerradas com recado de aluno sem
 * ler. Só vem a atividade com recado sem ler ou trabalho para olhar (ou sem a leitura do Members).
 */
export interface SchoolTeacherAttentionView {
  items: SchoolTeacherAttentionItemView[]
  /** Alguma leitura das tentativas no Members falhou (o `toLook` dessas atividades é `null`). */
  progressUnavailable: boolean
}

/** Uma linha do resultado (P7). Mostra o que o aluno fez; não é nota. */
export interface SchoolActivityResultRowView {
  enrollmentId: string
  name: string
  active: boolean
  /** A situação lida, ou `sem_leitura` quando o Members não respondeu (fora das contagens). */
  progress: SchoolActivityRowProgress
  label: string
  /** Na Jornada: os objetivos obrigatórios cumpridos e o total. Na biblioteca: `null`. */
  objectives: { passed: number; total: number } | null
  completedAt: string | null
  /** O último movimento conhecido (a tentativa, ou a conclusão da aula). */
  updatedAt: string | null
  unreadMessages: number
}

export interface SchoolActivityResultsView {
  activityId: string
  content: SchoolActivityContentView
  rows: SchoolActivityResultRowView[]
  /** As contagens por situação nesta página (as linhas `sem_leitura` não entram). */
  counts: Record<SchoolActivityProgress, number>
  /** Quantos alunos receberam (todas as páginas). */
  total: number
  nextCursor: string | null
  /**
   * O Members não respondeu: quem tem perfil sai `sem_leitura` ("Sem informação agora"), nunca
   * "Não começou", e fica fora das contagens.
   */
  progressUnavailable: boolean
}

export const SCHOOL_MESSAGE_AUTHOR_KINDS = ['professor', 'aluno'] as const
export type SchoolMessageAuthorKind = (typeof SCHOOL_MESSAGE_AUTHOR_KINDS)[number]

/**
 * Lote K (05/12/2026): o tipo do recado. `recado` é a conversa de sempre; `ajuda` é o "Chamar a
 * professora" do tablet (K3), um recado do aluno marcado na mesma conversa da atividade, que o P8
 * mostra como "Chamou a professora". Só o aluno chama (CHECK no banco); a professora nunca.
 */
export const SCHOOL_MESSAGE_KINDS = ['recado', 'ajuda'] as const
export type SchoolMessageKind = (typeof SCHOOL_MESSAGE_KINDS)[number]

export function isSchoolMessageKind(value: unknown): value is SchoolMessageKind {
  return includes(SCHOOL_MESSAGE_KINDS, value)
}

/** O texto do chamado quando o aluno não escreve nada (o botão "Chamar a professora" do K3). */
export const SCHOOL_HELP_CALL_TEXT = 'Preciso de ajuda nesta atividade.'
/** O nome da parte da aula que acompanha o chamado (corta no teto). */
export const SCHOOL_HELP_CALL_PART_MAX = 160

/** O texto do chamado: a frase de sempre e, quando o tablet sabe, a parte em que o aluno está. */
export function schoolHelpCallText(part?: string | null): string {
  const clean = typeof part === 'string' ? part.replace(/\s+/g, ' ').trim() : ''
  if (!clean) return SCHOOL_HELP_CALL_TEXT
  const cut = [...clean].slice(0, SCHOOL_HELP_CALL_PART_MAX).join('')
  return `${SCHOOL_HELP_CALL_TEXT} Estou na parte: ${cut}`
}

export interface SchoolMessageView {
  id: string
  author: SchoolMessageAuthorKind
  /** `ajuda`: o aluno chamou a professora pelo tablet (K3). */
  kind: SchoolMessageKind
  authorName: string | null
  body: string
  createdAt: string
  /** Quando o outro lado leu (o aluno lê o recado da professora; a professora, o do aluno). */
  readAt: string | null
}

/** A conversa de uma atividade com um aluno (P8, K4), os mais novos primeiro. */
export interface SchoolThreadView {
  activityId: string
  enrollmentId: string
  studentName: string
  messages: SchoolMessageView[]
  nextCursor: string | null
}

/** A aula em sala (P6). */
export interface SchoolClassSessionView {
  id: string
  classId: string
  assignmentId: string | null
  openedBy: string
  openedAt: string
  closesAt: string
  closedAt: string | null
  open: boolean
  /** A regra do Zappy da turma, se a janela pode ser ligada e se a conversa vale agora. */
  zappy: SchoolZappyRule
  zappyWindowAllowed: boolean
  zappyWindow: boolean
  zappyOn: boolean
}

/**
 * A resposta da rota interna que o Members chama (E6, a regra do Zappy): a turma, a faixa dela, a
 * regra e se há aula em sala aberta agora.
 */
export interface SchoolClassSessionStatusView {
  institutionId: string
  classId: string
  grade: InstitutionGrade
  ageBand: SchoolClassAgeBand
  zappy: SchoolZappyRule
  open: boolean
  sessionId: string | null
  closesAt: string | null
  zappyWindow: boolean
  zappyOn: boolean
}

/** A atividade como o aluno vê (K3, K7), pela sessão do crachá (E5). */
export interface SchoolStudentActivityView {
  id: string
  className: string
  content: SchoolActivityContentView
  /** A instrução de agora: é a que o aluno vê quando abre. */
  instruction: SchoolActivityInstructionView | null
  dueAt: string | null
  dueOn: string | null
  mayContinueAtHome: boolean
  teacherName: string | null
  /** Os recados da professora que o aluno ainda não leu. */
  unreadMessages: number
}

/** A conversa de uma atividade como a família lê (aba Escola, só leitura). */
export interface SchoolFamilyThreadView {
  institutionName: string
  className: string
  activityId: string
  activityTitle: string
  messages: SchoolMessageView[]
}

// ── Lote F: a escola do filho, como a família lê ─────────────────────────────────────────────

/** Até quantas atividades da escola a família vê por matrícula (as abertas primeiro). */
export const SCHOOL_FAMILY_ACTIVITIES_MAX = 20

/** Uma atividade que o filho recebeu, como a família lê (F5, F7). Nada do que ele fez. */
export interface SchoolFamilyActivityView {
  activityId: string
  title: string
  /** O curso (Jornada) ou a biblioteca. */
  parentTitle: string
  kind: SchoolActivityContentKind
  /** O número da aula no curso (só na Jornada). */
  number: number | null
  status: 'ativa' | 'encerrada'
  dueAt: string | null
  dueOn: string | null
  mayContinueAtHome: boolean
  /** Quando o filho recebeu. */
  receivedAt: string
  endedAt: string | null
}

/** A matrícula ativa do filho numa escola, como a família lê (F4, F5, F7). */
export interface SchoolFamilyEnrollmentView {
  institutionName: string
  unitName: string | null
  className: string
  grade: InstitutionGrade
  /** O nome de quem dá aula na turma (convite aceito). */
  teacherNames: string[]
  /** Desde quando a matrícula está ativa. */
  activeSince: string | null
  activities: SchoolFamilyActivityView[]
}

/**
 * `GET /institutions/family/children/:profileId/school`: as matrículas ativas do filho (o auth
 * confere que o perfil é da conta). Lista vazia = o filho não está numa escola.
 */
export interface SchoolFamilyChildView {
  enrollments: SchoolFamilyEnrollmentView[]
}

const FAMILY_GRADE = /^(ef[1-9]|em[1-3])$/
const FAMILY_DAY = /^\d{4}-\d{2}-\d{2}$/

function familyText(value: unknown, max = 200): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function familyInstant(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)))
}

function familyActivity(raw: unknown): SchoolFamilyActivityView | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { activityId, title, parentTitle, kind, number, status, dueAt, dueOn, endedAt } =
    raw as Record<string, unknown>
  const { mayContinueAtHome, receivedAt } = raw as Record<string, unknown>
  if (!familyText(activityId, 64) || !familyText(title) || !familyText(parentTitle)) return null
  if (!isSchoolActivityContentKind(kind) || (status !== 'ativa' && status !== 'encerrada'))
    return null
  if (number !== null && (typeof number !== 'number' || !Number.isInteger(number))) return null
  if (dueOn !== null && (typeof dueOn !== 'string' || !FAMILY_DAY.test(dueOn))) return null
  if (!familyInstant(dueAt) || !familyInstant(endedAt)) return null
  if (typeof receivedAt !== 'string' || !Number.isFinite(Date.parse(receivedAt))) return null
  if (typeof mayContinueAtHome !== 'boolean') return null
  return {
    activityId,
    title,
    parentTitle,
    kind,
    number,
    status,
    dueAt,
    dueOn,
    mayContinueAtHome,
    receivedAt,
    endedAt,
  }
}

function familyEnrollment(raw: unknown): SchoolFamilyEnrollmentView | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { institutionName, unitName, className, grade, teacherNames, activeSince, activities } =
    raw as Record<string, unknown>
  if (!familyText(institutionName) || !familyText(className, 80)) return null
  if (unitName !== null && !familyText(unitName)) return null
  if (typeof grade !== 'string' || !FAMILY_GRADE.test(grade)) return null
  if (!familyInstant(activeSince)) return null
  if (!Array.isArray(teacherNames) || teacherNames.length > 10) return null
  const teachers: string[] = []
  for (const name of teacherNames) {
    if (!familyText(name)) return null
    teachers.push(name)
  }
  if (!Array.isArray(activities) || activities.length > SCHOOL_FAMILY_ACTIVITIES_MAX) return null
  const list: SchoolFamilyActivityView[] = []
  for (const item of activities) {
    const activity = familyActivity(item)
    if (!activity) return null
    list.push(activity)
  }
  return {
    institutionName,
    unitName,
    className,
    grade: grade as InstitutionGrade,
    teacherNames: teachers,
    activeSince,
    activities: list,
  }
}

/**
 * Lê a resposta da escola do filho (`{school: {enrollments}}`) para o Família. Fora da forma,
 * `null`: a tela diz que não deu para ler, nunca que o filho não está numa escola.
 */
export function parseSchoolFamilyChild(input: unknown): SchoolFamilyChildView | null {
  const school =
    typeof input === 'object' && input !== null ? (input as { school?: unknown }).school : null
  const list =
    typeof school === 'object' && school !== null
      ? (school as { enrollments?: unknown }).enrollments
      : null
  if (!Array.isArray(list) || list.length > 10) return null
  const enrollments: SchoolFamilyEnrollmentView[] = []
  for (const raw of list) {
    const enrollment = familyEnrollment(raw)
    if (!enrollment) return null
    enrollments.push(enrollment)
  }
  return { enrollments }
}

// ── Marco B (B3): o "Para fazer" em casa com as atividades da escola ──────────────────────────

/** Até quantas atividades da escola a criança vê em casa (as de todas as matrículas ativas). */
export const SCHOOL_LEARNER_HOME_ACTIVITIES_MAX = 30

/**
 * Uma atividade da escola como a criança vê em CASA (Marco B, "Para fazer"): todas as abertas que
 * ela recebeu, também as que só podem ser feitas na sala (`mayContinueAtHome: false`, a tela mostra
 * "Fazer na escola" e não abre). Com o prazo, o nome de quem passou e os recados da professora
 * ainda não lidos. Nada da instrução (a instrução só abre no tablet) nem dos colegas.
 */
export interface SchoolLearnerHomeActivityView {
  activityId: string
  institutionName: string
  className: string
  kind: SchoolActivityContentKind
  /** A aula (na Jornada) ou a atividade da biblioteca. */
  contentId: string
  contentRevisionId: string
  title: string
  /** O curso (Jornada) ou a biblioteca. */
  parentId: string
  parentTitle: string
  number: number | null
  dueAt: string | null
  dueOn: string | null
  mayContinueAtHome: boolean
  teacherName: string | null
  unreadMessages: number
  receivedAt: string
}

/** `GET /institutions/learner/school-activities`: `{activities}` (vazio = sem escola). */
export interface SchoolLearnerHomeActivitiesView {
  activities: SchoolLearnerHomeActivityView[]
}

function homeActivity(raw: unknown): SchoolLearnerHomeActivityView | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (
    !familyText(r.activityId, 64) ||
    !familyText(r.institutionName) ||
    !familyText(r.className) ||
    !familyText(r.contentId, 64) ||
    !familyText(r.contentRevisionId, 64) ||
    !familyText(r.title) ||
    !familyText(r.parentId, 64) ||
    !familyText(r.parentTitle)
  )
    return null
  if (!isSchoolActivityContentKind(r.kind)) return null
  if (r.number !== null && (typeof r.number !== 'number' || !Number.isInteger(r.number)))
    return null
  if (r.dueOn !== null && (typeof r.dueOn !== 'string' || !FAMILY_DAY.test(r.dueOn))) return null
  if (!familyInstant(r.dueAt)) return null
  if (typeof r.receivedAt !== 'string' || !Number.isFinite(Date.parse(r.receivedAt))) return null
  if (typeof r.mayContinueAtHome !== 'boolean') return null
  if (r.teacherName !== null && !familyText(r.teacherName, 160)) return null
  if (
    typeof r.unreadMessages !== 'number' ||
    !Number.isInteger(r.unreadMessages) ||
    r.unreadMessages < 0
  )
    return null
  return {
    activityId: r.activityId,
    institutionName: r.institutionName,
    className: r.className,
    kind: r.kind,
    contentId: r.contentId,
    contentRevisionId: r.contentRevisionId,
    title: r.title,
    parentId: r.parentId,
    parentTitle: r.parentTitle,
    number: r.number as number | null,
    dueAt: r.dueAt,
    dueOn: r.dueOn as string | null,
    mayContinueAtHome: r.mayContinueAtHome,
    teacherName: r.teacherName as string | null,
    unreadMessages: r.unreadMessages,
    receivedAt: r.receivedAt,
  }
}

/**
 * Lê a resposta das atividades da escola em casa. Fora da forma, `null`: a tela diz que não deu
 * para ler, nunca que a criança não tem atividade da escola.
 */
export function parseSchoolLearnerHomeActivities(
  input: unknown,
): SchoolLearnerHomeActivityView[] | null {
  const list =
    typeof input === 'object' && input !== null
      ? (input as { activities?: unknown }).activities
      : null
  if (!Array.isArray(list) || list.length > SCHOOL_LEARNER_HOME_ACTIVITIES_MAX) return null
  const out: SchoolLearnerHomeActivityView[] = []
  for (const raw of list) {
    const activity = homeActivity(raw)
    if (!activity) return null
    out.push(activity)
  }
  return out
}

// ── Lote K: a atividade da biblioteca no tablet (a tentativa sem conta) ─────────────────────

/**
 * `POST /institutions/internal/school-student/recipient` (só o consumidor HMAC `members`): o Members
 * pergunta, antes de gravar a tentativa da escola, se o perfil da sessão do crachá recebeu esta
 * atividade da biblioteca na escola da sessão.
 */
export interface SchoolStudentRecipientRequest {
  institutionId: string
  profileId: string
  activityId: string
}

/**
 * O que o serviço das escolas confirma: a matrícula ATIVA do perfil na escola, quem recebeu
 * (`recipientId`, o `id` de `assignment_students`), a atividade da biblioteca e a revisão PRESA de
 * quando o aluno recebeu. Só a atividade aberta e só da biblioteca.
 */
export interface SchoolStudentRecipientView {
  institutionId: string
  activityId: string
  enrollmentId: string
  recipientId: string
  libraryActivityId: string
  revisionId: string
}

/** Lê a resposta do serviço das escolas (o fio). Fora da forma, `null`. */
export function parseSchoolStudentRecipient(raw: unknown): SchoolStudentRecipientView | null {
  if (!isRecord(raw)) return null
  const keys = [
    'institutionId',
    'activityId',
    'enrollmentId',
    'recipientId',
    'libraryActivityId',
    'revisionId',
  ] as const
  if (!keys.every((key) => isUuid(raw[key]))) return null
  return {
    institutionId: (raw.institutionId as string).toLowerCase(),
    activityId: (raw.activityId as string).toLowerCase(),
    enrollmentId: (raw.enrollmentId as string).toLowerCase(),
    recipientId: (raw.recipientId as string).toLowerCase(),
    libraryActivityId: (raw.libraryActivityId as string).toLowerCase(),
    revisionId: (raw.revisionId as string).toLowerCase(),
  }
}

// ── Revisão do C2: a aula da Jornada que a professora mandou abre fora da sequência ────────────

/**
 * `POST /institutions/internal/school-student/lesson-assignment` (só o consumidor HMAC `members`):
 * antes de manter a trava de sequência da aula no tablet, o Members pergunta se o perfil da sessão
 * do crachá recebeu, numa matrícula ativa desta escola, uma atividade aberta da Jornada para esta
 * aula. Os três ids vêm das claims do crachá que o BFF conferiu e da aula pedida.
 */
export interface SchoolStudentLessonAssignmentRequest {
  institutionId: string
  profileId: string
  lessonId: string
}

/**
 * A resposta: só se recebeu e o id da atividade (`null` quando não). Nada da turma, da professora
 * nem dos colegas.
 */
export type SchoolStudentLessonAssignmentView =
  | { assigned: true; assignmentId: string }
  | { assigned: false; assignmentId: null }

/** Lê a resposta do serviço das escolas (o fio). Fora da forma exata, `null` (nunca libera). */
export function parseSchoolStudentLessonAssignment(
  raw: unknown,
): SchoolStudentLessonAssignmentView | null {
  if (!isRecord(raw)) return null
  const keys = Object.keys(raw)
  if (keys.length !== 2 || !keys.includes('assigned') || !keys.includes('assignmentId')) return null
  if (raw.assigned === true && isUuid(raw.assignmentId))
    return { assigned: true, assignmentId: raw.assignmentId.toLowerCase() }
  if (raw.assigned === false && raw.assignmentId === null)
    return { assigned: false, assignmentId: null }
  return null
}

/**
 * `POST /members/school-student/activities/:activityId/attempt` (a sessão do crachá): a tentativa
 * da escola na atividade da biblioteca, sem conta nem família. Repetir devolve a aberta.
 */
export interface SchoolStudentAttemptView {
  attemptId: string
  state: SchoolAttemptState
  startedAt: string
  /** `false` quando a tentativa aberta já existia (repetir não cria outra). */
  created: boolean
  activityTitle: string
}
