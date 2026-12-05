/**
 * Sistema Zero Escola, lote E3 (04/12/2026): a matrícula do aluno na turma, o cadastro do aluno
 * vindo da secretaria e a importação da planilha. Os ids são gravados no banco do `institutions`
 * (CHECKs): valor novo é acréscimo, com CHECK novo lá. As vistas servem o app Escola (gestão e
 * coordenação, telas G7 Turmas, G8 Importar alunos e G9 Alunos e famílias). A leitura da planilha
 * mora em `./school-import`.
 *
 * Sem zod e sem nada de servidor: roda no navegador.
 */

import { addSchoolDays } from './school'

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

// ── A matrícula na turma ────────────────────────────────────────────────────────────────────

/**
 * A matrícula do aluno numa turma: `solicitada` (a escola pôs o aluno na turma; o acesso ainda não
 * foi aberto), `ativa` (o aluno estuda; ocupa uma vaga do contrato) e `encerrada`.
 */
export const SCHOOL_ENROLLMENT_STATUSES = ['solicitada', 'ativa', 'encerrada'] as const
export type SchoolEnrollmentStatus = (typeof SCHOOL_ENROLLMENT_STATUSES)[number]

export const SCHOOL_ENROLLMENT_STATUS_LABELS: Readonly<Record<SchoolEnrollmentStatus, string>> = {
  solicitada: 'Esperando o acesso',
  ativa: 'Ativa',
  encerrada: 'Encerrada',
}

/** A matrícula aberta (no máximo uma por aluno: único parcial no banco). */
export const SCHOOL_ENROLLMENT_OPEN_STATUSES = [
  'solicitada',
  'ativa',
] as const satisfies readonly SchoolEnrollmentStatus[]

export function isSchoolEnrollmentStatus(value: unknown): value is SchoolEnrollmentStatus {
  return includes(SCHOOL_ENROLLMENT_STATUSES, value)
}

export function isSchoolEnrollmentOpen(status: SchoolEnrollmentStatus): boolean {
  return includes(SCHOOL_ENROLLMENT_OPEN_STATUSES, status)
}

/**
 * Por que a matrícula terminou: o aluno saiu da escola (a escola encerrou), mudou de turma, o ano
 * letivo acabou, ou a equipe do Sistema Zero encerrou.
 */
export const SCHOOL_ENROLLMENT_END_REASONS = [
  'saiu_da_escola',
  'mudou_de_turma',
  'fim_do_ano',
  'equipe',
] as const
export type SchoolEnrollmentEndReason = (typeof SCHOOL_ENROLLMENT_END_REASONS)[number]

export const SCHOOL_ENROLLMENT_END_REASON_LABELS: Readonly<
  Record<SchoolEnrollmentEndReason, string>
> = {
  saiu_da_escola: 'Saiu da escola',
  mudou_de_turma: 'Mudou de turma',
  fim_do_ano: 'Fim do ano letivo',
  equipe: 'Encerrada pela equipe do Sistema Zero',
}

export function isSchoolEnrollmentEndReason(value: unknown): value is SchoolEnrollmentEndReason {
  return includes(SCHOOL_ENROLLMENT_END_REASONS, value)
}

/** Os registros da turma encerrada ficam guardados 90 dias e depois são apagados. */
export const SCHOOL_RECORDS_RETENTION_DAYS = 90

/** O dia (`AAAA-MM-DD`) a partir do qual os registros da matrícula encerrada em `endedOn` saem. */
export function schoolRecordsDeleteAfter(endedOn: string): string {
  return addSchoolDays(endedOn, SCHOOL_RECORDS_RETENTION_DAYS)
}

// ── O cadastro do aluno ─────────────────────────────────────────────────────────────────────

/**
 * O cadastro do aluno na escola (dados mínimos: nome, turma, nascimento e e-mail do responsável):
 * `nova` (cadastrado, sem matrícula), `matriculada` (com a matrícula aberta) e `arquivada` (sem
 * matrícula aberta: saiu, ou o ano acabou).
 */
export const SCHOOL_REGISTRATION_STATUSES = ['nova', 'matriculada', 'arquivada'] as const
export type SchoolRegistrationStatus = (typeof SCHOOL_REGISTRATION_STATUSES)[number]

export const SCHOOL_REGISTRATION_STATUS_LABELS: Readonly<Record<SchoolRegistrationStatus, string>> =
  {
    nova: 'Cadastrado',
    matriculada: 'Matriculado',
    arquivada: 'Fora da escola',
  }

// ── A importação ────────────────────────────────────────────────────────────────────────────

/** A planilha enviada: `previa` (conferir), `aplicada` (salva) e `descartada`. */
export const SCHOOL_IMPORT_BATCH_STATUSES = ['previa', 'aplicada', 'descartada'] as const
export type SchoolImportBatchStatus = (typeof SCHOOL_IMPORT_BATCH_STATUSES)[number]

export const SCHOOL_IMPORT_BATCH_STATUS_LABELS: Readonly<Record<SchoolImportBatchStatus, string>> =
  {
    previa: 'Para conferir',
    aplicada: 'Salva',
    descartada: 'Descartada',
  }

/** Até 500 alunos por planilha (a secretaria divide as maiores). */
export const SCHOOL_IMPORT_MAX_ROWS = 500
/** O texto da planilha tem até 200 mil caracteres (500 linhas cabem com folga). */
export const SCHOOL_IMPORT_MAX_CHARS = 200_000
/** O nome do arquivo, como veio (só para a escola reconhecer a planilha). */
export const SCHOOL_IMPORT_FILE_NAME_MAX = 200
/**
 * A prévia que ninguém salva nem descarta vale 7 dias. Depois, ela é descartada e as linhas perdem
 * os dados dos alunos (nome, turma, nascimento e e-mail), como no descartar.
 */
export const SCHOOL_IMPORT_PREVIEW_DAYS = 7

/**
 * O que acontece com cada linha: entra (`ok`), tem erro para corrigir, repete outra linha da mesma
 * planilha, o aluno já está na escola, a turma não existe no ano letivo, a turma está cheia, ou o
 * contrato não tem vaga.
 */
export const SCHOOL_IMPORT_ROW_OUTCOMES = [
  'ok',
  'erro',
  'duplicada',
  'ja_existe',
  'turma_nao_existe',
  'turma_cheia',
  'sem_vaga',
] as const
export type SchoolImportRowOutcome = (typeof SCHOOL_IMPORT_ROW_OUTCOMES)[number]

export const SCHOOL_IMPORT_ROW_OUTCOME_LABELS: Readonly<Record<SchoolImportRowOutcome, string>> = {
  ok: 'Pronto para entrar',
  erro: 'Para corrigir',
  duplicada: 'Repetido na planilha',
  ja_existe: 'Já está na escola',
  turma_nao_existe: 'Turma não existe',
  turma_cheia: 'Turma cheia',
  sem_vaga: 'Sem vaga no contrato',
}

// ── As vistas ───────────────────────────────────────────────────────────────────────────────

/**
 * As vagas do contrato em vigor: `used` são as matrículas ativas (a vaga é de um aluno com
 * matrícula ativa numa turma), `reserved` as solicitadas (já estão na turma e esperam o acesso) e
 * `free` o que ainda cabe para matrícula nova.
 */
export interface SchoolSeatsView {
  contracted: number
  used: number
  reserved: number
  free: number
}

/** As contas das vagas: o que ainda cabe nunca fica negativo. */
export function schoolSeatsView(
  contracted: number,
  used: number,
  reserved: number,
): SchoolSeatsView {
  return { contracted, used, reserved, free: Math.max(0, contracted - used - reserved) }
}

export interface SchoolEnrollmentView {
  id: string
  registrationId: string
  classId: string
  /** O nome da turma de agora. */
  className: string
  schoolYearId: string
  status: SchoolEnrollmentStatus
  /** O perfil do aluno no Auth (chega no E5). */
  profileId: string | null
  startedAt: string
  activatedAt: string | null
  endedAt: string | null
  endedReason: SchoolEnrollmentEndReason | null
  /** O dia a partir do qual os registros desta matrícula saem (só na encerrada). */
  deleteAfter: string | null
}

/** Um aluno na lista da gestão e da coordenação (G9). */
export interface SchoolStudentView {
  registrationId: string
  fullName: string
  birthDate: string
  guardianEmail: string | null
  status: SchoolRegistrationStatus
  /** A matrícula aberta ou, sem ela, a última encerrada (`null`: nunca teve matrícula). */
  enrollment: SchoolEnrollmentView | null
  createdAt: string
}

/** A lista dos alunos vem em páginas: 200 por vez, até 500 quando a tela pede. */
export const SCHOOL_STUDENTS_PAGE_SIZE = 200
export const SCHOOL_STUDENTS_PAGE_MAX = 500

export interface SchoolStudentsView {
  /** Uma página, em ordem de nome (e do id, no empate). */
  students: SchoolStudentView[]
  /** Quantos alunos em cada situação (na escola inteira, sem o filtro). */
  counts: { solicitada: number; ativa: number; arquivada: number }
  /** O `cursor` da próxima página, com o mesmo filtro (`null`: esta é a última). */
  nextCursor: string | null
}

/** Uma linha da planilha na prévia. Depois de salvar ou descartar, só a linha e o resultado. */
export interface SchoolImportRowView {
  line: number
  outcome: SchoolImportRowOutcome
  /** O que fazer com a linha, ou o que vai acontecer (frase pronta para a tela). */
  message: string | null
  fullName: string | null
  className: string | null
  /** O nascimento `AAAA-MM-DD` (só quando a data existe). */
  birthDate: string | null
  /** O nascimento como veio na planilha (para mostrar a data errada). */
  birthDateText: string | null
  guardianEmail: string | null
  /** A turma achada pelo nome. */
  classId: string | null
  /** O cadastro do aluno (o que já existia, ou o criado ao salvar). */
  registrationId: string | null
}

export interface SchoolImportBatchView {
  id: string
  schoolYearId: string
  status: SchoolImportBatchStatus
  fileName: string
  rowCount: number
  createdBy: string
  createdAt: string
  appliedAt: string | null
  /** Quantas linhas em cada resultado. */
  summary: Record<SchoolImportRowOutcome, number>
  /**
   * As vagas depois de salvar (na prévia) ou de agora (salva ou descartada); `null` sem contrato em
   * vigor.
   */
  seats: SchoolSeatsView | null
  rows: SchoolImportRowView[]
}

/** O resumo dos resultados das linhas, com todos os resultados (zero quando não há). */
export function schoolImportSummary(
  rows: readonly { outcome: SchoolImportRowOutcome }[],
): Record<SchoolImportRowOutcome, number> {
  const summary = Object.fromEntries(SCHOOL_IMPORT_ROW_OUTCOMES.map((o) => [o, 0])) as Record<
    SchoolImportRowOutcome,
    number
  >
  for (const row of rows) summary[row.outcome] += 1
  return summary
}
