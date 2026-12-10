/**
 * Sistema Zero Escola, lote E2 (04/12/2026): a unidade, o ano letivo, as turmas e quem dá aula
 * nelas, o contrato com as vagas e as faixas congeladas, a Biblioteca Escolar, as cobranças do mês e
 * os passos e encontros da implantação. Os ids são gravados no banco do `institutions` (CHECKs):
 * valor novo é acréscimo, com CHECK novo lá. As vistas servem o Admin (a equipe do Sistema Zero) e
 * o app Escola (gestão, coordenação e professor). O preço sai de `../school-pricing`.
 *
 * Sem zod e sem nada de servidor: roda no navegador.
 */

import type { AgeBand } from '../age-bands'
import type { SchoolMonthlyPrice, SchoolPriceBand } from '../school-pricing'
import type { InstitutionGrade, InstitutionStaffRole, InstitutionStatus } from './index'
import type { SchoolSeatsView } from './school-students'

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

/** Texto curto aparado, com os espaços juntados, entre `min` e `max` caracteres; senão `null`. */
function shortText(raw: string, min: number, max: number): string | null {
  const text = raw.replace(/\s+/g, ' ').trim()
  return text.length >= min && text.length <= max ? text : null
}

const DAY_MS = 86_400_000
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** O dia `AAAA-MM-DD` existe no calendário? (31/02 não existe.) */
export function isSchoolDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_KEY.test(value)) return false
  const time = Date.parse(`${value}T00:00:00.000Z`)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

/** O dia `AAAA-MM-DD` somado de `days` dias de calendário. */
export function addSchoolDays(day: string, days: number): string {
  if (!isSchoolDay(day)) throw new RangeError(`Dia inválido: ${day}`)
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

// ── A unidade ───────────────────────────────────────────────────────────────────────────────

/** O nome da unidade que as pessoas veem ("Unidade Centro"): aparado, de 2 a 120 caracteres. */
export function normalizeSchoolUnitName(raw: string): string | null {
  return shortText(raw, 2, 120)
}

// ── O ano letivo ────────────────────────────────────────────────────────────────────────────

export const SCHOOL_YEAR_STATUSES = ['planejado', 'ativo', 'encerrado'] as const
export type SchoolYearStatus = (typeof SCHOOL_YEAR_STATUSES)[number]

export const SCHOOL_YEAR_STATUS_LABELS: Readonly<Record<SchoolYearStatus, string>> = {
  planejado: 'Planejado',
  ativo: 'Em andamento',
  encerrado: 'Encerrado',
}

export function isSchoolYearStatus(value: unknown): value is SchoolYearStatus {
  return includes(SCHOOL_YEAR_STATUSES, value)
}

/** O nome do ano letivo ("2027"): aparado, de 1 a 40 caracteres. */
export function normalizeSchoolYearLabel(raw: string): string | null {
  return shortText(raw, 1, 40)
}

/**
 * As mudanças de situação do ano letivo: planejado vira em andamento ou encerrado; em andamento
 * vira encerrado. Encerrado não volta. A mesma situação vale (nada muda).
 */
export function schoolYearTransitionAllowed(from: SchoolYearStatus, to: SchoolYearStatus): boolean {
  if (from === to) return true
  if (from === 'planejado') return true
  return from === 'ativo' && to === 'encerrado'
}

// ── A turma ─────────────────────────────────────────────────────────────────────────────────

export const SCHOOL_CLASS_SHIFTS = ['manha', 'tarde', 'integral', 'noite'] as const
export type SchoolClassShift = (typeof SCHOOL_CLASS_SHIFTS)[number]

export const SCHOOL_CLASS_SHIFT_LABELS: Readonly<Record<SchoolClassShift, string>> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  integral: 'Integral',
  noite: 'Noite',
}

export function isSchoolClassShift(value: unknown): value is SchoolClassShift {
  return includes(SCHOOL_CLASS_SHIFTS, value)
}

export const SCHOOL_CLASS_STATUSES = ['ativa', 'encerrada'] as const
export type SchoolClassStatus = (typeof SCHOOL_CLASS_STATUSES)[number]

export const SCHOOL_CLASS_STATUS_LABELS: Readonly<Record<SchoolClassStatus, string>> = {
  ativa: 'Ativa',
  encerrada: 'Encerrada',
}

/** Cabem até 40 alunos por turma (G7). */
export const SCHOOL_CLASS_MAX_STUDENTS = 40

/** O nome da turma ("6º A"): aparado, de 1 a 40 caracteres. */
export function normalizeSchoolClassName(raw: string): string | null {
  return shortText(raw, 1, 40)
}

/** Quem pode dar aula numa turma: professor e coordenação, com o convite aceito na escola. */
export const SCHOOL_CLASS_TEACHER_ROLES = [
  'professor',
  'coordenacao',
] as const satisfies readonly InstitutionStaffRole[]

export function isSchoolClassTeacherRole(value: unknown): boolean {
  return includes(SCHOOL_CLASS_TEACHER_ROLES, value)
}

/**
 * A conversa com o Zappy na turma: desligada, só quando o professor liga durante a aula, ou livre.
 * A faixa da turma decide (decisão de 07/12/2026, pelo Guia de Perfis Pedagógicos); na faixa
 * Visionário, a escola escolhe por turma.
 */
export const SCHOOL_ZAPPY_RULES = ['desligado', 'em_aula', 'livre'] as const
export type SchoolZappyRule = (typeof SCHOOL_ZAPPY_RULES)[number]

export const SCHOOL_ZAPPY_RULE_LABELS: Readonly<Record<SchoolZappyRule, string>> = {
  desligado: 'Desligada',
  em_aula: 'Quando o professor liga',
  livre: 'Livre',
}

export function isSchoolZappyRule(value: unknown): value is SchoolZappyRule {
  return includes(SCHOOL_ZAPPY_RULES, value)
}

/**
 * A faixa etária da turma (trilhas por faixa): quem cria a turma escolhe, e ela vale para cada aluno
 * enquanto a turma está vigente, em casa também, mesmo que ele faça aniversário. A faixa Realizador
 * (adultos) não existe em turma.
 */
export const SCHOOL_CLASS_AGE_BANDS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
] as const satisfies readonly AgeBand[]
export type SchoolClassAgeBand = (typeof SCHOOL_CLASS_AGE_BANDS)[number]

export function isSchoolClassAgeBand(value: unknown): value is SchoolClassAgeBand {
  return includes(SCHOOL_CLASS_AGE_BANDS, value)
}

/**
 * As faixas sem conversa com o Zappy na escola: o guia diz que Faísca e Explorador não conversam
 * sozinhos com IA nem usam conversa aberta.
 */
export const SCHOOL_ZAPPY_OFF_BANDS = [
  'faisca',
  'explorador',
] as const satisfies readonly SchoolClassAgeBand[]

/** A faixa em que a escola escolhe a regra do Zappy por turma (o Ensino Médio). */
export const SCHOOL_ZAPPY_CHOSEN_BAND: SchoolClassAgeBand = 'visionario'

/** A regra da faixa Visionário enquanto a escola não escolhe outra. */
export const SCHOOL_ZAPPY_DEFAULT_CHOSEN_RULE: SchoolZappyRule = 'em_aula'

/** A turma desta faixa escolhe a regra do Zappy (só a Visionário). */
export function schoolClassChoosesZappy(band: SchoolClassAgeBand): boolean {
  return band === SCHOOL_ZAPPY_CHOSEN_BAND
}

/**
 * A regra do Zappy que vale na turma, pela faixa dela: Faísca e Explorador, desligada; Construtor,
 * Inventor e Arquiteto, só quando o professor liga durante a aula; Visionário, a escolhida pela
 * turma (sem escolha, a padrão).
 */
export function schoolClassZappyRule(
  band: SchoolClassAgeBand,
  chosen: SchoolZappyRule | null,
): SchoolZappyRule {
  if (includes(SCHOOL_ZAPPY_OFF_BANDS, band)) return 'desligado'
  if (!schoolClassChoosesZappy(band)) return 'em_aula'
  return chosen ?? SCHOOL_ZAPPY_DEFAULT_CHOSEN_RULE
}

// ── O contrato ──────────────────────────────────────────────────────────────────────────────

export const SCHOOL_CONTRACT_STATUSES = ['rascunho', 'ativo', 'em_aviso', 'encerrado'] as const
export type SchoolContractStatus = (typeof SCHOOL_CONTRACT_STATUSES)[number]

export const SCHOOL_CONTRACT_STATUS_LABELS: Readonly<Record<SchoolContractStatus, string>> = {
  rascunho: 'Rascunho',
  ativo: 'Em vigor',
  em_aviso: 'Em aviso para sair',
  encerrado: 'Encerrado',
}

/** O contrato em vigor (no máximo um por escola: único parcial no banco). */
export const SCHOOL_CONTRACT_IN_FORCE_STATUSES = [
  'ativo',
  'em_aviso',
] as const satisfies readonly SchoolContractStatus[]

export function isSchoolContractInForce(status: SchoolContractStatus): boolean {
  return includes(SCHOOL_CONTRACT_IN_FORCE_STATUSES, status)
}

/** O aviso para sair: o contrato termina 90 dias depois do aviso. */
export const SCHOOL_CONTRACT_NOTICE_DAYS = 90

/**
 * O último dia do contrato depois do aviso dado em `noticeOn` (`AAAA-MM-DD`): 90 dias depois. Com
 * o contrato, o aviso nunca estica o fim já combinado (fica o que vier antes) e o fim nunca fica
 * antes do começo.
 */
export function schoolContractEndAfterNotice(
  noticeOn: string,
  contract?: { startsOn: string; endsOn: string | null },
): string {
  let endsOn = addSchoolDays(noticeOn, SCHOOL_CONTRACT_NOTICE_DAYS)
  if (contract?.endsOn && contract.endsOn < endsOn) endsOn = contract.endsOn
  if (contract && endsOn < contract.startsOn) endsOn = contract.startsOn
  return endsOn
}

/**
 * Os módulos que a escola contrata à parte, com as turmas cobertas: a Biblioteca Escolar e as
 * Oficinas (proposta Família, oficinas da escola: módulo do contrato, com o preço do contrato).
 */
export const SCHOOL_MODULES = ['biblioteca_escolar', 'oficinas'] as const
export type SchoolModule = (typeof SCHOOL_MODULES)[number]

export const SCHOOL_MODULE_LABELS: Readonly<Record<SchoolModule, string>> = {
  biblioteca_escolar: 'Biblioteca Escolar',
  oficinas: 'Oficinas',
}

/**
 * Como a escola conduz as oficinas (proposta técnica 08): presencial (até 40, sem mídia), grupo guiado
 * online (até 8) e sala de aula online (até 40, palco único da professora).
 */
export const SCHOOL_WORKSHOP_FORMATS = ['onsite', 'guided_group', 'classroom'] as const
export type SchoolWorkshopFormat = (typeof SCHOOL_WORKSHOP_FORMATS)[number]
export const SCHOOL_WORKSHOP_FORMAT_LABELS: Readonly<Record<SchoolWorkshopFormat, string>> = {
  onsite: 'Presencial',
  guided_group: 'Grupo guiado online',
  classroom: 'Sala de aula online',
}
/** O teto de alunos por encontro em cada formato. */
export const SCHOOL_WORKSHOP_FORMAT_MAX_STUDENTS: Readonly<Record<SchoolWorkshopFormat, number>> = {
  onsite: 40,
  guided_group: 8,
  classroom: 40,
}
export const SCHOOL_WORKSHOP_MAX_EDUCATORS = 4
export const SCHOOL_WORKSHOP_MAX_ROOMS = 1

/**
 * Os limites do módulo Oficinas no contrato: quantas pessoas da escola conduzem (monitores incluídos,
 * até 4 por unidade), quantas salas ao mesmo tempo (1), quais formatos e quantos alunos por encontro.
 * O módulo não empresta licença: cada aluno precisa da própria vaga ativa. `endsOn` encerra o módulo
 * antes do contrato (ausente = vale enquanto o contrato valer).
 */
export interface SchoolWorkshopLimits {
  educatorsPerUnit: number
  simultaneousRooms: number
  formats: SchoolWorkshopFormat[]
  studentsPerEncounter: number
  endsOn: string | null
}

/** O motivo da recusa dos limites das oficinas, ou `null`. */
export function schoolWorkshopLimitsIssue(
  value: unknown,
  contract?: { startsOn: string; endsOn: string | null },
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return 'Informe os limites das oficinas.'
  const limits = value as Record<string, unknown>
  const known = [
    'educatorsPerUnit',
    'simultaneousRooms',
    'formats',
    'studentsPerEncounter',
    'endsOn',
  ]
  if (Object.keys(limits).some((key) => !known.includes(key)))
    return 'Informe só os limites das oficinas.'
  const whole = (n: unknown, min: number, max: number) =>
    typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
  if (!whole(limits.educatorsPerUnit, 1, SCHOOL_WORKSHOP_MAX_EDUCATORS))
    return `As oficinas têm de 1 a ${SCHOOL_WORKSHOP_MAX_EDUCATORS} educadores por unidade, monitores incluídos.`
  if (!whole(limits.simultaneousRooms, 1, SCHOOL_WORKSHOP_MAX_ROOMS))
    return 'Por enquanto, as oficinas têm uma sala por vez.'
  const formats = limits.formats
  if (
    !Array.isArray(formats) ||
    formats.length === 0 ||
    new Set(formats).size !== formats.length ||
    formats.some((format) => !includes(SCHOOL_WORKSHOP_FORMATS, format))
  )
    return 'Escolha ao menos um formato de oficina.'
  const ceiling = Math.max(
    ...(formats as SchoolWorkshopFormat[]).map((f) => SCHOOL_WORKSHOP_FORMAT_MAX_STUDENTS[f]),
  )
  if (!whole(limits.studentsPerEncounter, 1, ceiling))
    return `Os formatos escolhidos recebem até ${ceiling} alunos por encontro.`
  const endsOn = limits.endsOn
  if (endsOn !== null && endsOn !== undefined) {
    if (typeof endsOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn))
      return 'Confira a data de fim das oficinas.'
    if (contract && (endsOn < contract.startsOn || (contract.endsOn && endsOn > contract.endsOn)))
      return 'O fim das oficinas fica dentro do contrato.'
  }
  return null
}

/** Os limites como ficam guardados (o fim ausente vira `null`). */
export function schoolWorkshopLimitsOf(limits: SchoolWorkshopLimits): SchoolWorkshopLimits {
  return {
    educatorsPerUnit: limits.educatorsPerUnit,
    simultaneousRooms: limits.simultaneousRooms,
    formats: SCHOOL_WORKSHOP_FORMATS.filter((format) => limits.formats.includes(format)),
    studentsPerEncounter: limits.studentsPerEncounter,
    endsOn: limits.endsOn ?? null,
  }
}

/** O alcance de um formato para estes limites: o teto do formato e o do contrato. */
export function schoolWorkshopStudentsFor(
  limits: SchoolWorkshopLimits,
  format: SchoolWorkshopFormat,
): number {
  if (!limits.formats.includes(format)) return 0
  return Math.min(limits.studentsPerEncounter, SCHOOL_WORKSHOP_FORMAT_MAX_STUDENTS[format])
}

export function isSchoolModule(value: unknown): value is SchoolModule {
  return includes(SCHOOL_MODULES, value)
}

// ── As cobranças ────────────────────────────────────────────────────────────────────────────

export const SCHOOL_CHARGE_KINDS = ['mensal', 'implantacao'] as const
export type SchoolChargeKind = (typeof SCHOOL_CHARGE_KINDS)[number]

export const SCHOOL_CHARGE_KIND_LABELS: Readonly<Record<SchoolChargeKind, string>> = {
  mensal: 'Mensalidade',
  implantacao: 'Implantação',
}

export function isSchoolChargeKind(value: unknown): value is SchoolChargeKind {
  return includes(SCHOOL_CHARGE_KINDS, value)
}

export const SCHOOL_CHARGE_STATUSES = ['aberta', 'paga', 'cancelada'] as const
export type SchoolChargeStatus = (typeof SCHOOL_CHARGE_STATUSES)[number]

export const SCHOOL_CHARGE_STATUS_LABELS: Readonly<Record<SchoolChargeStatus, string>> = {
  aberta: 'Em aberto',
  paga: 'Paga',
  cancelada: 'Cancelada',
}

/** O dia de vencimento quando a equipe não diz outro ("Próxima cobrança em 10 de março"). */
export const SCHOOL_CHARGE_DUE_DAY = 10
/** O texto do Pix copia e cola (o código EMV tem bem menos que isso). */
export const SCHOOL_PIX_TEXT_MAX = 1000
/** A chave do arquivo da nota fiscal no armazenamento (o envio do arquivo é do Admin). */
export const SCHOOL_INVOICE_KEY_MAX = 300
/** A nota fiscal é um PDF: a chave do arquivo termina em `.pdf` (G, revisão de 05/12/2026). */
export const SCHOOL_INVOICE_EXTENSION = '.pdf'

const INVOICE_KEY = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/

/**
 * Por que a chave do arquivo da nota não vale (a frase da regra), ou `null` quando vale: até 300
 * caracteres de letras, números, `.`, `_`, `/` e `-`, começando por letra ou número, sem `..` e
 * terminando em `.pdf`. O Admin confere antes de mandar e o serviço confere de novo ao gravar; a
 * chave já gravada não é conferida de novo.
 */
export function schoolInvoiceKeyRefusal(key: string): string | null {
  if (key.length > SCHOOL_INVOICE_KEY_MAX || !INVOICE_KEY.test(key) || key.includes('..'))
    return 'A chave do arquivo da nota não vale.'
  if (!key.toLowerCase().endsWith(SCHOOL_INVOICE_EXTENSION))
    return 'A nota fiscal precisa ser um arquivo PDF.'
  return null
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** O mês da cobrança, `AAAA-MM`. */
export function isSchoolMonth(value: unknown): value is string {
  return typeof value === 'string' && MONTH.test(value)
}

/**
 * O vencimento padrão da cobrança do mês: o dia 10 (`AAAA-MM-10`) ou, se ele já passou, hoje
 * (`today`, o dia de São Paulo). A cobrança nunca nasce vencida.
 */
export function schoolChargeDefaultDueOn(month: string, today: string): string {
  const dueDay = `${month}-${String(SCHOOL_CHARGE_DUE_DAY).padStart(2, '0')}`
  return today > dueDay ? today : dueDay
}

// ── A implantação ───────────────────────────────────────────────────────────────────────────

export const SCHOOL_IMPLANTATION_STEP_KINDS = ['passo', 'encontro'] as const
export type SchoolImplantationStepKind = (typeof SCHOOL_IMPLANTATION_STEP_KINDS)[number]

export const SCHOOL_IMPLANTATION_STEP_KIND_LABELS: Readonly<
  Record<SchoolImplantationStepKind, string>
> = {
  passo: 'Passo',
  encontro: 'Encontro',
}

export function isSchoolImplantationStepKind(value: unknown): value is SchoolImplantationStepKind {
  return includes(SCHOOL_IMPLANTATION_STEP_KINDS, value)
}

/** O título do passo ("Criar as turmas"): aparado, de 2 a 120 caracteres. */
export function normalizeSchoolStepTitle(raw: string): string | null {
  return shortText(raw, 2, 120)
}

/** A linha de explicação do passo tem até 300 caracteres. */
export const SCHOOL_STEP_DETAIL_MAX = 300

/** A linha de explicação do passo, aparada e com os espaços juntados (vazia vira `null`). */
export function normalizeSchoolStepDetail(raw: string): string | null {
  return raw.replace(/\s+/g, ' ').trim() || null
}

// ── As vistas ───────────────────────────────────────────────────────────────────────────────

export interface SchoolYearView {
  id: string
  label: string
  startsOn: string
  endsOn: string
  status: SchoolYearStatus
  createdAt: string
  updatedAt: string
}

/** Quem dá aula na turma. `active: false` quando a pessoa saiu da equipe (a linha fica). */
export interface SchoolClassTeacherView {
  userId: string
  /** O nome do aceite do convite (retrato daquele momento), ou `null`. */
  name: string | null
  /** O papel do convite aceito; `null` quando a pessoa não está mais na equipe. */
  role: InstitutionStaffRole | null
  active: boolean
}

export interface SchoolClassView {
  id: string
  schoolYearId: string
  name: string
  grade: InstitutionGrade
  shift: SchoolClassShift
  /** Até quantos alunos cabem (de 1 a 40). */
  capacity: number
  status: SchoolClassStatus
  /** A regra escolhida pela turma (só no médio; até o 9º, `null`). */
  zappyRule: SchoolZappyRule | null
  /** A regra que vale (`schoolClassZappyRule`). */
  zappy: SchoolZappyRule
  /** A faixa etária escolhida para a turma (vale para os alunos enquanto a turma está vigente). */
  ageBand: SchoolClassAgeBand
  /** O ranking da turma aparece nos tablets (a família que desligou o ranking continua fora). */
  rankingEnabled: boolean
  teachers: SchoolClassTeacherView[]
  /** Alunos na turma: as matrículas abertas (solicitadas e ativas), as que contam no limite. */
  students: number
  /** A turma está coberta pela Biblioteca Escolar do contrato em vigor. */
  libraryCovered: boolean
  endedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface SchoolContractModuleView {
  module: SchoolModule
  allClasses: boolean
  /** As turmas cobertas, quando não são todas. */
  classIds: string[]
  /** Só no módulo Oficinas: os limites contratados. */
  workshopLimits?: SchoolWorkshopLimits | null
}

/** O contrato como a equipe do Sistema Zero o lê (Admin). */
export interface SchoolContractView {
  id: string
  status: SchoolContractStatus
  seats: number
  maxTeachers: number
  /** As faixas congeladas no contrato (o preço não muda quando as faixas do dia mudam). */
  priceBands: SchoolPriceBand[]
  /** O preço do mês com as vagas e as faixas do contrato. */
  monthly: SchoolMonthlyPrice
  implantationCents: number
  startsOn: string
  endsOn: string | null
  noticeOn: string | null
  modules: SchoolContractModuleView[]
  createdBy: string
  createdAt: string
  updatedAt: string
}

/** O contrato como a gestão da escola o lê (G5): com as vagas usadas e os professores. */
export interface SchoolContractSummaryView {
  id: string
  status: SchoolContractStatus
  seats: number
  /** As matrículas ativas nas turmas (a vaga é de um aluno com matrícula ativa). */
  seatsUsed: number
  /** As matrículas solicitadas (já estão na turma e esperam o acesso; contam no que ainda cabe). */
  seatsReserved: number
  /** O que ainda cabe para matrícula nova: as vagas menos as ativas e as solicitadas. */
  seatsFree: number
  maxTeachers: number
  /** Professores com o convite aceito. */
  teachersActive: number
  /** Convites de professor enviados e ainda não aceitos (também os vencidos não cancelados). */
  teachersInvited: number
  /** Quantos professores ainda cabem no plano. */
  teachersFree: number
  priceBands: SchoolPriceBand[]
  monthly: SchoolMonthlyPrice
  implantationCents: number
  startsOn: string
  endsOn: string | null
  noticeOn: string | null
  noticeDays: number
  modules: SchoolContractModuleView[]
}

/** A cobrança como a equipe a lê (Admin): com a chave do arquivo da nota. */
export interface SchoolChargeView {
  id: string
  contractId: string
  kind: SchoolChargeKind
  month: string
  /** As vagas cobradas (só na mensalidade). */
  seats: number | null
  amountCents: number
  dueOn: string
  status: SchoolChargeStatus
  pixText: string | null
  invoiceStorageKey: string | null
  paidAt: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

/**
 * A cobrança como a gestão da escola a lê (G5). O texto do Pix só enquanto está em aberto; a nota
 * só diz se existe (o arquivo sai por um link do app, nunca pela chave).
 */
export interface SchoolChargeSpaceView {
  id: string
  kind: SchoolChargeKind
  month: string
  seats: number | null
  amountCents: number
  dueOn: string
  status: SchoolChargeStatus
  pixText: string | null
  invoiceAvailable: boolean
  paidAt: string | null
}

export interface SchoolImplantationStepView {
  id: string
  contractId: string
  kind: SchoolImplantationStepKind
  title: string
  detail: string | null
  scheduledAt: string | null
  doneAt: string | null
  sort: number
}

export interface SchoolImplantationView {
  steps: SchoolImplantationStepView[]
  done: number
  total: number
}

/** A visão da unidade para quem trabalha nela (G3, cabeçalho do app). */
export interface SchoolUnitView {
  institution: {
    id: string
    name: string
    unitName: string | null
    status: InstitutionStatus
  }
  /** O papel de quem lê (o de maior alcance do vínculo). */
  role: InstitutionStaffRole
  activeYear: SchoolYearView | null
  /** Vagas do contrato em vigor (gestão e coordenação; o professor recebe `null`). */
  seats: SchoolSeatsView | null
  /** Professores no plano (gestão e coordenação; o professor recebe `null`). */
  teachers: { active: number; invited: number; max: number } | null
}

/**
 * A turma de quem dá aula nela (P1 Minhas turmas e P2 A turma). A3: a vista inteira da turma (a
 * regra do Zappy, a Biblioteca Escolar e quem dá aula junto), mais o nome do ano letivo.
 */
export interface SchoolTeacherClassView extends SchoolClassView {
  schoolYearLabel: string
}

/**
 * A turma como a equipe do Sistema Zero a lê no Admin (G): o nome e o ano para escolher as turmas
 * que a Biblioteca Escolar cobre e mostrar quantos alunos ela alcança.
 */
export interface SchoolAdminClassView {
  id: string
  schoolYearId: string
  schoolYearLabel: string
  schoolYearStatus: SchoolYearStatus
  name: string
  grade: InstitutionGrade
  status: SchoolClassStatus
  /** Alunos na turma: as matrículas abertas (solicitadas e ativas). */
  students: number
}

/** O bloco da escola na página da instituição no Admin. */
export interface SchoolAdminView {
  unitName: string | null
  contracts: SchoolContractView[]
  charges: SchoolChargeView[]
  steps: SchoolImplantationStepView[]
  seatsUsed: number
  teachers: { active: number; invited: number }
  /** As turmas da escola, do ano letivo mais novo para o mais antigo e por nome (G). */
  classes: SchoolAdminClassView[]
}

/**
 * O resumo de uma escola na lista da equipe no Admin (G, revisão de 05/12/2026). O serviço calcula
 * para a lista inteira de uma vez, sem a lista ler o bloco de cada escola.
 */
export interface SchoolAdminSummaryView {
  /**
   * A situação do contrato que a página da escola mostra: o em vigor; sem ele, o rascunho mais
   * novo; sem rascunho, o mais novo. `null` sem contrato.
   */
  contractStatus: SchoolContractStatus | null
  /** As vagas do contrato em vigor (`null` sem contrato em vigor). */
  seats: number | null
  /** As matrículas ativas nas turmas. */
  seatsUsed: number
  openCharges: number
  openChargesCents: number
  /** As em aberto com o vencimento antes de hoje (o dia de São Paulo). */
  overdueCharges: number
}
