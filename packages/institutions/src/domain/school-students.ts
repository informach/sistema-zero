import {
  type SchoolEnrollmentEndReason,
  type SchoolEnrollmentStatus,
  type SchoolEnrollmentView,
  type SchoolImportBatchStatus,
  type SchoolImportBatchView,
  type SchoolImportRowOutcome,
  type SchoolImportRowView,
  type SchoolRegistrationStatus,
  type SchoolSeatsView,
  type SchoolStudentView,
  schoolClassMatchKey,
  schoolImportSummary,
} from '@sistemazero/core/institutions'
import type { SchoolClassRecord, SchoolRowLock } from './school'

// Sistema Zero Escola, lote E3 (04/12/2026): o cadastro do aluno, a matrícula na turma e a planilha
// da secretaria. O vocabulário e as vistas moram em `@sistemazero/core/institutions`
// (`school-students.ts`); a leitura da planilha, em `school-import.ts`.

// ── Erros ───────────────────────────────────────────────────────────────────────────────────

/** 409 `SEATS_FULL` (as vagas do contrato) ou `CLASS_FULL` (a turma): não cabe mais ninguém. */
export class SchoolCapacityError extends Error {
  constructor(
    readonly kind: 'seats' | 'class',
    message: string,
  ) {
    super(message)
    this.name = 'SchoolCapacityError'
  }
}

export const SCHOOL_CAPACITY_MESSAGES = {
  noContract: 'A escola ainda não tem vagas de alunos no contrato.',
  seatsFull:
    'As vagas do contrato acabaram. Para mais alunos, encerre uma matrícula ou peça vagas em Contrato e vagas.',
  classFull: (name: string, capacity: number) =>
    `A turma ${name} já tem os ${capacity} alunos que cabem.`,
} as const

// ── Registros ───────────────────────────────────────────────────────────────────────────────

/**
 * Uma linha da planilha guardada na planilha enviada (`import_batches.rows`). Na prévia, com os dados
 * lidos; depois de salvar ou descartar, só a linha, o resultado, a frase e os ids.
 */
export interface StoredImportRow {
  line: number
  outcome: SchoolImportRowOutcome
  message: string | null
  fullName: string | null
  className: string | null
  birthDate: string | null
  birthDateText: string | null
  guardianEmail: string | null
  stableKey: string | null
  nameKey: string | null
  classId: string | null
  registrationId: string | null
}

export interface ImportBatchRecord {
  id: string
  schoolYearId: string
  status: SchoolImportBatchStatus
  fileName: string
  rowCount: number
  rows: StoredImportRow[]
  createdBy: string
  createdAt: string
  updatedAt: string
  appliedAt: string | null
}

export interface NewImportBatch {
  schoolYearId: string
  fileName: string
  rowCount: number
  rows: StoredImportRow[]
  createdBy: string
}

export interface ImportBatchPatch {
  status?: SchoolImportBatchStatus
  rows?: StoredImportRow[]
  appliedAt?: Date | null
}

export interface LearnerRegistrationRecord {
  id: string
  stableKey: string
  nameKey: string
  fullName: string
  birthDate: string
  className: string
  classId: string | null
  guardianEmail: string | null
  sourceBatchId: string | null
  status: SchoolRegistrationStatus
  createdAt: string
  updatedAt: string
}

export interface NewLearnerRegistration {
  stableKey: string
  nameKey: string
  fullName: string
  birthDate: string
  className: string
  classId: string | null
  guardianEmail: string | null
  sourceBatchId: string | null
  status: SchoolRegistrationStatus
}

export interface LearnerRegistrationPatch {
  /** Só para passar da chave do nome para a do número da secretaria. */
  stableKey?: string
  /**
   * O nome, o nascimento e a chave do nome mudam só quando a planilha acha o aluno pelo número da
   * secretaria e traz os dados corrigidos (`importRegistrationRefresh`).
   */
  fullName?: string
  birthDate?: string
  nameKey?: string
  className?: string
  classId?: string | null
  guardianEmail?: string | null
  sourceBatchId?: string | null
  status?: SchoolRegistrationStatus
}

export interface ClassEnrollmentRecord {
  id: string
  classId: string
  registrationId: string
  profileId: string | null
  status: SchoolEnrollmentStatus
  startedAt: string
  activatedAt: string | null
  endedAt: string | null
  endedReason: SchoolEnrollmentEndReason | null
  deleteAfter: string | null
  createdAt: string
  updatedAt: string
}

/** A matrícula com a turma dela (o nome de agora e o ano letivo). */
export type ClassEnrollmentWithClass = ClassEnrollmentRecord & {
  className: string
  schoolYearId: string
}

export interface NewClassEnrollment {
  classId: string
  registrationId: string
  profileId: string | null
  status: 'solicitada' | 'ativa'
  activatedAt: Date | null
}

export interface ClassEnrollmentPatch {
  status?: SchoolEnrollmentStatus
  activatedAt?: Date | null
  endedAt?: Date | null
  endedReason?: SchoolEnrollmentEndReason | null
  deleteAfter?: string | null
}

/** O aluno como a gestão o vê (G9): o cadastro e a matrícula aberta ou, sem ela, a última. */
export interface SchoolStudentRecord {
  registration: LearnerRegistrationRecord
  enrollment: ClassEnrollmentWithClass | null
}

/** As matrículas que ocupam as vagas do contrato: ativas (`used`) e solicitadas (`reserved`). */
export interface SchoolSeatCounts {
  used: number
  reserved: number
}

/** Uma linha da planilha das turmas que a escola baixa. */
export interface SchoolExportRow {
  className: string
  fullName: string
  birthDate: string
  guardianEmail: string | null
  status: SchoolEnrollmentStatus
  startedAt: string
  activatedAt: string | null
  endedAt: string | null
  endedReason: SchoolEnrollmentEndReason | null
  deleteAfter: string | null
}

/** O filtro da lista dos alunos: a turma e a situação (sem situação: as matrículas abertas). */
export interface SchoolStudentsFilter {
  classId?: string
  status?: SchoolEnrollmentStatus
  /** Só os alunos cuja matrícula de agora é uma destas (a impressão dos escolhidos, pelo id). */
  enrollmentIds?: readonly string[]
}

/**
 * Uma página da lista dos alunos, em ordem de nome e id: os que vêm depois de `after` (o último da
 * página anterior; `null` na primeira), até `limit`.
 */
export interface SchoolStudentsPage {
  after: { fullName: string; id: string } | null
  limit: number
}

// ── A porta ─────────────────────────────────────────────────────────────────────────────────

/**
 * O que o espaço da escola lê e grava do aluno, da matrícula e da planilha, dentro da MESMA
 * transação de `withInstitution` das turmas (`SchoolTenantTx` estende esta). ⚠️ Sem filtro por
 * `institution_id`: quem filtra é a política de linha.
 */
export interface SchoolStudentsTx {
  /**
   * Trava as vagas e os lugares das turmas da escola até o fim da transação: matricular, ativar,
   * mudar de turma, salvar a planilha e baixar o limite da turma passam um de cada vez por escola
   * (a mudança do contrato pela equipe também, depois da trava dos professores).
   */
  lockSeats(): Promise<void>
  /** As matrículas ativas e as solicitadas da escola inteira. */
  seatCounts(): Promise<SchoolSeatCounts>
  /** As turmas ativas do ano letivo. Com `lock`, as linhas ficam travadas até o fim. */
  activeClassesOfYear(yearId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord[]>
  /** Os cadastros com `stable_key` ou `name_key` numa das chaves. */
  registrationsByKeys(keys: readonly string[]): Promise<LearnerRegistrationRecord[]>
  /** As matrículas abertas dos cadastros, com a turma. */
  openEnrollments(registrationIds: readonly string[]): Promise<ClassEnrollmentWithClass[]>
  createRegistration(input: NewLearnerRegistration): Promise<LearnerRegistrationRecord>
  updateRegistration(
    id: string,
    patch: LearnerRegistrationPatch,
  ): Promise<LearnerRegistrationRecord | null>
  createEnrollment(input: NewClassEnrollment): Promise<ClassEnrollmentRecord>
  /** A matrícula. Com `lock`, a linha fica travada até o fim da transação. */
  findEnrollment(id: string, lock?: SchoolRowLock): Promise<ClassEnrollmentRecord | null>
  /** Muda a matrícula só se a situação ainda é uma das esperadas (`null` quando não). */
  updateEnrollment(
    id: string,
    expected: readonly SchoolEnrollmentStatus[],
    patch: ClassEnrollmentPatch,
  ): Promise<ClassEnrollmentRecord | null>
  /**
   * Encerra as matrículas abertas das turmas do ano (`fim_do_ano`, com a data de apagar) e arquiva
   * os cadastros que ficam sem matrícula aberta. Devolve quantas encerrou.
   */
  endEnrollmentsOfYear(yearId: string, at: Date, deleteAfter: string): Promise<number>
  /** Arquiva o cadastro quando ele ficou sem matrícula aberta. */
  archiveIfNoOpenEnrollment(registrationId: string): Promise<void>
  /** Uma página dos alunos do filtro, em ordem de nome e id. */
  students(filter: SchoolStudentsFilter, page: SchoolStudentsPage): Promise<SchoolStudentRecord[]>
  student(registrationId: string): Promise<SchoolStudentRecord | null>
  /** Quantos alunos com matrícula solicitada, ativa, e sem matrícula aberta (arquivados). */
  studentCounts(): Promise<{ solicitada: number; ativa: number; arquivada: number }>
  createBatch(input: NewImportBatch): Promise<ImportBatchRecord>
  /** A planilha enviada. Com `lock`, a linha fica travada até o fim da transação. */
  findBatch(id: string, lock?: SchoolRowLock): Promise<ImportBatchRecord | null>
  updateBatch(id: string, patch: ImportBatchPatch): Promise<ImportBatchRecord | null>
  /**
   * Descarta as prévias criadas antes de `before` (a prévia esquecida), tirando os dados dos alunos
   * das linhas como no descartar. A prévia travada por outra transação (sendo salva ou descartada)
   * fica para a próxima vez. Devolve quantas descartou.
   */
  expireImportPreviews(before: Date): Promise<number>
  /** As matrículas (todas as situações) das turmas do ano, com o aluno, para a planilha baixada. */
  exportRows(yearId: string): Promise<SchoolExportRow[]>
}

// ── O plano da planilha ─────────────────────────────────────────────────────────────────────

/** A turma ativa do ano com quantos alunos tem agora (as matrículas abertas). */
export interface ImportClassSlot {
  id: string
  name: string
  capacity: number
  students: number
}

export interface ImportPlanContext {
  yearLabel: string
  classes: readonly ImportClassSlot[]
  registrations: readonly LearnerRegistrationRecord[]
  /** A matrícula aberta de cada cadastro (com o nome da turma, de qualquer ano). */
  open: ReadonlyMap<string, { classId: string; className: string }>
  /** As vagas do contrato em vigor (`null` sem contrato) e as já ocupadas. */
  seats: { contracted: number | null; used: number; reserved: number }
}

/** A linha a decidir: o que a leitura achou (as linhas com erro ou repetidas já vêm decididas). */
export type ImportRowInput = StoredImportRow

/**
 * O que salvar muda nos dados do cadastro que já existia: quando a linha acha o aluno pelo número da
 * secretaria, o nome, o nascimento e a chave do nome passam a ser os da planilha (a secretaria
 * corrigiu). Achado pelo nome e nascimento, nada muda (são os mesmos por definição). `null` quando
 * nada muda.
 */
export function importRegistrationRefresh(
  row: Pick<StoredImportRow, 'stableKey' | 'nameKey' | 'fullName' | 'birthDate'>,
  found: Pick<LearnerRegistrationRecord, 'stableKey' | 'nameKey' | 'fullName' | 'birthDate'>,
): { fullName: string; birthDate: string; nameKey: string } | null {
  const { stableKey, nameKey, fullName, birthDate } = row
  if (!stableKey?.startsWith('ra:') || found.stableKey !== stableKey) return null
  if (!nameKey || !fullName || !birthDate) return null
  if (found.fullName === fullName && found.birthDate === birthDate && found.nameKey === nameKey)
    return null
  return { fullName, birthDate, nameKey }
}

/**
 * O cadastro que a linha quer dizer: pela chave estável; sem ela, pelo nome e nascimento, só quando
 * um dos dois lados não tem o número da secretaria (dois números diferentes são dois alunos).
 * `ambiguous` quando mais de um cadastro com número tem o mesmo nome e nascimento.
 */
function registrationFor(
  row: ImportRowInput,
  registrations: readonly LearnerRegistrationRecord[],
): { found: LearnerRegistrationRecord | null; ambiguous: boolean } {
  const byKey = registrations.find((r) => r.stableKey === row.stableKey)
  if (byKey) return { found: byKey, ambiguous: false }
  const rowHasNumber = row.stableKey?.startsWith('ra:') ?? false
  const sameName = registrations.filter(
    (r) => r.nameKey === row.nameKey && (!rowHasNumber || !r.stableKey.startsWith('ra:')),
  )
  if (sameName.length > 1) return { found: null, ambiguous: true }
  return { found: sameName[0] ?? null, ambiguous: false }
}

/**
 * Decide cada linha da planilha com o banco de agora, na ordem do arquivo: a turma pelo nome (o
 * exato primeiro; senão sem acento, sem "ano" e sem `º`), o aluno que já está na escola, os lugares
 * da turma e as vagas do contrato (contando as linhas que já entram). As linhas com erro de leitura
 * e as repetidas ficam como vieram. É a mesma conta na prévia e no salvar (que roda com as travas
 * e decide de novo também o que na prévia era turma que não existia, turma cheia ou sem vaga).
 * Duas linhas que acham o MESMO cadastro (uma pelo número e outra pelo nome, ou dois números
 * diferentes para o cadastro sem número) não entram as duas: a primeira que entra fica com ele e a
 * outra sai como repetida, com a frase (salvar as duas daria duas matrículas abertas do mesmo aluno).
 */
export function planSchoolImportRows(
  rows: readonly ImportRowInput[],
  ctx: ImportPlanContext,
): StoredImportRow[] {
  const taken = new Map<string, number>()
  /** O cadastro já tomado por uma linha que entra → a linha do arquivo. */
  const claimed = new Map<string, number>()
  let entering = 0
  const exact = new Map<string, ImportClassSlot[]>()
  const loose = new Map<string, ImportClassSlot[]>()
  for (const slot of ctx.classes) {
    exact.set(slot.name, [...(exact.get(slot.name) ?? []), slot])
    const key = schoolClassMatchKey(slot.name)
    loose.set(key, [...(loose.get(key) ?? []), slot])
  }
  return rows.map((row): StoredImportRow => {
    // A linha com erro na leitura (sem chave) e a repetida não dependem do banco.
    if (row.stableKey === null || row.nameKey === null || row.outcome === 'duplicada')
      return { ...row }
    const decide = (
      outcome: SchoolImportRowOutcome,
      message: string,
      extra: Partial<StoredImportRow> = {},
    ): StoredImportRow => ({ ...row, outcome, message, ...extra })
    const typed = row.className ?? ''
    const candidates = exact.get(typed) ?? loose.get(schoolClassMatchKey(typed)) ?? []
    if (candidates.length > 1)
      return decide(
        'erro',
        `Mais de uma turma combina com "${typed}". Use o nome exato da turma.`,
        { classId: null, registrationId: null },
      )
    const slot = candidates[0]
    if (!slot)
      return decide(
        'turma_nao_existe',
        `Não existe a turma "${typed}" no ano letivo ${ctx.yearLabel}. Crie a turma ou corrija o nome.`,
        { classId: null, registrationId: null },
      )
    const { found, ambiguous } = registrationFor(row, ctx.registrations)
    if (ambiguous)
      return decide(
        'erro',
        'Há mais de um aluno com este nome e nascimento na escola. Use a coluna matrícula.',
        { classId: slot.id, registrationId: null },
      )
    const open = found ? ctx.open.get(found.id) : undefined
    if (found && open)
      return decide(
        'ja_existe',
        open.classId === slot.id
          ? 'Já está nesta turma.'
          : `Já está na turma ${open.className}. Para trocar, use Mudar de turma.`,
        { classId: slot.id, registrationId: found.id },
      )
    const claimedBy = found ? claimed.get(found.id) : undefined
    if (found && claimedBy !== undefined)
      return decide(
        'duplicada',
        `É o mesmo aluno da linha ${claimedBy}, que já está cadastrado na escola. Confira o nome, o nascimento e a matrícula das duas linhas.`,
        { classId: slot.id, registrationId: found.id },
      )
    const inClass = slot.students + (taken.get(slot.id) ?? 0)
    if (inClass >= slot.capacity)
      return decide('turma_cheia', SCHOOL_CAPACITY_MESSAGES.classFull(slot.name, slot.capacity), {
        classId: slot.id,
        registrationId: found?.id ?? null,
      })
    const { contracted, used, reserved } = ctx.seats
    if (contracted === null || used + reserved + entering >= contracted)
      return decide(
        'sem_vaga',
        contracted === null
          ? SCHOOL_CAPACITY_MESSAGES.noContract
          : SCHOOL_CAPACITY_MESSAGES.seatsFull,
        { classId: slot.id, registrationId: found?.id ?? null },
      )
    taken.set(slot.id, (taken.get(slot.id) ?? 0) + 1)
    entering += 1
    if (found) claimed.set(found.id, row.line)
    const refreshed = found ? importRegistrationRefresh(row, found) !== null : false
    return decide(
      'ok',
      !found
        ? `Entra na turma ${slot.name}.`
        : refreshed
          ? `Já estava cadastrado: volta para a turma ${slot.name}. O nome e o nascimento passam a ser os desta planilha.`
          : `Já estava cadastrado: volta para a turma ${slot.name}.`,
      { classId: slot.id, registrationId: found?.id ?? null },
    )
  })
}

/**
 * Os campos com os dados do aluno, apagados da linha depois de salvar, de descartar ou de a prévia
 * passar de 7 dias (o banco aplica o mesmo objeto por cima de cada linha no `jsonb`).
 */
export const STRIPPED_IMPORT_ROW_FIELDS = {
  fullName: null,
  className: null,
  birthDate: null,
  birthDateText: null,
  guardianEmail: null,
  stableKey: null,
  nameKey: null,
} as const satisfies Partial<StoredImportRow>

/** A linha sem os dados do aluno (depois de salvar ou descartar). */
export function strippedImportRow(row: StoredImportRow): StoredImportRow {
  return { ...row, ...STRIPPED_IMPORT_ROW_FIELDS }
}

// ── Vistas ──────────────────────────────────────────────────────────────────────────────────

export function enrollmentView(record: ClassEnrollmentWithClass): SchoolEnrollmentView {
  return {
    id: record.id,
    registrationId: record.registrationId,
    classId: record.classId,
    className: record.className,
    schoolYearId: record.schoolYearId,
    status: record.status,
    profileId: record.profileId,
    startedAt: record.startedAt,
    activatedAt: record.activatedAt,
    endedAt: record.endedAt,
    endedReason: record.endedReason,
    deleteAfter: record.deleteAfter,
  }
}

export function studentView(record: SchoolStudentRecord): SchoolStudentView {
  const { registration } = record
  return {
    registrationId: registration.id,
    fullName: registration.fullName,
    birthDate: registration.birthDate,
    guardianEmail: registration.guardianEmail,
    status: registration.status,
    enrollment: record.enrollment ? enrollmentView(record.enrollment) : null,
    createdAt: registration.createdAt,
  }
}

export function importRowView(row: StoredImportRow): SchoolImportRowView {
  return {
    line: row.line,
    outcome: row.outcome,
    message: row.message,
    fullName: row.fullName,
    className: row.className,
    birthDate: row.birthDate,
    birthDateText: row.birthDateText,
    guardianEmail: row.guardianEmail,
    classId: row.classId,
    registrationId: row.registrationId,
  }
}

export function importBatchView(
  record: ImportBatchRecord,
  seats: SchoolSeatsView | null,
): SchoolImportBatchView {
  return {
    id: record.id,
    schoolYearId: record.schoolYearId,
    status: record.status,
    fileName: record.fileName,
    rowCount: record.rowCount,
    createdBy: record.createdBy,
    createdAt: record.createdAt,
    appliedAt: record.appliedAt,
    summary: schoolImportSummary(record.rows),
    seats,
    rows: record.rows.map(importRowView),
  }
}
