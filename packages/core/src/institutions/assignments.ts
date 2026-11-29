/**
 * O motor de tarefa e plano (Famílias e Escolas, lote 18). Contrato em
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 4, 5, 12.2 a 12.4 e 14.3: o
 * serviço `institutions`, a borda e o Admin programam contra estes nomes.
 *
 * - Um motor, dois nomes (regra adotada 78): na escola é tarefa; na clínica e na parceira, plano
 *   combinado (`assignmentKindFor`). O plano é de uma criança, sem prazo e sem nota.
 * - O dia é o de São Paulo (regra adotada 81): o começo vale desde a 00:00 do dia; o prazo vale até
 *   o fim do dia, por isso o instante guardado é a 00:00 do dia SEGUINTE (exclusivo).
 * - Os três fatos (regra adotada 82), o atraso (83), o sem prazo (84) e a nota (85) saem de
 *   `assignmentRecipientFacts` e `assignmentGrade`, puras: o detalhe e o ciclo usam as mesmas.
 * - Só as aulas no ar contam (regra adotada 76). Vale o que a criança fez antes (regra 77).
 * - As frases seguem a regra 16: nenhuma usa artigo ou pronome para a criança, nem travessão, nem
 *   a palavra Kids ("Fazendo a aula 3": o artigo é da aula).
 *
 * ⚠️ Este arquivo é reexportado no FIM do `index.ts` e só importa TIPOS de lá (o mesmo ciclo do
 * `walls.ts`: se um dia precisar de VALOR do `./index`, leia só dentro das funções). As constantes
 * daqui são literais. O subpath roda no navegador: só `../lesson-sets`, `../skills`, `../time` e
 * `./index`, sem zod (o teste lê o arquivo e confere).
 */

import type {
  LessonEvidenceLesson,
  LessonEvidenceObjective,
  LessonEvidenceResponse,
  LessonSetOption,
} from '../lesson-sets'
import { isSkillId, type SkillId } from '../skills'
import { saoPauloDayKey, saoPauloMidnight } from '../time'
import type {
  InstitutionContractMode,
  InstitutionGrade,
  InstitutionKind,
  InstitutionLinkRole,
  InstitutionStaffRole,
} from './index'

// ── Tipo, estado e fase (4.1 e 4.4) ─────────────────────────────────────────────────────────

/** `assignments.kind` (CHECK no `institutions`). Valor novo exige migration lá. */
export const ASSIGNMENT_KINDS = ['tarefa', 'plano'] as const
export type AssignmentKind = (typeof ASSIGNMENT_KINDS)[number]

export const ASSIGNMENT_KIND_LABELS: Readonly<Record<AssignmentKind, string>> = {
  tarefa: 'Tarefa',
  plano: 'Plano combinado',
}

/** Acréscimo ao contrato: a leitura da coluna. */
export function isAssignmentKind(value: unknown): value is AssignmentKind {
  return typeof value === 'string' && (ASSIGNMENT_KINDS as readonly string[]).includes(value)
}

/** Na escola é tarefa; na clínica e na parceira, plano combinado (`Modelo.txt:39`). */
export function assignmentKindFor(kind: InstitutionKind): AssignmentKind {
  return kind === 'escola' ? 'tarefa' : 'plano'
}

/**
 * `assignments.status` (CHECK no `institutions`): `rascunho` ("Salvar para depois"), `ativa`
 * ("Passar a tarefa", "Combinar o plano") e `encerrada` (com `ended_reason`).
 */
export const ASSIGNMENT_STATUSES = ['rascunho', 'ativa', 'encerrada'] as const
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number]

/** Acréscimo ao contrato: os abertos, os do único parcial `assignments_open_plan_uq`. */
export const ASSIGNMENT_OPEN_STATUSES = ['rascunho', 'ativa'] as const
export type AssignmentOpenStatus = (typeof ASSIGNMENT_OPEN_STATUSES)[number]

/** `assignments.ended_reason`: `encerrada` (quem passou encerrou) e `descartada` (o rascunho). */
export const ASSIGNMENT_END_REASONS = ['encerrada', 'descartada'] as const
export type AssignmentEndReason = (typeof ASSIGNMENT_END_REASONS)[number]

/** Acréscimo ao contrato: o filtro `?state=` da lista do espaço. */
export const ASSIGNMENT_LIST_STATES = ['abertas', 'encerradas'] as const
export type AssignmentListState = (typeof ASSIGNMENT_LIST_STATES)[number]

/** A fase, derivada (só lida, nunca gravada). */
export const ASSIGNMENT_PHASES = [
  'rascunho',
  'agendada',
  'em_andamento',
  'prazo_encerrado',
  'encerrada',
] as const
export type AssignmentPhase = (typeof ASSIGNMENT_PHASES)[number]

export const ASSIGNMENT_PHASE_LABELS: Readonly<Record<AssignmentPhase, string>> = {
  rascunho: 'Rascunho',
  agendada: 'Agendada',
  em_andamento: 'Em andamento',
  prazo_encerrado: 'Prazo encerrado',
  encerrada: 'Encerrada',
}

/** Instante ISO em ms; `null` ausente ou ilegível. */
function instantMs(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : null
}

/**
 * A tabela da 4.4: `rascunho`; `agendada` (ativa, agora < começo); `em_andamento` (ativa, já
 * começou e sem prazo ou antes do prazo); `prazo_encerrado` (ativa e agora ≥ o prazo, que é
 * exclusivo); `encerrada`.
 */
export function assignmentPhase(
  a: { status: AssignmentStatus; startsAt: string | null; dueAt: string | null },
  now: Date,
): AssignmentPhase {
  if (a.status === 'rascunho') return 'rascunho'
  if (a.status === 'encerrada') return 'encerrada'
  const nowMs = now.getTime()
  const startsAt = instantMs(a.startsAt)
  if (startsAt !== null && nowMs < startsAt) return 'agendada'
  const dueAt = instantMs(a.dueAt)
  if (dueAt !== null && nowMs >= dueAt) return 'prazo_encerrado'
  return 'em_andamento'
}

// ── Limites ─────────────────────────────────────────────────────────────────────────────────

export const ASSIGNMENT_MAX_RECIPIENTS = 60
export const ASSIGNMENT_OBJECTIVE_MIN = 3
export const ASSIGNMENT_OBJECTIVE_MAX = 120
export const ASSIGNMENT_WEEKLY_LESSONS_MAX = 7
export const ASSIGNMENT_FOCUS_SKILLS_MAX = 3
export const ASSIGNMENT_LATE_WINDOW_DAYS = 30
export const ASSIGNMENT_HORIZON_DAYS = 366
export const ASSIGNMENT_CHILDREN_LIST_MAX = 500

// ── Quem pode (4.2, regra adotada 79) ───────────────────────────────────────────────────────

/**
 * `create`: passa a tarefa ou combina o plano. `scope`: o que vê (`todas` da instituição, as
 * `proprias` que passou, ou os planos das crianças `atendidas` agora). `facts`: vê os fatos de
 * cada criança.
 */
export interface AssignmentAccess {
  create: boolean
  scope: 'todas' | 'proprias' | 'atendidas'
  facts: boolean
}

/**
 * A tabela da 4.2; `null` = sem acesso (aluno, papel de outro tipo).
 * - escola: gestão e coordenação passam e veem todas; o professor passa e vê as que passou;
 * - clínica e parceira: o profissional combina e vê os planos das crianças que atende; a
 *   coordenação vê só a lista (`create` e `facts` falsos: a forma de `restrictAssignmentSummary`).
 */
export function assignmentAccessFor(
  kind: InstitutionKind,
  role: InstitutionLinkRole,
): AssignmentAccess | null {
  if (kind === 'escola') {
    if (role === 'gestao' || role === 'coordenacao')
      return { create: true, scope: 'todas', facts: true }
    if (role === 'professor') return { create: true, scope: 'proprias', facts: true }
    return null
  }
  if (role === 'profissional') return { create: true, scope: 'atendidas', facts: true }
  if (role === 'coordenacao') return { create: false, scope: 'todas', facts: false }
  return null
}

/** Escola com `grade` nos modos. */
export function assignmentGradingAllowed(i: {
  kind: InstitutionKind
  contractModes: readonly InstitutionContractMode[]
}): boolean {
  return i.kind === 'escola' && i.contractModes.includes('grade')
}

// ── Datas (4.5, regra adotada 81) ───────────────────────────────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000

/** `AAAA-MM-DD` de verdade (31/02 não é dia). */
function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const noon = Date.parse(`${value}T12:00:00.000Z`)
  return Number.isFinite(noon) && new Date(noon).toISOString().slice(0, 10) === value
}

/** O dia civil `n` dias depois (ou antes, com `n` negativo). */
function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T12:00:00.000Z`) + n * DAY_MS).toISOString().slice(0, 10)
}

/** 00:00 de São Paulo do dia (o começo). Dia que não é data LANÇA `RangeError`. */
export function assignmentDayStart(day: string): Date {
  return saoPauloMidnight(day)
}

/**
 * 00:00 de São Paulo do dia SEGUINTE (o prazo vale o dia inteiro; exclusivo). Dia que não é data
 * LANÇA `RangeError`.
 */
export function assignmentDueAt(day: string): Date {
  if (!isDayKey(day)) throw new RangeError(`Dia inválido: ${day}`)
  return saoPauloMidnight(addDays(day, 1))
}

/**
 * Acréscimo ao contrato: o dia da entrega que a tela mostra ("Entrega até sexta, 14 de setembro"),
 * o dia de São Paulo do instante logo antes do `dueAt`. Instante ilegível LANÇA `RangeError`.
 */
export function assignmentDueDay(dueAt: Date | string): string {
  const ms = typeof dueAt === 'string' ? Date.parse(dueAt) : dueAt.getTime()
  if (!Number.isFinite(ms)) throw new RangeError('Prazo inválido.')
  return saoPauloDayKey(new Date(ms - 1))
}

/** Segunda-feira 00:00 de São Paulo da semana de `now`. */
export function assignmentWeekStart(now: Date): Date {
  const today = saoPauloDayKey(now)
  const weekday = new Date(`${today}T12:00:00.000Z`).getUTCDay() // 0 = domingo
  return saoPauloMidnight(addDays(today, -((weekday + 6) % 7)))
}

/** Acréscimo ao contrato: "Rever o plano em" vencido (o dia de hoje em São Paulo chegou). */
export function assignmentReviewDue(reviewOn: string | null, now: Date): boolean {
  return reviewOn !== null && isDayKey(reviewOn) && saoPauloDayKey(now) >= reviewOn
}

// ── A régua do corpo (4.6, 12.3) ────────────────────────────────────────────────────────────

export interface AssignmentInput {
  requestId?: string
  lessonSetId: string
  profileIds: string[]
  pass: boolean
  startsOn?: string | null
  dueOn?: string | null
  acceptLate?: boolean
  grading?: boolean
  objective?: string | null
  weeklyLessons?: number | null
  reviewOn?: string | null
  focusSkills?: SkillId[]
}

export type AssignmentPatch = Partial<Omit<AssignmentInput, 'requestId' | 'pass'>>

export interface NormalizedAssignment {
  requestId: string | null
  lessonSetId: string
  profileIds: string[]
  pass: boolean
  /** null = no rascunho sem data, ou "ao passar". */
  startsAt: Date | null
  dueAt: Date | null
  acceptLate: boolean
  grading: boolean
  objective: string | null
  weeklyLessons: number | null
  reviewOn: string | null
  focusSkills: SkillId[]
}

/**
 * Acréscimo ao contrato: as recusas da régua (12.3), que o serviço devolve em 400
 * `ASSIGNMENT_INVALID`. `invalid` é o corpo fora da forma (tipo torto que a borda não pegou).
 */
export const ASSIGNMENT_INPUT_ISSUES = {
  lessonSet: 'Escolha um conjunto de aulas.',
  children: 'Escolha pelo menos uma criança.',
  maxChildren: 'Uma tarefa vai para no máximo 60 crianças.',
  planOneChild: 'O plano combinado é de uma criança só.',
  date: 'A data precisa estar entre hoje e daqui a um ano.',
  dueBeforeStart: 'A entrega precisa ser no dia do começo ou depois.',
  planNoDueNoGrade: 'O plano combinado não tem prazo de entrega nem nota.',
  objective: 'Escreva o objetivo nas palavras da família, com 3 a 120 caracteres.',
  weeklyLessons: 'O ritmo vai de 1 a 7 aulas por semana.',
  focusSkills: 'Escolha até três habilidades.',
  childOutOfReach: 'Esta criança não está entre as que você acompanha aqui.',
  invalid: 'Confira os dados da tarefa ou do plano.',
} as const

/**
 * Acréscimo ao contrato: a nota pedida onde não existe. A régua devolve esta frase como `issue`, e
 * o serviço a reconhece por igualdade para responder 409 `ASSIGNMENT_GRADING_NOT_ALLOWED` em vez
 * de 400.
 */
export const ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE =
  'A nota só existe nas tarefas da escola na grade.'

/**
 * Acréscimo ao contrato: as frases do 409 `ASSIGNMENT_STATE` (4.8), que `parseAssignmentPatch`
 * devolve com `state: true`. As do plano são acréscimo (a 4.8 só escreve as da tarefa).
 */
export const ASSIGNMENT_STATE_ISSUES = {
  afterPass: 'Depois de passar, só dá para estender o prazo e mudar o atraso.',
  planAfterAgree:
    'Depois de combinar, só dá para mudar o objetivo, o ritmo, a data de rever e as habilidades.',
  resultsRecorded: 'O resultado já foi gravado: o prazo não muda mais.',
  ended: 'Esta tarefa já foi encerrada.',
  planEnded: 'Este plano combinado já foi encerrado.',
} as const

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

type Issue = { ok: false; issue: string }
type Read<T> = { ok: true; value: T } | Issue

const issue = (text: string): Issue => ({ ok: false, issue: text })
// Função comum, e não arrow genérica: o `scanImports` em modo TSX (o teste dos cards do mural no
// Kids percorre o core) lê `<T>(` como JSX e recusa o arquivo.
function good<T>(value: T): { ok: true; value: T } {
  return { ok: true, value }
}

/** O dia opcional: `undefined`/`null` = `null`; fora do horizonte (hoje a hoje + 366) recusa. */
function readHorizonDay(raw: unknown, today: string): Read<string | null> {
  if (raw === undefined || raw === null) return good(null)
  if (!isDayKey(raw)) return issue(ASSIGNMENT_INPUT_ISSUES.date)
  if (raw < today || raw > addDays(today, ASSIGNMENT_HORIZON_DAYS))
    return issue(ASSIGNMENT_INPUT_ISSUES.date)
  return good(raw)
}

/**
 * As crianças: uuids, sem repetir (a repetida, também em maiúsculas, entra uma vez), minúsculos.
 * Ausente = lista vazia. Tarefa: até 60. Plano: no máximo uma.
 */
function readProfileIds(raw: unknown, kind: AssignmentKind): Read<string[]> {
  if (raw === undefined) return good([])
  if (!Array.isArray(raw)) return issue(ASSIGNMENT_INPUT_ISSUES.children)
  if (!raw.every(isUuid)) return issue(ASSIGNMENT_INPUT_ISSUES.childOutOfReach)
  const ids = [...new Set(raw.map((id) => id.toLowerCase()))]
  if (kind === 'plano' && ids.length > 1) return issue(ASSIGNMENT_INPUT_ISSUES.planOneChild)
  if (ids.length > ASSIGNMENT_MAX_RECIPIENTS) return issue(ASSIGNMENT_INPUT_ISSUES.maxChildren)
  return good(ids)
}

/**
 * O objetivo do plano: NFC, espaços juntados e aparado, de 3 a 120 caracteres (contados como o
 * `char_length` do Postgres). Vazio = `null`; caractere de controle recusa.
 */
function readObjective(raw: unknown): Read<string | null> {
  if (raw === undefined || raw === null) return good(null)
  if (typeof raw !== 'string') return issue(ASSIGNMENT_INPUT_ISSUES.objective)
  const text = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (text === '') return good(null)
  const length = [...text].length
  if (
    /\p{Cc}/u.test(text) ||
    length < ASSIGNMENT_OBJECTIVE_MIN ||
    length > ASSIGNMENT_OBJECTIVE_MAX
  )
    return issue(ASSIGNMENT_INPUT_ISSUES.objective)
  return good(text)
}

function readWeeklyLessons(raw: unknown): Read<number | null> {
  if (raw === undefined || raw === null) return good(null)
  if (
    typeof raw !== 'number' ||
    !Number.isInteger(raw) ||
    raw < 1 ||
    raw > ASSIGNMENT_WEEKLY_LESSONS_MAX
  )
    return issue(ASSIGNMENT_INPUT_ISSUES.weeklyLessons)
  return good(raw)
}

/** Até três habilidades do Mapa; a repetida entra uma vez; ausente = `[]`. */
function readFocusSkills(raw: unknown): Read<SkillId[]> {
  if (raw === undefined || raw === null) return good([])
  if (!Array.isArray(raw) || !raw.every(isSkillId))
    return issue(ASSIGNMENT_INPUT_ISSUES.focusSkills)
  const skills = [...new Set(raw)]
  if (skills.length > ASSIGNMENT_FOCUS_SKILLS_MAX) return issue(ASSIGNMENT_INPUT_ISSUES.focusSkills)
  return good(skills)
}

/** O booleano opcional; ausente = `fallback`; outro tipo recusa. */
function readFlag(raw: unknown, fallback: boolean): Read<boolean> {
  if (raw === undefined) return good(fallback)
  return typeof raw === 'boolean' ? good(raw) : issue(ASSIGNMENT_INPUT_ISSUES.invalid)
}

/** O atraso e a nota pelo tipo: o plano nunca tem; a nota só onde a grade deixa. */
function readLateAndGrading(
  input: Record<string, unknown>,
  kind: AssignmentKind,
  gradingAllowed: boolean,
): Read<{ acceptLate?: boolean; grading?: boolean }> {
  const out: { acceptLate?: boolean; grading?: boolean } = {}
  if (input.acceptLate !== undefined) {
    const late = readFlag(input.acceptLate, false)
    if (!late.ok) return late
    if (kind === 'plano' && late.value) return issue(ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    out.acceptLate = late.value
  }
  if (input.grading !== undefined) {
    const grading = readFlag(input.grading, false)
    if (!grading.ok) return grading
    if (grading.value && kind === 'plano') return issue(ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    if (grading.value && !gradingAllowed) return issue(ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE)
    out.grading = grading.value
  }
  return good(out)
}

/** Os campos só do plano (o objetivo, o ritmo, "rever em" e as habilidades), os presentes. */
function readPlanFields(
  input: Record<string, unknown>,
  today: string,
): Read<
  Partial<Pick<NormalizedAssignment, 'objective' | 'weeklyLessons' | 'reviewOn' | 'focusSkills'>>
> {
  const out: Partial<
    Pick<NormalizedAssignment, 'objective' | 'weeklyLessons' | 'reviewOn' | 'focusSkills'>
  > = {}
  if (input.objective !== undefined) {
    const objective = readObjective(input.objective)
    if (!objective.ok) return objective
    out.objective = objective.value
  }
  if (input.weeklyLessons !== undefined) {
    const weekly = readWeeklyLessons(input.weeklyLessons)
    if (!weekly.ok) return weekly
    out.weeklyLessons = weekly.value
  }
  if (input.reviewOn !== undefined) {
    const review = readHorizonDay(input.reviewOn, today)
    if (!review.ok) return review
    out.reviewOn = review.value
  }
  if (input.focusSkills !== undefined) {
    const skills = readFocusSkills(input.focusSkills)
    if (!skills.ok) return skills
    out.focusSkills = skills.value
  }
  return good(out)
}

/**
 * A régua do corpo de criar (4.1, 4.5, 4.6 e 12.3), com o tipo da instituição, se a nota é
 * permitida e agora. Na ordem: conjunto, `pass`, crianças, começo, prazo, atraso e nota, campos do
 * plano.
 * - Crianças: a tarefa vai para 0 a 60 no rascunho e 1 a 60 ao passar; o plano é sempre de UMA
 *   (o banco guarda a criança do plano desde o rascunho, `plan_profile_id`).
 * - Datas: dias de São Paulo de hoje a hoje + 366. `startsAt` = 00:00 do dia (ao passar, nunca
 *   antes de agora); sem dia, agora ao passar e `null` no rascunho. `dueAt` = 00:00 do dia seguinte
 *   à entrega, que não vem antes do dia do começo.
 * - Plano: sem prazo, sem atraso e sem nota (a frase da 12.3); o objetivo é obrigatório ao combinar.
 * - Tarefa: o atraso nasce ligado; a nota pedida sem a grade devolve
 *   `ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE` (409 no serviço). Os campos do plano numa tarefa são
 *   ignorados (saem `null` e `[]`).
 * Campo desconhecido é ignorado. Que as crianças sejam da instituição e o conjunto esteja usável é
 * o serviço que confere (pede o banco e o members).
 */
export function parseAssignmentInput(
  input: unknown,
  ctx: { kind: AssignmentKind; gradingAllowed: boolean; now: Date },
): { ok: true; value: NormalizedAssignment } | { ok: false; issue: string } {
  if (!isRecord(input)) return issue(ASSIGNMENT_INPUT_ISSUES.invalid)
  const { kind, gradingAllowed, now } = ctx
  const today = saoPauloDayKey(now)

  let requestId: string | null = null
  if (input.requestId !== undefined && input.requestId !== null) {
    if (!isUuid(input.requestId)) return issue(ASSIGNMENT_INPUT_ISSUES.invalid)
    requestId = input.requestId.toLowerCase()
  }
  if (!isUuid(input.lessonSetId)) return issue(ASSIGNMENT_INPUT_ISSUES.lessonSet)
  const lessonSetId = input.lessonSetId.toLowerCase()
  if (typeof input.pass !== 'boolean') return issue(ASSIGNMENT_INPUT_ISSUES.invalid)
  const pass = input.pass

  const profiles = readProfileIds(input.profileIds, kind)
  if (!profiles.ok) return profiles
  if (profiles.value.length === 0 && (pass || kind === 'plano'))
    return issue(ASSIGNMENT_INPUT_ISSUES.children)

  const startsOn = readHorizonDay(input.startsOn, today)
  if (!startsOn.ok) return startsOn
  let dueOn: string | null = null
  if (kind === 'plano') {
    if (input.dueOn !== undefined && input.dueOn !== null)
      return issue(ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
  } else {
    const due = readHorizonDay(input.dueOn, today)
    if (!due.ok) return due
    dueOn = due.value
    if (dueOn !== null && startsOn.value !== null && dueOn < startsOn.value)
      return issue(ASSIGNMENT_INPUT_ISSUES.dueBeforeStart)
  }

  const flags = readLateAndGrading(input, kind, gradingAllowed)
  if (!flags.ok) return flags

  let plan: Pick<NormalizedAssignment, 'objective' | 'weeklyLessons' | 'reviewOn' | 'focusSkills'> =
    { objective: null, weeklyLessons: null, reviewOn: null, focusSkills: [] }
  if (kind === 'plano') {
    const fields = readPlanFields(input, today)
    if (!fields.ok) return fields
    plan = { ...plan, ...fields.value }
    if (pass && plan.objective === null) return issue(ASSIGNMENT_INPUT_ISSUES.objective)
  }

  const nowMs = now.getTime()
  let startsAt: Date | null = pass ? new Date(nowMs) : null
  if (startsOn.value !== null) {
    const dayStart = assignmentDayStart(startsOn.value)
    startsAt = pass && dayStart.getTime() < nowMs ? new Date(nowMs) : dayStart
  }

  return {
    ok: true,
    value: {
      requestId,
      lessonSetId,
      profileIds: profiles.value,
      pass,
      startsAt,
      dueAt: dueOn === null ? null : assignmentDueAt(dueOn),
      acceptLate: kind === 'plano' ? false : (flags.value.acceptLate ?? true),
      grading: flags.value.grading ?? false,
      ...plan,
    },
  }
}

const PATCH_KEYS = [
  'lessonSetId',
  'profileIds',
  'startsOn',
  'dueOn',
  'acceptLate',
  'grading',
  'objective',
  'weeklyLessons',
  'reviewOn',
  'focusSkills',
] as const satisfies readonly (keyof AssignmentPatch)[]

const PLAN_PATCH_KEYS: readonly (keyof AssignmentPatch)[] = [
  'objective',
  'weeklyLessons',
  'reviewOn',
  'focusSkills',
]

type PatchResult =
  | { ok: true; value: Partial<NormalizedAssignment> }
  | { ok: false; issue: string; state?: true }

const stateIssue = (text: string): { ok: false; issue: string; state: true } => ({
  ok: false,
  issue: text,
  state: true,
})

/**
 * A régua de mudar (a tabela da 4.6, regra adotada 89). Só os campos presentes (`undefined` = não
 * muda) entram no `value`; as recusas de estado vêm com `state: true` (409 `ASSIGNMENT_STATE`).
 * - **rascunho:** tudo, com o crivo de `parseAssignmentInput` (o começo do rascunho fica na 00:00
 *   do dia; quem passa leva para agora). A entrega e o começo são comparados também com o que já
 *   está guardado: `currentDueAt` e, acréscimo ao contrato, `currentStartsAt` (sem ele, só um
 *   pedido que traz os dois é comparado).
 * - **tarefa passada:** só o atraso e estender o prazo, para um dia DEPOIS do atual e antes de o
 *   resultado ser gravado; sem prazo (ou para tirar o prazo) não muda.
 * - **plano em andamento:** objetivo (que não fica vazio), ritmo, "rever em" e habilidades.
 * - **encerrada:** nada.
 */
export function parseAssignmentPatch(
  input: unknown,
  ctx: {
    kind: AssignmentKind
    status: AssignmentStatus
    resultsRecorded: boolean
    currentDueAt: Date | null
    gradingAllowed: boolean
    now: Date
    /** Acréscimo ao contrato: o `starts_at` guardado (o rascunho com dia de começo). */
    currentStartsAt?: Date | null
  },
): PatchResult {
  if (!isRecord(input)) return issue(ASSIGNMENT_INPUT_ISSUES.invalid)
  const { kind, status, now } = ctx
  const today = saoPauloDayKey(now)
  const present = PATCH_KEYS.filter((key) => input[key] !== undefined)

  if (status === 'encerrada')
    return stateIssue(
      kind === 'plano' ? ASSIGNMENT_STATE_ISSUES.planEnded : ASSIGNMENT_STATE_ISSUES.ended,
    )

  if (status === 'ativa' && kind === 'plano') {
    if (present.some((key) => !PLAN_PATCH_KEYS.includes(key)))
      return stateIssue(ASSIGNMENT_STATE_ISSUES.planAfterAgree)
    const fields = readPlanFields(input, today)
    if (!fields.ok) return fields
    if (fields.value.objective === null) return issue(ASSIGNMENT_INPUT_ISSUES.objective)
    return good(fields.value)
  }

  if (status === 'ativa') {
    if (present.some((key) => key !== 'dueOn' && key !== 'acceptLate'))
      return stateIssue(ASSIGNMENT_STATE_ISSUES.afterPass)
    const value: Partial<NormalizedAssignment> = {}
    if (input.acceptLate !== undefined) {
      const late = readFlag(input.acceptLate, true)
      if (!late.ok) return late
      value.acceptLate = late.value
    }
    if (input.dueOn !== undefined) {
      if (ctx.resultsRecorded) return stateIssue(ASSIGNMENT_STATE_ISSUES.resultsRecorded)
      if (ctx.currentDueAt === null || input.dueOn === null)
        return stateIssue(ASSIGNMENT_STATE_ISSUES.afterPass)
      const due = readHorizonDay(input.dueOn, today)
      if (!due.ok) return due
      if (due.value === null || due.value <= assignmentDueDay(ctx.currentDueAt))
        return stateIssue(ASSIGNMENT_STATE_ISSUES.afterPass)
      value.dueAt = assignmentDueAt(due.value)
    }
    return good(value)
  }

  // rascunho
  const value: Partial<NormalizedAssignment> = {}
  if (input.lessonSetId !== undefined) {
    if (!isUuid(input.lessonSetId)) return issue(ASSIGNMENT_INPUT_ISSUES.lessonSet)
    value.lessonSetId = input.lessonSetId.toLowerCase()
  }
  if (input.profileIds !== undefined) {
    const profiles = readProfileIds(input.profileIds, kind)
    if (!profiles.ok) return profiles
    if (kind === 'plano' && profiles.value.length === 0)
      return issue(ASSIGNMENT_INPUT_ISSUES.children)
    value.profileIds = profiles.value
  }

  let startDay: string | null | undefined
  if (input.startsOn !== undefined) {
    const starts = readHorizonDay(input.startsOn, today)
    if (!starts.ok) return starts
    startDay = starts.value
    value.startsAt = starts.value === null ? null : assignmentDayStart(starts.value)
  }
  let dueDay: string | null | undefined
  if (input.dueOn !== undefined) {
    if (kind === 'plano') {
      if (input.dueOn !== null) return issue(ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    } else {
      const due = readHorizonDay(input.dueOn, today)
      if (!due.ok) return due
      dueDay = due.value
      value.dueAt = due.value === null ? null : assignmentDueAt(due.value)
    }
  }
  const effectiveStart =
    startDay !== undefined
      ? startDay
      : ctx.currentStartsAt
        ? saoPauloDayKey(ctx.currentStartsAt)
        : null
  const effectiveDue =
    dueDay !== undefined ? dueDay : ctx.currentDueAt ? assignmentDueDay(ctx.currentDueAt) : null
  if (
    (startDay !== undefined || dueDay !== undefined) &&
    effectiveStart !== null &&
    effectiveDue !== null &&
    effectiveDue < effectiveStart
  )
    return issue(ASSIGNMENT_INPUT_ISSUES.dueBeforeStart)

  const flags = readLateAndGrading(input, kind, ctx.gradingAllowed)
  if (!flags.ok) return flags
  if (flags.value.acceptLate !== undefined) value.acceptLate = flags.value.acceptLate
  if (flags.value.grading !== undefined) value.grading = flags.value.grading

  if (kind === 'plano') {
    const fields = readPlanFields(input, today)
    if (!fields.ok) return fields
    Object.assign(value, fields.value)
  }
  return good(value)
}

/**
 * Acréscimo ao contrato: a régua de PASSAR o rascunho (4.6, `POST …/pass`), sobre o que está
 * guardado. Recusa sem criança, o plano sem objetivo e a entrega cujo dia já passou; devolve o
 * `startsAt` a gravar (o guardado, nunca antes de agora: "no passado ao passar, vale o instante de
 * passar", 4.5). O conjunto e as crianças são conferidos de novo pelo serviço.
 */
export function assignmentPassCheck(
  draft: {
    kind: AssignmentKind
    profileIds: readonly string[]
    startsAt: Date | null
    dueAt: Date | null
    objective: string | null
  },
  now: Date,
): { ok: true; startsAt: Date } | { ok: false; issue: string } {
  if (draft.profileIds.length === 0) return issue(ASSIGNMENT_INPUT_ISSUES.children)
  if (draft.kind === 'plano' && draft.profileIds.length > 1)
    return issue(ASSIGNMENT_INPUT_ISSUES.planOneChild)
  if (draft.profileIds.length > ASSIGNMENT_MAX_RECIPIENTS)
    return issue(ASSIGNMENT_INPUT_ISSUES.maxChildren)
  if (draft.kind === 'plano' && draft.objective === null)
    return issue(ASSIGNMENT_INPUT_ISSUES.objective)
  const nowMs = now.getTime()
  if (draft.dueAt !== null && draft.dueAt.getTime() <= nowMs)
    return issue(ASSIGNMENT_INPUT_ISSUES.date)
  const startsAt =
    draft.startsAt === null || draft.startsAt.getTime() < nowMs
      ? new Date(nowMs)
      : new Date(draft.startsAt.getTime())
  return { ok: true, startsAt }
}

// ── Os fatos de cada criança (5.1 e 5.2) ────────────────────────────────────────────────────

export interface AssignmentLessonRef {
  id: string
  number: number | null
  title: string
}

export interface AssignmentRecipientFacts {
  lessonsTotal: number
  lessonsDone: number
  lessonsDoneAt: string | null
  objectivesTotal: number
  objectivesPassed: number
  objectivesMetAt: string | null
  quizzesTotal: number
  quizzesPassed: number
  quizBestScore: number | null
  verifications: number
  didLessons: boolean
  metObjectives: boolean | null
  onTime: boolean | null
  doneBeforeStart: boolean
  currentLessonId: string | null
  opened: boolean
  lessonsThisWeek: number
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

/** `a / b` arredondado para cima no meio, em inteiros (sem erro de ponto flutuante). */
function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator))
}

/**
 * Só as aulas no ar contam (5.1, 5.2). Puro: o ciclo e o detalhe usam a mesma.
 * - As aulas são as do RETRATO, na ordem dele; a aula ausente da evidência ou `available: false`
 *   sai da conta (regra adotada 76). Os objetivos são os da estrutura de agora (os da evidência);
 *   o cumprido continua cumprido (vale o primeiro `passedAt`, mesmo com verificações depois).
 * - Datas depois de `until` são ignoradas (o corte). O começo não corta: o que foi feito antes
 *   conta (regra adotada 77).
 * - `didLessons`: há aula no ar e todas têm conclusão; `lessonsDoneAt` só com ele (a mais tardia).
 * - `metObjectives`: todos os obrigatórios cumpridos; `null` sem nenhum obrigatório.
 *   `objectivesMetAt` só com ele (o mais tardio dos primeiros cumprimentos).
 * - `onTime`: sem prazo, `null`; com prazo, fez as aulas, `metObjectives !== false` e as duas datas
 *   antes do prazo (exclusivo).
 * - `doneBeforeStart`: o mesmo, com as duas datas antes do começo.
 * - `quizBestScore`: a média da melhor tentativa de cada quiz (0 a 100, inteiro, arredondado para
 *   cima no meio; o quiz sem tentativa vale 0); `null` sem quiz.
 * - `currentLessonId`: a primeira aula no ar, na ordem, sem conclusão ou com objetivo obrigatório
 *   por cumprir (o id como o retrato o guarda); `null` com tudo feito.
 * - `opened`: abriu alguma aula no ar (ou já fez algo nela).
 * - `lessonsThisWeek`: as aulas no ar concluídas de `weekStart` até o corte.
 */
export function assignmentRecipientFacts(input: {
  lessons: readonly AssignmentLessonRef[]
  evidence: LessonEvidenceResponse
  profileId: string
  startsAt: Date
  dueAt: Date | null
  until: Date
  weekStart: Date
}): AssignmentRecipientFacts {
  const until = input.until.getTime()
  const weekStart = input.weekStart.getTime()
  const within = (iso: string | null | undefined): number | null => {
    const ms = instantMs(iso)
    return ms !== null && ms <= until ? ms : null
  }
  const evidenceLessons = new Map(
    input.evidence.lessons.map((lesson) => [lesson.lessonId.toLowerCase(), lesson]),
  )
  const profileId = input.profileId.toLowerCase()
  const profile = input.evidence.profiles.find((p) => p.profileId.toLowerCase() === profileId)
  const mine = new Map((profile?.lessons ?? []).map((l) => [l.lessonId.toLowerCase(), l]))

  let lessonsTotal = 0
  let lessonsDone = 0
  let lastLesson: number | null = null
  let objectivesTotal = 0
  let objectivesPassed = 0
  let lastObjective: number | null = null
  let quizzesTotal = 0
  let quizzesPassed = 0
  let scoreSum = 0
  let verifications = 0
  let opened = false
  let lessonsThisWeek = 0
  let currentLessonId: string | null = null
  const seen = new Set<string>()

  for (const ref of input.lessons) {
    const id = ref.id.toLowerCase()
    if (seen.has(id)) continue
    seen.add(id)
    const lesson = evidenceLessons.get(id)
    if (lesson === undefined || lesson.available !== true) continue
    const progress = mine.get(id)
    lessonsTotal++

    const completedAt = within(progress?.completedAt)
    if (completedAt !== null) {
      lessonsDone++
      lastLesson = Math.max(lastLesson ?? completedAt, completedAt)
      if (completedAt >= weekStart) lessonsThisWeek++
    }
    const lessonVerifications = count(progress?.verifications)
    verifications += lessonVerifications

    let lessonObjectivesMet = true
    let lessonObjectivesPassed = 0
    for (const objective of lesson.objectives) {
      if (objective.optional) continue
      objectivesTotal++
      const evidence = progress?.objectives.find(
        (o) => o.sectionId === objective.sectionId && o.checkId === objective.checkId,
      )
      const passedAt = within(evidence?.passedAt)
      if (passedAt === null) {
        lessonObjectivesMet = false
        continue
      }
      objectivesPassed++
      lessonObjectivesPassed++
      lastObjective = Math.max(lastObjective ?? passedAt, passedAt)
    }

    const quizzes = count(lesson.quizzes)
    quizzesTotal += quizzes
    quizzesPassed += Math.min(count(progress?.quiz.passed), quizzes)
    const lessonScore = progress?.quiz.scoreSum
    if (typeof lessonScore === 'number' && Number.isFinite(lessonScore))
      scoreSum += Math.min(Math.max(0, lessonScore), quizzes * 100)

    if (
      progress?.opened === true ||
      completedAt !== null ||
      lessonVerifications > 0 ||
      lessonObjectivesPassed > 0 ||
      count(progress?.quiz.attempts) > 0
    )
      opened = true
    if (currentLessonId === null && (completedAt === null || !lessonObjectivesMet))
      currentLessonId = ref.id
  }

  const didLessons = lessonsTotal > 0 && lessonsDone === lessonsTotal
  const metObjectives = objectivesTotal === 0 ? null : objectivesPassed === objectivesTotal
  const lessonsDoneAt = didLessons && lastLesson !== null ? lastLesson : null
  const objectivesMetAt = metObjectives === true && lastObjective !== null ? lastObjective : null
  const finishedBefore = (limit: number): boolean =>
    didLessons &&
    metObjectives !== false &&
    lessonsDoneAt !== null &&
    lessonsDoneAt < limit &&
    (objectivesMetAt === null || objectivesMetAt < limit)

  return {
    lessonsTotal,
    lessonsDone,
    lessonsDoneAt: lessonsDoneAt === null ? null : new Date(lessonsDoneAt).toISOString(),
    objectivesTotal,
    objectivesPassed,
    objectivesMetAt: objectivesMetAt === null ? null : new Date(objectivesMetAt).toISOString(),
    quizzesTotal,
    quizzesPassed,
    quizBestScore:
      quizzesTotal > 0 ? Math.min(100, roundHalfUp(Math.round(scoreSum), quizzesTotal)) : null,
    verifications,
    didLessons,
    metObjectives,
    onTime: input.dueAt === null ? null : finishedBefore(input.dueAt.getTime()),
    doneBeforeStart: finishedBefore(input.startsAt.getTime()),
    currentLessonId,
    opened,
    lessonsThisWeek,
  }
}

/** Acréscimo ao contrato: fez as aulas e cumpriu os objetivos (o `done` das listas, 14.3). */
export function assignmentDone(
  facts: Pick<AssignmentRecipientFacts, 'didLessons' | 'metObjectives'>,
): boolean {
  return facts.didLessons && facts.metObjectives !== false
}

/**
 * 5.6: `null` sem nota ou sem nada que a plataforma confira. 7 pontos × a fração dos objetivos
 * obrigatórios cumpridos + 3 × a média da melhor tentativa de cada quiz (0 a 100); sem quiz, os
 * objetivos valem 10; sem objetivo, o quiz vale 10. Uma casa decimal, arredondada para cima no
 * meio (conta em inteiros: 6,35 dá 6,4, nunca 6,3 por erro de ponto flutuante).
 */
export function assignmentGrade(
  facts: Pick<
    AssignmentRecipientFacts,
    'objectivesTotal' | 'objectivesPassed' | 'quizzesTotal' | 'quizBestScore'
  >,
  grading: boolean,
): number | null {
  if (!grading) return null
  const total = count(facts.objectivesTotal)
  const passed = Math.min(count(facts.objectivesPassed), total)
  const hasQuiz = count(facts.quizzesTotal) > 0 && facts.quizBestScore !== null
  const quiz = hasQuiz ? Math.min(100, count(facts.quizBestScore)) : 0
  let tenths: number
  if (total > 0 && hasQuiz) tenths = roundHalfUp(7000 * passed + 30 * quiz * total, 100 * total)
  else if (total > 0) tenths = roundHalfUp(100 * passed, total)
  else if (hasQuiz)
    tenths = quiz // 10 × quiz/100, em décimos
  else return null
  return Math.min(100, Math.max(0, tenths)) / 10
}

// ── O resultado e o atraso (5.3, 5.4 e 5.7) ─────────────────────────────────────────────────

/**
 * Acréscimo ao contrato: o resultado gravado de uma criança (5.7), com a nota da régua (5.6). É o
 * que o ciclo grava no prazo, ao encerrar e no "sem prazo".
 */
export function assignmentResultFromFacts(
  facts: AssignmentRecipientFacts,
  at: { cutoffAt: Date; recordedAt: Date; grading: boolean },
): AssignmentResultView {
  const recordedAt = at.recordedAt.toISOString()
  return {
    recordedAt,
    cutoffAt: at.cutoffAt.toISOString(),
    updatedAt: recordedAt,
    lessonsTotal: facts.lessonsTotal,
    lessonsDone: facts.lessonsDone,
    lessonsDoneAt: facts.lessonsDoneAt,
    objectivesTotal: facts.objectivesTotal,
    objectivesPassed: facts.objectivesPassed,
    objectivesMetAt: facts.objectivesMetAt,
    quizzesTotal: facts.quizzesTotal,
    quizzesPassed: facts.quizzesPassed,
    quizBestScore: facts.quizBestScore,
    verifications: facts.verifications,
    didLessons: facts.didLessons,
    metObjectives: facts.metObjectives,
    onTime: facts.onTime,
    doneBeforeStart: facts.doneBeforeStart,
    grade: assignmentGrade(facts, at.grading),
  }
}

/**
 * Acréscimo ao contrato: até quando o atraso é relido (regra adotada 83): a 00:00 de São Paulo do
 * dia que vem 30 dias depois do dia da entrega, mais um (exclusivo; conta em dias civis).
 */
export function assignmentLateUntil(dueAt: Date | string): Date {
  return assignmentDueAt(addDays(assignmentDueDay(dueAt), ASSIGNMENT_LATE_WINDOW_DAYS))
}

/**
 * Acréscimo ao contrato: a janela do atraso está aberta? Com o atraso ligado e prazo, do prazo
 * (inclusive) até `assignmentLateUntil` (exclusivo). Fora dela o ciclo grava `closed_at`.
 */
export function assignmentLateWindowOpen(
  a: { acceptLate: boolean; dueAt: Date | string | null },
  now: Date,
): boolean {
  if (!a.acceptLate || a.dueAt === null) return false
  const dueMs = typeof a.dueAt === 'string' ? Date.parse(a.dueAt) : a.dueAt.getTime()
  if (!Number.isFinite(dueMs)) return false
  const nowMs = now.getTime()
  return nowMs >= dueMs && nowMs < assignmentLateUntil(new Date(dueMs)).getTime()
}

/**
 * Acréscimo ao contrato: o resultado depois da releitura do atraso (5.4). Atualiza as contagens,
 * "fez as aulas", "cumpriu os objetivos", as duas datas e o `updatedAt`; "fez no prazo", "já tinha
 * feito", a nota, o corte e a gravação ficam como no prazo.
 */
export function assignmentLateResult(
  stored: AssignmentResultView,
  fresh: AssignmentRecipientFacts,
  now: Date,
): AssignmentResultView {
  return {
    ...stored,
    lessonsTotal: fresh.lessonsTotal,
    lessonsDone: fresh.lessonsDone,
    lessonsDoneAt: fresh.lessonsDoneAt,
    objectivesTotal: fresh.objectivesTotal,
    objectivesPassed: fresh.objectivesPassed,
    objectivesMetAt: fresh.objectivesMetAt,
    quizzesTotal: fresh.quizzesTotal,
    quizzesPassed: fresh.quizzesPassed,
    quizBestScore: fresh.quizBestScore,
    verifications: fresh.verifications,
    didLessons: fresh.didLessons,
    metObjectives: fresh.metObjectives,
    updatedAt: now.toISOString(),
  }
}

/**
 * Na criação: o conjunto tem objetivo ou quiz para a nota? Olha só as aulas no ar e só os objetivos
 * obrigatórios (os que a nota conta).
 */
export function lessonSetGradable(lessons: readonly LessonEvidenceLesson[]): boolean {
  return lessons.some(
    (lesson) =>
      lesson.available &&
      (count(lesson.quizzes) > 0 || lesson.objectives.some((objective) => !objective.optional)),
  )
}

// ── A situação e as frases (12.4) ───────────────────────────────────────────────────────────

export const ASSIGNMENT_SITUATIONS = [
  'concluiu_no_prazo',
  'concluiu_com_atraso',
  'concluiu',
  'ja_tinha_feito',
  'fazendo',
  'nao_comecou',
  'fora_do_ar',
] as const
export type AssignmentSituation = (typeof ASSIGNMENT_SITUATIONS)[number]

/**
 * A situação da D4, na ordem: sem aula no ar, `fora_do_ar`; concluída (fez as aulas e cumpriu os
 * objetivos) antes do começo, `ja_tinha_feito`; concluída sem prazo, `concluiu`; no prazo,
 * `concluiu_no_prazo`; depois, `concluiu_com_atraso`; com algo feito ou aberto, `fazendo`; senão,
 * `nao_comecou`.
 */
export function assignmentSituation(
  facts: AssignmentRecipientFacts,
  a: { dueAt: string | null },
): AssignmentSituation {
  if (facts.lessonsTotal === 0) return 'fora_do_ar'
  if (assignmentDone(facts)) {
    if (facts.doneBeforeStart) return 'ja_tinha_feito'
    if (a.dueAt === null) return 'concluiu'
    return facts.onTime === true ? 'concluiu_no_prazo' : 'concluiu_com_atraso'
  }
  const started =
    facts.opened ||
    facts.lessonsDone > 0 ||
    facts.objectivesPassed > 0 ||
    facts.quizzesPassed > 0 ||
    facts.verifications > 0
  return started ? 'fazendo' : 'nao_comecou'
}

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

function monthName(day: string): string {
  return MONTH_NAMES[Number(day.slice(5, 7)) - 1] ?? ''
}

/**
 * As frases da situação (12.4): "Concluiu no prazo", "Concluiu com atraso", "Concluiu", "Já tinha
 * feito, em agosto" (o mês de São Paulo de quando terminou; a plataforma não sabe ONDE foi feito),
 * "Fazendo a aula 3" (a aula da vez; sem número, o título entre aspas), "Ainda não começou" e
 * "Fora do ar".
 */
export function assignmentSituationText(
  situation: AssignmentSituation,
  facts: AssignmentRecipientFacts,
  lessons: readonly AssignmentLessonRef[],
): string {
  switch (situation) {
    case 'concluiu_no_prazo':
      return 'Concluiu no prazo'
    case 'concluiu_com_atraso':
      return 'Concluiu com atraso'
    case 'concluiu':
      return 'Concluiu'
    case 'ja_tinha_feito': {
      const times = [instantMs(facts.lessonsDoneAt), instantMs(facts.objectivesMetAt)].filter(
        (ms): ms is number => ms !== null,
      )
      if (times.length === 0) return 'Já tinha feito'
      return `Já tinha feito, em ${monthName(saoPauloDayKey(new Date(Math.max(...times))))}`
    }
    case 'fazendo': {
      const id = facts.currentLessonId?.toLowerCase()
      const lesson = id === undefined ? undefined : lessons.find((l) => l.id.toLowerCase() === id)
      if (lesson === undefined) return 'Fazendo as aulas'
      return lesson.number === null
        ? `Fazendo “${lesson.title.replace(/\s+/g, ' ').trim()}”`
        : `Fazendo a aula ${lesson.number}`
    }
    case 'nao_comecou':
      return 'Ainda não começou'
    case 'fora_do_ar':
      return 'Fora do ar'
  }
}

/**
 * O andamento em uma frase (12.4): "2 de 3 aulas feitas."; no plano com ritmo, "2 de 2 aulas
 * feitas nesta semana." (as feitas desde segunda sobre o ritmo combinado); sem aula no ar, "As aulas
 * desta tarefa saíram do ar." (no plano, "deste plano combinado", acréscimo ao contrato).
 */
export function assignmentProgressSentence(
  facts: AssignmentRecipientFacts,
  a: { kind: AssignmentKind; weeklyLessons: number | null },
): string {
  if (facts.lessonsTotal === 0)
    return a.kind === 'plano'
      ? 'As aulas deste plano combinado saíram do ar.'
      : 'As aulas desta tarefa saíram do ar.'
  const of = (done: number, total: number) =>
    `${done} de ${total} ${total === 1 ? 'aula feita' : 'aulas feitas'}`
  if (a.kind === 'plano' && a.weeklyLessons !== null && a.weeklyLessons > 0)
    return `${of(facts.lessonsThisWeek, a.weeklyLessons)} nesta semana.`
  return `${of(facts.lessonsDone, facts.lessonsTotal)}.`
}

export const ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE = 'Não foi possível ler o andamento agora.'

// ── As vistas (14.3) ────────────────────────────────────────────────────────────────────────

export interface AssignmentResultView {
  recordedAt: string
  cutoffAt: string
  updatedAt: string
  lessonsTotal: number
  lessonsDone: number
  lessonsDoneAt: string | null
  objectivesTotal: number
  objectivesPassed: number
  objectivesMetAt: string | null
  quizzesTotal: number
  quizzesPassed: number
  quizBestScore: number | null
  verifications: number
  didLessons: boolean
  metObjectives: boolean | null
  onTime: boolean | null
  doneBeforeStart: boolean
  grade: number | null
}

export interface AssignmentLessonProgress {
  lesson: AssignmentLessonRef
  available: boolean
  completedAt: string | null
  verifications: number
  lastVerificationAt: string | null
  objectives: (LessonEvidenceObjective & { passedAt: string | null; tries: number })[]
  quiz: { total: number; passed: number; passedAt: string | null }
}

export interface AssignmentRecipientView {
  profileId: string
  childName: string
  grade: InstitutionGrade | null
  active: boolean
  facts: AssignmentRecipientFacts | null
  result: AssignmentResultView | null
  lessons?: AssignmentLessonProgress[]
}

export interface AssignmentView {
  id: string
  kind: AssignmentKind
  status: AssignmentStatus
  phase: AssignmentPhase
  lessonSet: { id: string; title: string }
  course: { id: string; title: string }
  lessons: AssignmentLessonRef[]
  startsAt: string | null
  dueAt: string | null
  acceptLate: boolean
  grading: boolean
  objective: string | null
  weeklyLessons: number | null
  reviewOn: string | null
  reviewDue: boolean
  focusSkills: SkillId[]
  createdBy: { name: string | null; role: InstitutionStaffRole }
  createdAt: string
  passedAt: string | null
  endedAt: string | null
  resultsRecordedAt: string | null
  closedAt: string | null
  recipientsCount: number
}

export interface AssignmentDetailView extends AssignmentView {
  recipients: AssignmentRecipientView[]
  progressUnavailable: boolean
  /** Ids das aulas do retrato que estão fora do ar agora. */
  lessonsOffline: string[]
}

export interface AssignmentSummaryView extends AssignmentView {
  restricted: boolean
  recipients: { profileId: string; childName: string; active: boolean }[]
  /** Quantas fizeram as aulas e cumpriram os objetivos (do resultado ou da última leitura); null sem fatos. */
  done: number | null
}

/**
 * A forma da coordenação da clínica e da parceira: sem conjunto, aulas, objetivo, ritmo, habilidades
 * e fatos. Fica a criança, quem combinou (`createdBy`) e a situação (estado, fase e datas do plano).
 * O conjunto e o curso saem com id e nome vazios (o tipo pede o campo); a revisão, o resultado e o
 * fechamento também somem. Nunca muda a vista de entrada.
 */
export function restrictAssignmentSummary(view: AssignmentSummaryView): AssignmentSummaryView {
  return {
    id: view.id,
    kind: view.kind,
    status: view.status,
    phase: view.phase,
    lessonSet: { id: '', title: '' },
    course: { id: '', title: '' },
    lessons: [],
    startsAt: view.startsAt,
    dueAt: view.dueAt,
    acceptLate: false,
    grading: false,
    objective: null,
    weeklyLessons: null,
    reviewOn: null,
    reviewDue: false,
    focusSkills: [],
    createdBy: { name: view.createdBy.name, role: view.createdBy.role },
    createdAt: view.createdAt,
    passedAt: view.passedAt,
    endedAt: view.endedAt,
    resultsRecordedAt: null,
    closedAt: null,
    recipientsCount: view.recipientsCount,
    restricted: true,
    recipients: view.recipients.map((r) => ({
      profileId: r.profileId,
      childName: r.childName,
      active: r.active,
    })),
    done: null,
  }
}

export interface AssignableChildView {
  profileId: string
  name: string
  grade: InstitutionGrade | null
  openPlanId: string | null
}

export interface AssignmentOptionsView {
  kind: AssignmentKind
  lessonSets: LessonSetOption[]
  children: AssignableChildView[]
  gradingAllowed: boolean
}

export interface InstitutionAssignmentsAdminView {
  counts: Record<AssignmentPhase, number>
  items: {
    id: string
    kind: AssignmentKind
    lessonSetTitle: string
    recipients: number
    phase: AssignmentPhase
    startsAt: string | null
    dueAt: string | null
    resultsRecordedAt: string | null
    createdByRole: InstitutionStaffRole
  }[]
}

/** "3 de setembro", "1º de setembro" (o dia sem o ano). */
function dayLabel(day: string, withYear: boolean): string {
  const n = Number(day.slice(8, 10))
  const label = `${n === 1 ? '1º' : n} de ${monthName(day)}`
  return withYear ? `${label} de ${day.slice(0, 4)}` : label
}

/** "de 3 a 14 de setembro", "de 28 de agosto a 5 de setembro", "até 14 de setembro", "sem prazo". */
function periodText(startsAt: string | null, dueAt: string | null): string {
  const dueMs = instantMs(dueAt)
  if (dueMs === null) return 'sem prazo'
  const due = assignmentDueDay(new Date(dueMs))
  const startMs = instantMs(startsAt)
  if (startMs === null) return `até ${dayLabel(due, false)}`
  const start = saoPauloDayKey(new Date(startMs))
  if (start >= due) return `no dia ${dayLabel(due, false)}`
  const sameYear = start.slice(0, 4) === due.slice(0, 4)
  if (sameYear && start.slice(5, 7) === due.slice(5, 7)) {
    const first = Number(start.slice(8, 10))
    return `de ${first === 1 ? '1º' : first} a ${dayLabel(due, false)}`
  }
  return `de ${dayLabel(start, !sameYear)} a ${dayLabel(due, !sameYear)}`
}

/**
 * A linha do bloco "Tarefas e planos" do Admin (12.2): "Tarefa · Nave Contra Asteroides, aulas 1 a 3
 * · 28 crianças · de 3 a 14 de setembro · Em andamento"; no plano, sem o período: "Plano combinado ·
 * A Chave do Farol, aulas 1 a 3 · 1 criança · Em andamento". A tarefa sem prazo diz "sem prazo".
 * Nunca nome de criança, objetivo nem fatos (regra adotada 86).
 */
export function assignmentAdminRowText(
  item: InstitutionAssignmentsAdminView['items'][number],
): string {
  const recipients = count(item.recipients)
  const parts = [
    ASSIGNMENT_KIND_LABELS[item.kind],
    item.lessonSetTitle.replace(/\s+/g, ' ').trim(),
    `${recipients} ${recipients === 1 ? 'criança' : 'crianças'}`,
  ]
  if (item.kind === 'tarefa') parts.push(periodText(item.startsAt, item.dueAt))
  parts.push(ASSIGNMENT_PHASE_LABELS[item.phase])
  return parts.join(' · ')
}

export const ASSIGNMENT_ADMIN_FOOTNOTE =
  'A equipe vê só a lista. O andamento de cada criança fica com quem passou a tarefa e com a família.'

/** Acréscimo ao contrato: o bloco vazio (12.2). */
export const ASSIGNMENT_ADMIN_EMPTY_MESSAGE = 'Nenhuma tarefa ou plano combinado ainda.'
