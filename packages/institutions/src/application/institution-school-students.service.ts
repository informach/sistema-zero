import {
  formatSchoolCsv,
  isSchoolEnrollmentStatus,
  parseSchoolImportCsv,
  SCHOOL_ENROLLMENT_END_REASON_LABELS,
  SCHOOL_ENROLLMENT_OPEN_STATUSES,
  SCHOOL_ENROLLMENT_STATUS_LABELS,
  SCHOOL_IMPORT_FILE_NAME_MAX,
  SCHOOL_IMPORT_PREVIEW_DAYS,
  SCHOOL_LEARNER_NAME_MAX,
  SCHOOL_STUDENTS_PAGE_MAX,
  SCHOOL_STUDENTS_PAGE_SIZE,
  type SchoolImportBatchView,
  type SchoolSeatsView,
  type SchoolStudentsView,
  type SchoolStudentView,
  schoolRecordsDeleteAfter,
  schoolSeatsView,
} from '@sistemazero/core/institutions'
import { type Logger, serializeError } from '@sistemazero/core/logging'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { InstitutionsGateway } from '../domain/invitation'
import {
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolRowLock,
  type SchoolStaffRepository,
  type SchoolTenantRepository,
  type SchoolTenantTx,
  type SchoolYearRecord,
} from '../domain/school'
import {
  type ClassEnrollmentRecord,
  importBatchView,
  importRegistrationRefresh,
  type LearnerRegistrationRecord,
  planSchoolImportRows,
  SCHOOL_CAPACITY_MESSAGES,
  SchoolCapacityError,
  type StoredImportRow,
  strippedImportRow,
  studentView,
} from '../domain/school-students'
import { ORGANIZERS, SchoolAccess } from './school-access'
import type { SchoolLicenseSyncService } from './school-license-sync.service'

// Sistema Zero Escola, lote E3 (04/12/2026): os alunos da escola (G9), a planilha da secretaria (G8)
// e a matrícula na turma (G7). Só a gestão e a coordenação. Toda leitura e escrita passa pela
// `SchoolAccess` (o convite aceito no banco a cada pedido; nas escritas, o vínculo no auth antes).
// As contas de vaga e de lugar na turma rodam com a trava das vagas da escola, na mesma transação
// que grava. O E5 liga o perfil do aluno no Auth ao ativar e o fim do acesso ao encerrar; a vaga no
// Members fica para o E6.

const MESSAGES = {
  csv: 'Envie o texto da planilha (CSV).',
  year: 'Não encontramos este ano letivo nesta escola.',
  yearClosed: 'Este ano letivo já foi encerrado.',
  noActiveYear: 'Comece um ano letivo antes de importar alunos.',
  batch: 'Não encontramos esta planilha nesta escola.',
  batchDiscarded: 'Esta planilha foi descartada. Envie de novo para conferir.',
  batchApplied: 'Esta planilha já foi salva.',
  enrollment: 'Não encontramos esta matrícula nesta escola.',
  enrollmentEnded: 'Esta matrícula já foi encerrada.',
  class: 'Não encontramos esta turma nesta escola.',
  classClosed: 'Esta turma já foi encerrada.',
  sameClass: 'O aluno já está nesta turma.',
  student: 'Não encontramos este aluno nesta escola.',
  status: 'Escolha a situação da matrícula: solicitada, ativa ou encerrada.',
  cursor: 'Não deu para continuar a lista. Abra a lista dos alunos de novo.',
  pageSize: `Peça de 1 a ${SCHOOL_STUDENTS_PAGE_MAX} alunos por página.`,
} as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DAY_MS = 86_400_000

const OPEN = SCHOOL_ENROLLMENT_OPEN_STATUSES

export interface SchoolStudentsServiceDeps {
  tenant: (institutionId: string) => SchoolTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'>
  logger: Logger
  clock?: () => Date
  /**
   * A porta da equipe, só para o ciclo descartar as prévias esquecidas de todas as escolas
   * (`expireStalePreviews`). Sem ela, só o descarte de cada escola a cada pedido da planilha.
   */
  staff?: Pick<SchoolStaffRepository, 'expireImportPreviews'>
  /**
   * E5: o perfil do aluno no Auth (o provisório pela matrícula, ao ativar) e o fim do acesso no Auth
   * (ao encerrar). Sem ela, a matrícula fica sem perfil, como no E3.
   */
  profiles?: {
    ensureProfile(
      institutionId: string,
      registration: { id: string; fullName: string; birthDate: string },
    ): Promise<string | null>
    revokeLearner(institutionId: string, registrationId: string): Promise<void>
  }
  /**
   * E6: a vaga do aluno no Members (a fonte `institution_contract`), depois de ativar, encerrar e
   * mudar de turma. Sem ela, nada vai ao Members (como no E5).
   */
  licenses?: Pick<SchoolLicenseSyncService, 'seatRegistrations'>
}

export interface SchoolImportInput {
  fileName?: string
  csv?: string
  schoolYearId?: string
}

/** O filtro e a página da lista dos alunos (o `cursor` é o `nextCursor` da página anterior). */
export interface SchoolStudentsQuery {
  classId?: string
  status?: string
  cursor?: string
  limit?: string | number
}

/** As vagas do contrato em vigor (`null` sem contrato) e as já ocupadas. */
interface SeatState {
  contracted: number | null
  used: number
  reserved: number
}

/** O nome do arquivo como a escola reconhece: sem pastas nem caracteres de controle. */
function fileNameOf(raw: string | undefined): string {
  const name = (raw ?? '')
    .replace(/\p{Cc}/gu, '')
    .replace(/.*[\\/]/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return name.slice(0, SCHOOL_IMPORT_FILE_NAME_MAX) || 'planilha.csv'
}

/** `AAAA-MM-DD` em `dd/mm/aaaa`. */
function brDay(day: string | null): string | null {
  return day ? `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}` : null
}

/** O instante em `dd/mm/aaaa`, no dia de São Paulo. */
function brInstant(instant: string | null): string | null {
  return instant ? brDay(saoPauloDayKey(new Date(instant))) : null
}

function okRows(rows: readonly StoredImportRow[]): number {
  return rows.filter((row) => row.outcome === 'ok').length
}

/** O `cursor` da página seguinte: o nome e o id do último aluno, em base64url (opaco para a tela). */
function encodeCursor(last: { fullName: string; id: string }): string {
  return Buffer.from(JSON.stringify([last.fullName, last.id]), 'utf8').toString('base64url')
}

/** O último aluno da página anterior, lido do `cursor`; o que não dá para ler é 400 com a frase. */
function decodeCursor(raw: string | undefined): { fullName: string; id: string } | null {
  if (raw === undefined || raw === '') return null
  let value: unknown = null
  try {
    value = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))
  } catch {
    throw new SchoolInvalidError(MESSAGES.cursor)
  }
  if (
    !Array.isArray(value) ||
    value.length !== 2 ||
    typeof value[0] !== 'string' ||
    typeof value[1] !== 'string' ||
    !UUID.test(value[1]) ||
    [...value[0]].length > SCHOOL_LEARNER_NAME_MAX
  )
    throw new SchoolInvalidError(MESSAGES.cursor)
  return { fullName: value[0], id: value[1].toLowerCase() }
}

/** Quantos alunos por página: 200 sem dizer; de 1 a 500 quando a tela pede. */
function pageSizeOf(raw: string | number | undefined): number {
  if (raw === undefined || raw === '') return SCHOOL_STUDENTS_PAGE_SIZE
  const size = typeof raw === 'number' ? raw : /^\d{1,4}$/.test(raw) ? Number(raw) : Number.NaN
  if (!Number.isInteger(size) || size < 1 || size > SCHOOL_STUDENTS_PAGE_MAX)
    throw new SchoolInvalidError(MESSAGES.pageSize)
  return size
}

/**
 * Os alunos, a planilha e a matrícula na turma (app Escola). ⚠️ Nenhuma chamada HTTP dentro de
 * transação.
 */
export class InstitutionSchoolStudentsService {
  private readonly clock: () => Date
  private readonly access: SchoolAccess

  constructor(private readonly deps: SchoolStudentsServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
    this.access = new SchoolAccess(deps)
  }

  private today(): string {
    return saoPauloDayKey(this.clock())
  }

  /** A prévia criada antes deste instante passou dos 7 dias e é descartada. */
  private previewCutoff(): Date {
    return new Date(this.clock().getTime() - SCHOOL_IMPORT_PREVIEW_DAYS * DAY_MS)
  }

  /**
   * Revisão da E3: o descarte das prévias esquecidas (mais de 7 dias) de TODAS as escolas, pela porta
   * da equipe. O ciclo chama a cada volta; cada pedido da planilha de uma escola faz o mesmo nas
   * prévias dela. Nunca lança: a falha fica no log e a próxima volta tenta de novo.
   */
  async expireStalePreviews(): Promise<number> {
    if (!this.deps.staff) return 0
    try {
      const expired = await this.deps.staff.expireImportPreviews(this.previewCutoff())
      if (expired > 0)
        this.deps.logger.info('institutions.school.import_previews_expired', { expired })
      return expired
    } catch (error) {
      this.deps.logger.error('institutions.school.import_previews_expiry_failed', {
        error: serializeError(error),
      })
      return 0
    }
  }

  private async seatState(tx: SchoolTenantTx): Promise<SeatState> {
    const [contract, counts] = await Promise.all([tx.contractInForce(), tx.seatCounts()])
    return { contracted: contract?.seats ?? null, ...counts }
  }

  private seatsView(seats: SeatState, entering: number): SchoolSeatsView | null {
    return seats.contracted === null
      ? null
      : schoolSeatsView(seats.contracted, seats.used, seats.reserved + entering)
  }

  /** O ano letivo pedido, ou o em andamento; nunca um encerrado. */
  private async yearFor(
    tx: SchoolTenantTx,
    yearId: string | undefined,
    lock?: SchoolRowLock,
  ): Promise<SchoolYearRecord> {
    const year = yearId
      ? await tx.findYear(yearId, lock)
      : ((await tx.years()).find((y) => y.status === 'ativo') ?? null)
    if (!year)
      throw yearId
        ? new SchoolNotFoundError(MESSAGES.year)
        : new SchoolConflictError(MESSAGES.noActiveYear)
    if (year.status === 'encerrado') throw new SchoolConflictError(MESSAGES.yearClosed)
    return year
  }

  /**
   * Decide as linhas com o banco de agora: as turmas ativas do ano (travadas em `for share` no
   * salvar: encerrar a turma ou o ano ao mesmo tempo espera), os alunos que já estão na escola e as
   * vagas.
   */
  private async plan(
    tx: SchoolTenantTx,
    year: SchoolYearRecord,
    rows: readonly StoredImportRow[],
    lock?: SchoolRowLock,
  ): Promise<{
    rows: StoredImportRow[]
    seats: SeatState
    registrations: Map<string, LearnerRegistrationRecord>
  }> {
    const classes = await tx.activeClassesOfYear(year.id, lock)
    const counts = await tx.studentsByClass(classes.map((c) => c.id))
    const keys = [
      ...new Set(rows.flatMap((r) => [r.stableKey, r.nameKey]).filter((k): k is string => !!k)),
    ]
    const registrations = await tx.registrationsByKeys(keys)
    const open = await tx.openEnrollments(registrations.map((r) => r.id))
    const seats = await this.seatState(tx)
    const planned = planSchoolImportRows(rows, {
      yearLabel: year.label,
      classes: classes.map((c) => ({
        id: c.id,
        name: c.name,
        capacity: c.capacity,
        students: counts.get(c.id) ?? 0,
      })),
      registrations,
      open: new Map(
        open.map((e) => [e.registrationId, { classId: e.classId, className: e.className }]),
      ),
      seats,
    })
    return { rows: planned, seats, registrations: new Map(registrations.map((r) => [r.id, r])) }
  }

  private async findEnrollment(
    tx: SchoolTenantTx,
    enrollmentId: string,
    lock?: SchoolRowLock,
  ): Promise<ClassEnrollmentRecord> {
    const found = await tx.findEnrollment(enrollmentId, lock)
    if (!found) throw new SchoolNotFoundError(MESSAGES.enrollment)
    return found
  }

  private async studentOf(tx: SchoolTenantTx, registrationId: string): Promise<SchoolStudentView> {
    const found = await tx.student(registrationId)
    if (!found) throw new SchoolNotFoundError(MESSAGES.student)
    return studentView(found)
  }

  // ── A planilha (G8) ───────────────────────────────────────────────────────────────────────

  /**
   * Lê a planilha e grava a prévia: cada linha com o que vai acontecer (entra, erro, repetida, já
   * está na escola, turma que não existe, turma cheia, sem vaga) e as vagas depois de salvar. Nada
   * entra na escola ainda. Sem `schoolYearId`, o ano letivo em andamento.
   */
  async preview(
    institutionId: string,
    input: SchoolImportInput,
    actor: SchoolActor,
  ): Promise<{ batch: SchoolImportBatchView; ignoredColumns: string[] }> {
    if (typeof input.csv !== 'string') throw new SchoolInvalidError(MESSAGES.csv)
    const parsed = parseSchoolImportCsv(input.csv, { today: this.today() })
    if (!parsed.ok) throw new SchoolInvalidError(parsed.error)
    const fileName = fileNameOf(input.fileName)
    const yearId = input.schoolYearId?.toLowerCase()
    const rows = parsed.rows.map(
      (row): StoredImportRow => ({
        line: row.line,
        outcome: row.issues.length ? 'erro' : row.duplicateOf !== null ? 'duplicada' : 'ok',
        message: row.issues.length
          ? row.issues.join(' ')
          : row.duplicateOf !== null
            ? `Repete a linha ${row.duplicateOf}.`
            : null,
        fullName: row.fullName || null,
        className: row.className || null,
        birthDate: row.birthDate,
        birthDateText: row.birthDateText || null,
        guardianEmail: row.guardianEmail,
        stableKey: row.stableKey,
        nameKey: row.nameKey,
        classId: null,
        registrationId: null,
      }),
    )
    const batch = await this.access.write(institutionId, actor, async (tx) => {
      // As prévias esquecidas desta escola saem antes (mais de 7 dias).
      await tx.expireImportPreviews(this.previewCutoff())
      const year = await this.yearFor(tx, yearId)
      const planned = await this.plan(tx, year, rows)
      const created = await tx.createBatch({
        schoolYearId: year.id,
        fileName,
        rowCount: planned.rows.length,
        rows: planned.rows,
        createdBy: actor.userId,
      })
      return importBatchView(created, this.seatsView(planned.seats, okRows(planned.rows)))
    })
    this.deps.logger.info('institutions.school.import_previewed', {
      institutionId,
      batchId: batch.id,
      rows: batch.rowCount,
      ok: batch.summary.ok,
      actorId: actor.userId,
    })
    return { batch, ignoredColumns: parsed.ignoredColumns }
  }

  /** A planilha enviada, como está (na prévia, as vagas depois de salvar). */
  batch(
    institutionId: string,
    batchId: string,
    actor: SchoolActor,
  ): Promise<{ batch: SchoolImportBatchView }> {
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => {
      // A prévia de mais de 7 dias chega descartada, já sem os dados dos alunos.
      await tx.expireImportPreviews(this.previewCutoff())
      const found = await tx.findBatch(batchId)
      if (!found) throw new SchoolNotFoundError(MESSAGES.batch)
      const entering = found.status === 'previa' ? okRows(found.rows) : 0
      return { batch: importBatchView(found, this.seatsView(await this.seatState(tx), entering)) }
    })
  }

  /**
   * Salva a planilha: com a trava das vagas da escola e a linha da planilha travadas, decide cada
   * linha de novo com o banco de agora e, para cada linha que entra, cria o cadastro (ou volta o que
   * já existia) e a matrícula `solicitada` na turma, sem passar dos lugares da turma nem das vagas.
   * Salvar de novo devolve a mesma planilha (nada duplica); a mesma planilha enviada de novo dá "já
   * está na escola". Depois de salva, as linhas guardam só o resultado.
   */
  async apply(
    institutionId: string,
    batchId: string,
    actor: SchoolActor,
  ): Promise<{ batch: SchoolImportBatchView }> {
    const result = await this.access.write(institutionId, actor, async (tx) => {
      await tx.lockSeats()
      // A prévia de mais de 7 dias foi descartada e não salva mais (409, como a descartada).
      await tx.expireImportPreviews(this.previewCutoff())
      const batch = await tx.findBatch(batchId, 'update')
      if (!batch) throw new SchoolNotFoundError(MESSAGES.batch)
      if (batch.status === 'aplicada')
        return {
          view: importBatchView(batch, this.seatsView(await this.seatState(tx), 0)),
          entered: null,
        }
      if (batch.status === 'descartada') throw new SchoolConflictError(MESSAGES.batchDiscarded)
      const year = await this.yearFor(tx, batch.schoolYearId, 'share')
      const planned = await this.plan(tx, year, batch.rows, 'share')
      const final: StoredImportRow[] = []
      for (const row of planned.rows) {
        if (row.outcome !== 'ok' || !row.classId || !row.stableKey || !row.nameKey) {
          final.push(row)
          continue
        }
        let registrationId = row.registrationId
        if (registrationId) {
          const found = planned.registrations.get(registrationId)
          await tx.updateRegistration(registrationId, {
            // A planilha com o número da secretaria passa a achar o aluno pelo número.
            ...(row.stableKey.startsWith('ra:') ? { stableKey: row.stableKey } : {}),
            // Achado pelo número, o nome, o nascimento e a chave do nome são os da planilha.
            ...(found ? (importRegistrationRefresh(row, found) ?? {}) : {}),
            className: row.className ?? '',
            classId: row.classId,
            sourceBatchId: batch.id,
            status: 'matriculada',
            ...(row.guardianEmail ? { guardianEmail: row.guardianEmail } : {}),
          })
        } else {
          const created = await tx.createRegistration({
            stableKey: row.stableKey,
            nameKey: row.nameKey,
            fullName: row.fullName ?? '',
            birthDate: row.birthDate ?? '',
            className: row.className ?? '',
            classId: row.classId,
            guardianEmail: row.guardianEmail,
            sourceBatchId: batch.id,
            status: 'matriculada',
          })
          registrationId = created.id
        }
        await tx.createEnrollment({
          classId: row.classId,
          registrationId,
          profileId: null,
          status: 'solicitada',
          activatedAt: null,
        })
        final.push({ ...row, registrationId })
      }
      const updated = await tx.updateBatch(batch.id, {
        status: 'aplicada',
        appliedAt: this.clock(),
        rows: final.map(strippedImportRow),
      })
      if (!updated) throw new SchoolNotFoundError(MESSAGES.batch)
      return {
        view: importBatchView(updated, this.seatsView(await this.seatState(tx), 0)),
        entered: okRows(final),
      }
    })
    if (result.entered !== null)
      this.deps.logger.info('institutions.school.import_applied', {
        institutionId,
        batchId,
        entered: result.entered,
        actorId: actor.userId,
      })
    return { batch: result.view }
  }

  /** Descarta a prévia: nada entra, e as linhas guardam só o resultado. Repetir devolve igual. */
  async discard(
    institutionId: string,
    batchId: string,
    actor: SchoolActor,
  ): Promise<{ batch: SchoolImportBatchView }> {
    const batch = await this.access.write(institutionId, actor, async (tx) => {
      await tx.expireImportPreviews(this.previewCutoff())
      const found = await tx.findBatch(batchId, 'update')
      if (!found) throw new SchoolNotFoundError(MESSAGES.batch)
      if (found.status === 'aplicada') throw new SchoolConflictError(MESSAGES.batchApplied)
      const done =
        found.status === 'descartada'
          ? found
          : await tx.updateBatch(batchId, {
              status: 'descartada',
              rows: found.rows.map(strippedImportRow),
            })
      if (!done) throw new SchoolNotFoundError(MESSAGES.batch)
      return importBatchView(done, this.seatsView(await this.seatState(tx), 0))
    })
    this.deps.logger.info('institutions.school.import_discarded', {
      institutionId,
      batchId,
      actorId: actor.userId,
    })
    return { batch }
  }

  // ── Os alunos (G9) e a matrícula na turma ─────────────────────────────────────────────────

  /**
   * Os alunos com a matrícula de agora e a turma. Sem situação, os que têm matrícula aberta; com
   * `encerrada`, os que saíram (a última matrícula de cada um). Em páginas por nome (200 sem dizer,
   * até 500): `nextCursor` pede a próxima com o mesmo filtro.
   */
  students(
    institutionId: string,
    actor: SchoolActor,
    filter: SchoolStudentsQuery = {},
  ): Promise<SchoolStudentsView> {
    const status = filter.status
    if (status !== undefined && !isSchoolEnrollmentStatus(status))
      throw new SchoolInvalidError(MESSAGES.status)
    const limit = pageSizeOf(filter.limit)
    const after = decodeCursor(filter.cursor)
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => {
      // Um a mais que a página: se vier, há próxima.
      const [records, counts] = await Promise.all([
        tx.students(
          { classId: filter.classId?.toLowerCase(), status },
          { after, limit: limit + 1 },
        ),
        tx.studentCounts(),
      ])
      const page = records.slice(0, limit)
      const last = page.at(-1)?.registration
      const nextCursor =
        records.length > limit && last
          ? encodeCursor({ fullName: last.fullName, id: last.id })
          : null
      return { students: page.map(studentView), counts, nextCursor }
    })
  }

  /**
   * Abre o acesso da matrícula solicitada: ela passa a ocupar uma vaga do contrato (sem vaga livre,
   * 409 `SEATS_FULL`). A ativa devolve igual; a encerrada não volta. Até o E5 (o perfil provisório
   * da escola), quem ativa é a gestão ou a coordenação.
   */
  async activate(
    institutionId: string,
    enrollmentId: string,
    actor: SchoolActor,
  ): Promise<{ student: SchoolStudentView }> {
    const id = enrollmentId.toLowerCase()
    const student = await this.access.write(institutionId, actor, async (tx) => {
      await tx.lockSeats()
      const current = await this.findEnrollment(tx, id, 'update')
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.enrollmentEnded)
      if (current.status === 'solicitada') {
        const contract = await tx.contractInForce()
        if (!contract) throw new SchoolCapacityError('seats', SCHOOL_CAPACITY_MESSAGES.noContract)
        const { used } = await tx.seatCounts()
        if (used >= contract.seats)
          throw new SchoolCapacityError('seats', SCHOOL_CAPACITY_MESSAGES.seatsFull)
        await tx.updateEnrollment(id, ['solicitada'], {
          status: 'ativa',
          activatedAt: this.clock(),
        })
      }
      return this.studentOf(tx, current.registrationId)
    })
    this.deps.logger.info('institutions.school.enrollment_activated', {
      institutionId,
      enrollmentId: id,
      actorId: actor.userId,
    })
    // E5: fora da transação, o perfil do aluno no Auth (a matrícula como chave) e o `profile_id` nas
    // matrículas abertas dele. Sem o Auth, a matrícula continua ativa e ativar de novo tenta outra vez.
    const enrollment = student.enrollment
    let result = student
    if (this.deps.profiles && enrollment?.status === 'ativa' && !enrollment.profileId) {
      const profileId = await this.deps.profiles.ensureProfile(institutionId, {
        id: student.registrationId,
        fullName: student.fullName,
        birthDate: student.birthDate,
      })
      if (profileId) result = { ...student, enrollment: { ...enrollment, profileId } }
    }
    // E6: a vaga no Members (a Jornada e, na turma coberta, a Biblioteca Escolar).
    await this.deps.licenses?.seatRegistrations(institutionId, [student.registrationId])
    return { student: result }
  }

  /**
   * Encerra a matrícula (o aluno saiu da escola): a vaga fica livre no mesmo dia e os registros
   * ficam marcados para sair 90 dias depois de hoje. O cadastro sem outra matrícula aberta é
   * arquivado. A encerrada devolve igual.
   */
  async end(
    institutionId: string,
    enrollmentId: string,
    actor: SchoolActor,
  ): Promise<{ student: SchoolStudentView }> {
    const id = enrollmentId.toLowerCase()
    const student = await this.access.write(institutionId, actor, async (tx) => {
      const current = await this.findEnrollment(tx, id, 'update')
      if (current.status !== 'encerrada') {
        const at = this.clock()
        await tx.updateEnrollment(id, OPEN, {
          status: 'encerrada',
          endedAt: at,
          endedReason: 'saiu_da_escola',
          deleteAfter: schoolRecordsDeleteAfter(saoPauloDayKey(at)),
        })
        await tx.archiveIfNoOpenEnrollment(current.registrationId)
      }
      return this.studentOf(tx, current.registrationId)
    })
    this.deps.logger.info('institutions.school.enrollment_ended', {
      institutionId,
      enrollmentId: id,
      actorId: actor.userId,
    })
    // E5: o aluno saiu da escola: o bilhete aberto, o crachá e a sessão no tablet param no Auth.
    if (this.deps.profiles)
      await this.deps.profiles.revokeLearner(institutionId, student.registrationId)
    // E6: a vaga do perfil no Members fica livre no mesmo dia.
    const ended = student.enrollment?.profileId
    await this.deps.licenses?.seatRegistrations(
      institutionId,
      [student.registrationId],
      ended ? [ended] : [],
    )
    return { student }
  }

  /**
   * Muda o aluno de turma (também para uma turma do ano seguinte, na virada): a matrícula de agora
   * se encerra com `mudou_de_turma` (os registros da turma antiga saem em 90 dias) e uma nova abre
   * na turma pedida com a mesma situação (a ativa continua ocupando a mesma vaga). A turma nova
   * precisa estar ativa e ter lugar (409 `CLASS_FULL`). O cadastro passa a apontar a turma nova
   * (`class_id` e `class_name`). Ordem das travas: as vagas, a turma nova (`for share`), a matrícula
   * (`for update`) e por último o cadastro, a mesma ordem de encerrar o ano (turmas, matrículas,
   * cadastros): as duas ao mesmo tempo esperam uma pela outra, sem se travar.
   */
  async move(
    institutionId: string,
    enrollmentId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<{ student: SchoolStudentView }> {
    const id = enrollmentId.toLowerCase()
    const targetId = classId.toLowerCase()
    const result = await this.access.write(institutionId, actor, async (tx) => {
      await tx.lockSeats()
      const target = await tx.findClass(targetId, 'share')
      if (!target) throw new SchoolNotFoundError(MESSAGES.class)
      const current = await this.findEnrollment(tx, id, 'update')
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.enrollmentEnded)
      if (current.classId === targetId) throw new SchoolConflictError(MESSAGES.sameClass)
      if (target.status === 'encerrada') throw new SchoolConflictError(MESSAGES.classClosed)
      const inClass = (await tx.studentsByClass([targetId])).get(targetId) ?? 0
      if (inClass >= target.capacity)
        throw new SchoolCapacityError(
          'class',
          SCHOOL_CAPACITY_MESSAGES.classFull(target.name, target.capacity),
        )
      const at = this.clock()
      const status = current.status === 'ativa' ? 'ativa' : 'solicitada'
      await tx.updateEnrollment(id, [current.status], {
        status: 'encerrada',
        endedAt: at,
        endedReason: 'mudou_de_turma',
        deleteAfter: schoolRecordsDeleteAfter(saoPauloDayKey(at)),
      })
      const opened = await tx.createEnrollment({
        classId: targetId,
        registrationId: current.registrationId,
        profileId: current.profileId,
        status,
        activatedAt: status === 'ativa' ? at : null,
      })
      // O cadastro acompanha a turma de agora (na mesma transação, depois da matrícula: a ordem de
      // encerrar o ano, que muda as matrículas e só então os cadastros).
      await tx.updateRegistration(current.registrationId, {
        classId: targetId,
        className: target.name,
      })
      return { student: await this.studentOf(tx, current.registrationId), opened: opened.id }
    })
    this.deps.logger.info('institutions.school.enrollment_moved', {
      institutionId,
      enrollmentId: id,
      newEnrollmentId: result.opened,
      classId: targetId,
      actorId: actor.userId,
    })
    // E6: a turma nova pode ter (ou não) a Biblioteca Escolar.
    await this.deps.licenses?.seatRegistrations(institutionId, [result.student.registrationId])
    return { student: result.student }
  }

  /**
   * A planilha das turmas do ano letivo (todas as matrículas, também as encerradas) para a escola
   * guardar: a escola baixa antes de encerrar o ano, e nos 90 dias seguintes também. As tarefas e os
   * resultados entram aqui com o E4.
   */
  exportYear(
    institutionId: string,
    yearId: string,
    actor: SchoolActor,
  ): Promise<{ fileName: string; csv: string }> {
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => {
      const year = await tx.findYear(yearId.toLowerCase())
      if (!year) throw new SchoolNotFoundError(MESSAGES.year)
      const rows = await tx.exportRows(year.id)
      const csv = formatSchoolCsv(
        [
          'Turma',
          'Aluno',
          'Nascimento',
          'E-mail do responsável',
          'Situação',
          'Começou em',
          'Ativa desde',
          'Terminou em',
          'Motivo',
          'Registros saem a partir de',
        ],
        rows.map((row) => [
          row.className,
          row.fullName,
          brDay(row.birthDate),
          row.guardianEmail,
          SCHOOL_ENROLLMENT_STATUS_LABELS[row.status],
          brInstant(row.startedAt),
          brInstant(row.activatedAt),
          brInstant(row.endedAt),
          row.endedReason ? SCHOOL_ENROLLMENT_END_REASON_LABELS[row.endedReason] : null,
          brDay(row.deleteAfter),
        ]),
      )
      const slug =
        year.label
          .normalize('NFD')
          .replace(/\p{M}+/gu, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'ano'
      return { fileName: `turmas-${slug}.csv`, csv }
    })
  }
}
