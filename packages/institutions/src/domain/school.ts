import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import {
  allowedSchoolClassAgeBands,
  INSTITUTION_GRADE_LABELS,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionStaffRole,
  type InstitutionStatus,
  type SchoolAdminClassView,
  type SchoolChargeKind,
  type SchoolChargeSpaceView,
  type SchoolChargeStatus,
  type SchoolChargeView,
  type SchoolClassAgeBand,
  type SchoolClassShift,
  type SchoolClassStatus,
  type SchoolClassTeacherView,
  type SchoolClassView,
  type SchoolContractModuleView,
  type SchoolContractStatus,
  type SchoolContractView,
  type SchoolEducatorDelegationInput,
  type SchoolEducatorLabel,
  type SchoolImplantationStepKind,
  type SchoolImplantationStepView,
  type SchoolModule,
  type SchoolStaffRole,
  type SchoolWorkshopAction,
  type SchoolWorkshopEncounter,
  type SchoolWorkshopFormat,
  type SchoolWorkshopLimits,
  type SchoolWorkshopMaterialization,
  type SchoolWorkshopOfferingStatus,
  type SchoolWorkshopScheduleStatus,
  type SchoolYearStatus,
  type SchoolYearView,
  type SchoolZappyRule,
  schoolClassZappyRule,
  suggestedSchoolClassAgeBand,
} from '@sistemazero/core/institutions'
import { type SchoolPriceBand, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'
import type { SchoolStudentsTx } from './school-students'

// Sistema Zero Escola, lote E2 (04/12/2026): a unidade, o ano letivo, as turmas e quem dá aula
// nelas, o contrato com as vagas e as faixas congeladas, as bibliotecas, as cobranças e a
// implantação. O vocabulário e as vistas moram em `@sistemazero/core/institutions` (`school.ts`).

// ── Erros ───────────────────────────────────────────────────────────────────────────────────

/** 400 `SCHOOL_INVALID`: o pedido não cabe na regra (a frase vai na resposta). */
export class SchoolInvalidError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SchoolInvalidError'
  }
}

/**
 * 400 `SCHOOL_CLASS_AGE_BAND_TOO_HIGH` (o código mora no Core): a faixa escolhida passa de uma acima
 * da sugerida pelo ano escolar da turma (decisão de 07/12/2026, proteção do menor). A frase diz até
 * onde a faixa vai naquele ano.
 */
export class SchoolClassAgeBandTooHighError extends Error {
  constructor(readonly grade: InstitutionGrade) {
    const allowed = allowedSchoolClassAgeBands(grade)
    const top = allowed[allowed.length - 1] ?? suggestedSchoolClassAgeBand(grade)
    const name = (band: SchoolClassAgeBand) => AGE_BAND_DEFINITIONS[band].defaultName
    super(
      `Neste ano escolar (${INSTITUTION_GRADE_LABELS[grade]}), a faixa da turma vai até ${name(top)}: no máximo uma acima da sugerida (${name(suggestedSchoolClassAgeBand(grade))}).`,
    )
    this.name = 'SchoolClassAgeBandTooHighError'
  }
}

/** 404 `SCHOOL_NOT_FOUND`: o item não existe nesta escola (o de outra escola é invisível). */
export class SchoolNotFoundError extends Error {
  constructor(message = 'Não encontramos este item nesta escola.') {
    super(message)
    this.name = 'SchoolNotFoundError'
  }
}

/** 409 `SCHOOL_CONFLICT`: a mudança não cabe na situação de agora, ou já existe igual. */
export class SchoolConflictError extends Error {
  /**
   * O único do banco que recusou, quando a frase veio de uma violação de único (`withConflicts`).
   * Quem precisa reler depois da corrida confere por ele (E4: `assignments_request_uq`).
   */
  readonly constraint: string | null

  constructor(message: string, constraint: string | null = null) {
    super(message)
    this.name = 'SchoolConflictError'
    this.constraint = constraint
  }
}

/** 409 `TEACHER_LIMIT`: o plano da escola já tem todos os professores que cabem. */
export class TeacherLimitError extends Error {
  constructor(readonly max: number) {
    super(
      `O plano desta escola tem até ${max} ${max === 1 ? 'professor' : 'professores'}. Para chamar outro, cancele um convite ou tire alguém da equipe.`,
    )
    this.name = 'TeacherLimitError'
  }
}

/** 409 `INSTITUTION_UNAVAILABLE`: escola pausada ou encerrada lê, mas não muda as turmas. */
export class SchoolUnavailableError extends Error {
  constructor() {
    super('Esta escola não está em uso agora. Dá para ver, mas não mudar as turmas.')
    this.name = 'SchoolUnavailableError'
  }
}

export const SCHOOL_FORBIDDEN_MESSAGES = {
  notAllowed: 'Esta parte é da equipe da escola.',
  supportWrite: 'A sessão de suporte não muda as turmas da escola.',
  management: 'Esta parte é da gestão da escola.',
  organize: 'Esta parte é da gestão e da coordenação da escola.',
  leftTeam: 'Você não faz mais parte da equipe desta escola.',
  linkUpstream: 'Não foi possível conferir o seu acesso agora. Tente de novo em instantes.',
} as const

// ── Quem age ────────────────────────────────────────────────────────────────────────────────

/**
 * Quem trabalha na escola, pelos vínculos de escola do cabeçalho. `roles` traz TODOS os papéis desta
 * escola, do maior alcance para o menor (nunca vazio): o que vale é o mais alto que ainda tem o
 * convite aceito no banco (conferido a cada pedido).
 */
export interface SchoolActor {
  userId: string
  name: string | null
  roles: readonly SchoolStaffRole[]
}

/**
 * O que o espaço confere no banco a cada pedido: o convite aceito da pessoa. Vale o primeiro papel
 * de `roles` (a ordem de preferência) que ainda tem o convite aceito.
 */
export interface SchoolMemberRef {
  userId: string
  roles: readonly SchoolStaffRole[]
}

/** A trava da linha lida para decidir uma escrita, até o fim da transação. */
export type SchoolRowLock = 'update' | 'share'

// ── Registros ───────────────────────────────────────────────────────────────────────────────

export interface SchoolInstitution {
  id: string
  kind: InstitutionKind
  name: string
  unitName: string | null
  status: InstitutionStatus
}

/** Uma pessoa da equipe com o convite aceito: o nome do aceite e os papéis. */
export interface SchoolStaffPerson {
  userId: string
  name: string | null
  roles: InstitutionStaffRole[]
}

export interface SchoolYearRecord {
  id: string
  label: string
  startsOn: string
  endsOn: string
  status: SchoolYearStatus
  createdAt: string
  updatedAt: string
}

export interface SchoolClassRecord {
  id: string
  schoolYearId: string
  name: string
  grade: InstitutionGrade
  shift: SchoolClassShift
  capacity: number
  zappyRule: SchoolZappyRule | null
  /** Trilhas por faixa: a faixa etária da turma. */
  ageBand: SchoolClassAgeBand
  /** O ranking da turma aparece nos tablets. */
  rankingEnabled: boolean
  /**
   * Multiplayer na escola: o combinado "Os alunos jogam juntos online" (desligado quando a turma
   * nasce). Não sai na vista da turma: as telas leem pela aba "Salas de jogo".
   */
  multiplayerEnabled: boolean
  status: SchoolClassStatus
  endedAt: string | null
  createdAt: string
  updatedAt: string
  /** Quem dá aula (as linhas de `class_teachers`, também de quem saiu da equipe). */
  teacherIds: string[]
}

export interface ContractModuleRecord {
  module: SchoolModule
  allClasses: boolean
  classIds: string[]
  /** Só no módulo Oficinas. */
  workshopLimits?: SchoolWorkshopLimits | null
}

export interface ContractRecord {
  id: string
  institutionId: string
  status: SchoolContractStatus
  seats: number
  maxTeachers: number
  priceBands: SchoolPriceBand[]
  implantationCents: number
  startsOn: string
  endsOn: string | null
  noticeOn: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
  modules: ContractModuleRecord[]
}

export interface ChargeRecord {
  id: string
  institutionId: string
  contractId: string
  kind: SchoolChargeKind
  month: string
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

export interface ImplantationStepRecord {
  id: string
  institutionId: string
  contractId: string
  kind: SchoolImplantationStepKind
  title: string
  detail: string | null
  scheduledAt: string | null
  doneAt: string | null
  sort: number
  createdAt: string
  updatedAt: string
}

/** Professores no plano: convites aceitos e convites enviados ainda não aceitos. */
export interface SchoolTeacherCounts {
  active: number
  invited: number
}

/**
 * G (revisão): os números de uma escola para a lista da equipe no Admin, lidos de uma vez para
 * várias escolas. O serviço decide o que a lista mostra (as vagas só do contrato em vigor).
 */
export interface SchoolSummaryRecord {
  institutionId: string
  /**
   * O contrato que a página da escola mostra: o em vigor; sem ele, o rascunho mais novo; sem
   * rascunho, o mais novo.
   */
  contract: { status: SchoolContractStatus; seats: number } | null
  /** As matrículas ativas nas turmas. */
  seatsUsed: number
  openCharges: number
  openChargesCents: number
  /** As em aberto com o vencimento antes de `today`. */
  overdueCharges: number
}

// ── Entradas ────────────────────────────────────────────────────────────────────────────────

export interface NewSchoolYear {
  label: string
  startsOn: string
  endsOn: string
  status: SchoolYearStatus
}

export interface SchoolYearPatch {
  label?: string
  startsOn?: string
  endsOn?: string
  status?: SchoolYearStatus
}

export interface NewSchoolClass {
  schoolYearId: string
  name: string
  grade: InstitutionGrade
  shift: SchoolClassShift
  capacity: number
  zappyRule: SchoolZappyRule | null
  ageBand: SchoolClassAgeBand
  rankingEnabled: boolean
}

export interface SchoolClassPatch {
  name?: string
  shift?: SchoolClassShift
  capacity?: number
  zappyRule?: SchoolZappyRule | null
  ageBand?: SchoolClassAgeBand
  rankingEnabled?: boolean
  multiplayerEnabled?: boolean
}

export interface NewContract {
  institutionId: string
  seats: number
  maxTeachers: number
  priceBands: SchoolPriceBand[]
  implantationCents: number
  startsOn: string
  endsOn: string | null
  createdBy: string
}

export interface ContractChange {
  status?: SchoolContractStatus
  seats?: number
  maxTeachers?: number
  priceBands?: SchoolPriceBand[]
  implantationCents?: number
  startsOn?: string
  endsOn?: string | null
  noticeOn?: string | null
}

/** O que a mudança do contrato confere dentro da transação (a regra é do serviço). */
export interface SchoolCounts {
  /** Convites de professor enviados ou aceitos (não cancelados nem retirados). */
  professors: number
  /** As matrículas ativas nas turmas (E3), contadas com a trava das vagas da escola. */
  seatsUsed: number
  /**
   * As matrículas solicitadas (guardam o lugar), contadas na mesma trava: as vagas do contrato nunca
   * ficam abaixo das ativas mais as solicitadas (revisão da E3).
   */
  seatsReserved: number
}

/**
 * O que a mudança do contrato decide com a linha TRAVADA (`select ... for update`) e relida na
 * mesma transação: a regra é do serviço, os valores são os de agora. `counts` conta os professores
 * e as vagas usadas com a trava dos professores e, depois, a das vagas da escola (E3). Devolve a
 * mudança, ou lança e nada muda.
 */
export type ContractPlan = (
  current: ContractRecord,
  counts: () => Promise<SchoolCounts>,
) => ContractChange | Promise<ContractChange>

export interface NewCharge {
  institutionId: string
  contractId: string
  kind: SchoolChargeKind
  month: string
  seats: number | null
  amountCents: number
  dueOn: string
  pixText: string | null
  createdBy: string
}

export interface ChargeChange {
  status?: SchoolChargeStatus
  pixText?: string | null
  invoiceStorageKey?: string | null
  dueOn?: string
  paidAt?: Date | null
}

export interface NewImplantationStep {
  institutionId: string
  contractId: string
  kind: SchoolImplantationStepKind
  title: string
  detail: string | null
  scheduledAt: Date | null
  sort: number
}

export interface ImplantationStepChange {
  kind?: SchoolImplantationStepKind
  title?: string
  detail?: string | null
  scheduledAt?: Date | null
  doneAt?: Date | null
  sort?: number
}

// ── Portas ──────────────────────────────────────────────────────────────────────────────────

/**
 * A porta da equipe do Sistema Zero (Admin, papel `institutions_staff`). ⚠️ Toda consulta filtra
 * pela instituição pedida (o papel da equipe vê todas). As violações de único viram
 * `SchoolConflictError` com a frase.
 */
export interface SchoolStaffRepository {
  institution(institutionId: string): Promise<SchoolInstitution | null>
  contracts(institutionId: string): Promise<ContractRecord[]>
  contract(institutionId: string, contractId: string): Promise<ContractRecord | null>
  charges(institutionId: string): Promise<ChargeRecord[]>
  charge(institutionId: string, chargeId: string): Promise<ChargeRecord | null>
  steps(institutionId: string): Promise<ImplantationStepRecord[]>
  teacherCounts(institutionId: string): Promise<SchoolTeacherCounts>
  /** As matrículas ativas nas turmas (a vaga do contrato é de um aluno com matrícula ativa). */
  seatsUsed(institutionId: string): Promise<number>
  /**
   * Revisão da E3: descarta as prévias da planilha de TODAS as escolas criadas antes de `before`,
   * tirando os dados dos alunos das linhas (o ciclo chama; o espaço faz o mesmo na escola dele a
   * cada pedido da planilha). Devolve quantas descartou.
   */
  expireImportPreviews(before: Date): Promise<number>
  /** Os ids das turmas da escola (as bibliotecas só cobrem turmas dela). */
  classIds(institutionId: string): Promise<string[]>
  /**
   * G (Admin): as turmas da escola com o ano letivo e os alunos (matrículas abertas), do ano mais
   * novo para o mais antigo e por nome. A equipe escolhe nelas as turmas da Biblioteca Escolar.
   */
  classSummaries(institutionId: string): Promise<SchoolAdminClassView[]>
  /**
   * G (revisão): os números de cada escola pedida para a lista do Admin, em leituras de conjunto
   * (uma por tabela, nunca uma por escola). Uma linha por escola pedida, também a que não tem nada;
   * `today` (`AAAA-MM-DD`) separa as vencidas.
   */
  summaries(institutionIds: readonly string[], today: string): Promise<SchoolSummaryRecord[]>
  createContract(input: NewContract): Promise<ContractRecord>
  /**
   * Trava e relê a linha do contrato; se a situação ainda é uma das esperadas, `plan` decide a
   * mudança com os valores de agora e ela é gravada na mesma transação (`null` quando não achou ou a
   * situação mudou). Duas mudanças do mesmo contrato passam uma de cada vez.
   */
  changeContract(
    institutionId: string,
    contractId: string,
    expected: readonly SchoolContractStatus[],
    plan: ContractPlan,
  ): Promise<ContractRecord | null>
  /**
   * Apaga o contrato em rascunho (as bibliotecas e os passos dele vão junto, pela FK em cascata).
   * `false` quando não achou, quando já não é rascunho ou quando tem cobrança.
   */
  discardContract(institutionId: string, contractId: string): Promise<boolean>
  /** Troca as bibliotecas do contrato pelas pedidas (`null` quando o contrato não existe). */
  setModules(
    institutionId: string,
    contractId: string,
    modules: readonly ContractModuleRecord[],
  ): Promise<ContractModuleRecord[] | null>
  createCharge(input: NewCharge): Promise<ChargeRecord>
  changeCharge(
    institutionId: string,
    chargeId: string,
    expected: readonly SchoolChargeStatus[],
    change: ChargeChange,
  ): Promise<ChargeRecord | null>
  createStep(input: NewImplantationStep): Promise<ImplantationStepRecord>
  changeStep(
    institutionId: string,
    stepId: string,
    change: ImplantationStepChange,
  ): Promise<ImplantationStepRecord | null>
  deleteStep(institutionId: string, stepId: string): Promise<boolean>
}

/**
 * O que o espaço da escola lê e grava dentro de UMA transação (`withInstitution`). ⚠️ Sem filtro
 * por `institution_id`: quem filtra é a política de linha. Os filtros por pessoa e papel são de
 * AUTORIZAÇÃO. E3: o aluno, a matrícula na turma e a planilha (`SchoolStudentsTx`) na mesma
 * transação.
 */
/** Oficinas da escola E-2: a delegação de educador gravada (régua no Core). */
export interface EducatorDelegationRecord {
  id: string
  userId: string
  label: SchoolEducatorLabel
  actions: SchoolWorkshopAction[]
  allClasses: boolean
  classIds: string[]
  formats: SchoolWorkshopFormat[]
  startsOn: string
  endsOn: string | null
  createdBy: string
  createdAt: string
  revokedAt: string | null
  revokedBy: string | null
}

export type NewEducatorDelegation = SchoolEducatorDelegationInput & { createdBy: string }

/** Oficinas da escola E-3: a oferta gravada (régua no Core). */
export interface WorkshopOfferingRecord {
  id: string
  courseId: string
  courseTitle: string
  format: SchoolWorkshopFormat
  title: string
  logistics: string
  lessons: { id: string; title: string }[]
  version: number
  status: SchoolWorkshopOfferingStatus
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface NewWorkshopOffering {
  courseId: string
  courseTitle: string
  format: SchoolWorkshopFormat
  title: string
  logistics: string
  lessons: { id: string; title: string }[]
  createdBy: string
}

/** Oficinas da escola E-4: a agenda gravada (régua no Core). */
export interface WorkshopScheduleRecord {
  id: string
  offeringId: string
  offeringVersion: number
  offeringTitle: string
  format: SchoolWorkshopFormat
  classId: string
  conductorUserIds: string[]
  encounters: SchoolWorkshopEncounter[]
  status: SchoolWorkshopScheduleStatus
  version: number
  previousId: string | null
  replacedById: string | null
  createdBy: string
  createdAt: string
  cancelledAt: string | null
  materialization: SchoolWorkshopMaterialization | null
  /** E-8: dias de gravação pedidos; `null` = não grava. */
  recordingRetentionDays: number | null
}

export type NewWorkshopSchedule = Omit<
  WorkshopScheduleRecord,
  'id' | 'status' | 'replacedById' | 'createdAt' | 'cancelledAt' | 'materialization'
>

export interface WorkshopOfferingChange {
  format?: SchoolWorkshopFormat
  title?: string
  logistics?: string
  lessons?: { id: string; title: string }[]
  status?: SchoolWorkshopOfferingStatus
  updatedBy: string
}

export interface SchoolTenantTx extends SchoolStudentsTx {
  institution(): Promise<SchoolInstitution | null>
  /** A pessoa com convite aceito nesta escola (`null` quando não está na equipe). */
  staffPerson(userId: string): Promise<SchoolStaffPerson | null>
  staffPeople(userIds: readonly string[]): Promise<SchoolStaffPerson[]>
  contractInForce(): Promise<ContractRecord | null>
  teacherCounts(): Promise<SchoolTeacherCounts>
  charges(): Promise<ChargeRecord[]>
  steps(): Promise<ImplantationStepRecord[]>
  years(): Promise<SchoolYearRecord[]>
  /**
   * O ano letivo. Com `lock`, a linha fica travada até o fim da transação: quem decide pela situação
   * do ano (criar turma, encerrar o ano) passa um de cada vez.
   */
  findYear(yearId: string, lock?: SchoolRowLock): Promise<SchoolYearRecord | null>
  createYear(input: NewSchoolYear): Promise<SchoolYearRecord>
  updateYear(yearId: string, patch: SchoolYearPatch): Promise<SchoolYearRecord | null>
  classes(filter: { schoolYearId?: string }): Promise<SchoolClassRecord[]>
  /** A turma. Com `lock`, a linha fica travada até o fim da transação (como em `findYear`). */
  findClass(classId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord | null>
  createClass(input: NewSchoolClass): Promise<SchoolClassRecord>
  updateClass(classId: string, patch: SchoolClassPatch): Promise<SchoolClassRecord | null>
  /** Encerra a turma ativa (`null` quando não achou ou já estava encerrada). */
  closeClass(classId: string, at: Date): Promise<SchoolClassRecord | null>
  /** Encerra as turmas ativas do ano letivo (o ano foi encerrado). */
  closeClassesOfYear(yearId: string, at: Date): Promise<number>
  /** Trava a contagem de professores da escola até o fim da transação (convites e turmas). */
  lockTeachers(): Promise<void>
  /** Quem dá aula em alguma turma e tem o convite de PROFESSOR aceito (pessoas distintas). */
  teachingProfessors(): Promise<string[]>
  /** Põe quem dá aula (repetir não faz nada). */
  addTeacher(classId: string, userId: string): Promise<void>
  removeTeacher(classId: string, userId: string): Promise<boolean>
  /** As turmas ativas em que a pessoa dá aula, com o nome do ano letivo (anos não encerrados). */
  classesTaughtBy(userId: string): Promise<(SchoolClassRecord & { schoolYearLabel: string })[]>
  /** Alunos por turma: as matrículas abertas (solicitadas e ativas), as que contam no limite. */
  studentsByClass(classIds: readonly string[]): Promise<Map<string, number>>
  /** E-2: as delegações de educador da escola, das mais novas às mais antigas (com as revogadas). */
  delegations(): Promise<EducatorDelegationRecord[]>
  /** Trava as delegações da escola até o fim da transação (o teto de educadores, uma por pessoa). */
  lockDelegations(): Promise<void>
  createDelegation(input: NewEducatorDelegation): Promise<EducatorDelegationRecord>
  /** Revoga a delegação em aberto (`null` quando não achou ou já estava revogada). */
  revokeDelegation(id: string, by: string, at: Date): Promise<EducatorDelegationRecord | null>
  /** E-3: as ofertas das oficinas, das mais novas às mais antigas (com as arquivadas). */
  offerings(): Promise<WorkshopOfferingRecord[]>
  findOffering(id: string): Promise<WorkshopOfferingRecord | null>
  createOffering(input: NewWorkshopOffering): Promise<WorkshopOfferingRecord>
  /**
   * Muda a oferta na versão que a pessoa viu e sobe a versão (`null` quando não achou ou a versão
   * já mudou).
   */
  updateOffering(
    id: string,
    version: number,
    change: WorkshopOfferingChange,
  ): Promise<WorkshopOfferingRecord | null>
  /** E-4: trava a agenda da escola até o fim da transação (uma reserva vence de cada vez). */
  lockSchedules(): Promise<void>
  /** As agendas da escola, das mais novas às mais antigas (com as reagendadas e canceladas). */
  schedules(): Promise<WorkshopScheduleRecord[]>
  findSchedule(id: string): Promise<WorkshopScheduleRecord | null>
  createSchedule(input: NewWorkshopSchedule): Promise<WorkshopScheduleRecord>
  /** Marca a agenda em vigor como reagendada para a nova (`false` quando já não estava em vigor). */
  markRescheduled(id: string, replacedById: string): Promise<boolean>
  /** Cancela a agenda em vigor (`null` quando não estava em vigor). */
  cancelSchedule(id: string, by: string, at: Date): Promise<WorkshopScheduleRecord | null>
  /** E-5: grava o resultado do Members na agenda (`null` quando a agenda não existe). */
  setMaterialization(
    id: string,
    value: SchoolWorkshopMaterialization,
  ): Promise<WorkshopScheduleRecord | null>
  /** E-5: os alunos com matrícula ATIVA na turma e perfil, pelo nome. */
  classStudentProfiles(classId: string): Promise<{ profileId: string; name: string }[]>
}

export type SchoolRun<T> = { ok: true; value: T } | { ok: false }

/**
 * A porta do espaço de UMA escola, genérica na transação (E4: a atividade usa a dela). Cada `run` é
 * uma transação de `withInstitution` que confere ANTES o convite aceito da pessoa (`{ ok: false }`
 * quando nenhum papel de `member.roles` tem) e roda `work` com o primeiro papel que ainda tem
 * (`null` sem `member`).
 */
export interface SchoolSpaceRepository<Tx> {
  run<T>(
    member: SchoolMemberRef | null,
    work: (tx: Tx, role: SchoolStaffRole | null) => Promise<T>,
  ): Promise<SchoolRun<T>>
}

/** A porta do espaço de UMA escola: cada `run` é uma transação de `withInstitution`. */
export interface SchoolTenantRepository {
  readonly institutionId: string
  /**
   * Confere ANTES, na mesma transação, o convite aceito da pessoa (`{ ok: false }` quando nenhum dos
   * papéis tem: tirar da equipe vale na hora) e então roda `work` com o primeiro papel de
   * `member.roles` que ainda tem o convite aceito (`null` sem `member`).
   */
  run<T>(
    member: SchoolMemberRef | null,
    work: (tx: SchoolTenantTx, role: SchoolStaffRole | null) => Promise<T>,
  ): Promise<SchoolRun<T>>
}

// ── Vistas ──────────────────────────────────────────────────────────────────────────────────

export function schoolYearView(record: SchoolYearRecord): SchoolYearView {
  return {
    id: record.id,
    label: record.label,
    startsOn: record.startsOn,
    endsOn: record.endsOn,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

export function moduleView(module: ContractModuleRecord): SchoolContractModuleView {
  return {
    module: module.module,
    allClasses: module.allClasses,
    classIds: [...module.classIds],
    ...(module.module === 'oficinas' ? { workshopLimits: module.workshopLimits ?? null } : {}),
  }
}

/** A turma está coberta pela Biblioteca Escolar do contrato em vigor? */
export function libraryCovers(contract: ContractRecord | null, classId: string): boolean {
  const library = contract?.modules.find((m) => m.module === 'biblioteca_escolar')
  return Boolean(library && (library.allClasses || library.classIds.includes(classId)))
}

export function schoolClassView(
  record: SchoolClassRecord,
  ctx: {
    people: ReadonlyMap<string, SchoolStaffPerson>
    contract: ContractRecord | null
    students: ReadonlyMap<string, number>
  },
): SchoolClassView {
  const teachers: SchoolClassTeacherView[] = record.teacherIds.map((userId) => {
    const person = ctx.people.get(userId)
    const role =
      person?.roles.find((r) => r === 'professor') ??
      person?.roles.find((r) => r === 'coordenacao') ??
      person?.roles[0] ??
      null
    return { userId, name: person?.name ?? null, role, active: Boolean(person) }
  })
  return {
    id: record.id,
    schoolYearId: record.schoolYearId,
    name: record.name,
    grade: record.grade,
    shift: record.shift,
    capacity: record.capacity,
    status: record.status,
    zappyRule: record.zappyRule,
    zappy: schoolClassZappyRule(record.ageBand, record.zappyRule),
    ageBand: record.ageBand,
    rankingEnabled: record.rankingEnabled,
    teachers,
    students: ctx.students.get(record.id) ?? 0,
    libraryCovered: libraryCovers(ctx.contract, record.id),
    endedAt: record.endedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

export function contractView(record: ContractRecord): SchoolContractView {
  return {
    id: record.id,
    status: record.status,
    seats: record.seats,
    maxTeachers: record.maxTeachers,
    priceBands: record.priceBands.map((band) => ({ ...band })),
    monthly: schoolMonthlyPrice(record.seats, record.priceBands),
    implantationCents: record.implantationCents,
    startsOn: record.startsOn,
    endsOn: record.endsOn,
    noticeOn: record.noticeOn,
    modules: record.modules.map(moduleView),
    createdBy: record.createdBy,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

export function chargeView(record: ChargeRecord): SchoolChargeView {
  return {
    id: record.id,
    contractId: record.contractId,
    kind: record.kind,
    month: record.month,
    seats: record.seats,
    amountCents: record.amountCents,
    dueOn: record.dueOn,
    status: record.status,
    pixText: record.pixText,
    invoiceStorageKey: record.invoiceStorageKey,
    paidAt: record.paidAt,
    createdBy: record.createdBy,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

/** A cobrança para a gestão: o Pix só em aberto; a nota só diz se existe; nada da equipe. */
export function chargeSpaceView(record: ChargeRecord): SchoolChargeSpaceView {
  return {
    id: record.id,
    kind: record.kind,
    month: record.month,
    seats: record.seats,
    amountCents: record.amountCents,
    dueOn: record.dueOn,
    status: record.status,
    pixText: record.status === 'aberta' ? record.pixText : null,
    invoiceAvailable: record.invoiceStorageKey !== null,
    paidAt: record.paidAt,
  }
}

export function stepView(record: ImplantationStepRecord): SchoolImplantationStepView {
  return {
    id: record.id,
    contractId: record.contractId,
    kind: record.kind,
    title: record.title,
    detail: record.detail,
    scheduledAt: record.scheduledAt,
    doneAt: record.doneAt,
    sort: record.sort,
  }
}
