import {
  formatSchoolCsv,
  isSchoolEnrollmentStatus,
  parseSchoolImportCsv,
  SCHOOL_ENROLLMENT_END_REASON_LABELS,
  SCHOOL_ENROLLMENT_OPEN_STATUSES,
  SCHOOL_ENROLLMENT_STATUS_LABELS,
  SCHOOL_IMPORT_FILE_NAME_MAX,
  type SchoolImportBatchView,
  type SchoolSeatsView,
  type SchoolStudentsView,
  type SchoolStudentView,
  schoolRecordsDeleteAfter,
  schoolSeatsView,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { InstitutionsGateway } from '../domain/invitation'
import {
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolRowLock,
  type SchoolTenantRepository,
  type SchoolTenantTx,
  type SchoolYearRecord,
} from '../domain/school'
import {
  type ClassEnrollmentRecord,
  importBatchView,
  planSchoolImportRows,
  SCHOOL_CAPACITY_MESSAGES,
  SchoolCapacityError,
  type StoredImportRow,
  strippedImportRow,
  studentView,
} from '../domain/school-students'
import { ORGANIZERS, SchoolAccess } from './school-access'

// Sistema Zero Escola, lote E3 (04/12/2026): os alunos da escola (G9), a planilha da secretaria (G8)
// e a matrícula na turma (G7). Só a gestão e a coordenação. Toda leitura e escrita passa pela
// `SchoolAccess` (o convite aceito no banco a cada pedido; nas escritas, o vínculo no auth antes).
// As contas de vaga e de lugar na turma rodam com a trava das vagas da escola, na mesma transação
// que grava. Fica para depois: o perfil provisório, o bilhete e o crachá (E5) e a vaga no Members
// (E6).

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
} as const

const OPEN = SCHOOL_ENROLLMENT_OPEN_STATUSES

export interface SchoolStudentsServiceDeps {
  tenant: (institutionId: string) => SchoolTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'>
  logger: Logger
  clock?: () => Date
}

export interface SchoolImportInput {
  fileName?: string
  csv?: string
  schoolYearId?: string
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
  ): Promise<{ rows: StoredImportRow[]; seats: SeatState }> {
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
    return { rows: planned, seats }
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
          await tx.updateRegistration(registrationId, {
            // A planilha com o número da secretaria passa a achar o aluno pelo número.
            ...(row.stableKey.startsWith('ra:') ? { stableKey: row.stableKey } : {}),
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
   * `encerrada`, os que saíram (a última matrícula de cada um).
   */
  students(
    institutionId: string,
    actor: SchoolActor,
    filter: { classId?: string; status?: string } = {},
  ): Promise<SchoolStudentsView> {
    const status = filter.status
    if (status !== undefined && !isSchoolEnrollmentStatus(status))
      throw new SchoolInvalidError(MESSAGES.status)
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => {
      const [records, counts] = await Promise.all([
        tx.students({ classId: filter.classId?.toLowerCase(), status }),
        tx.studentCounts(),
      ])
      return { students: records.map(studentView), counts }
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
    return { student }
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
    return { student }
  }

  /**
   * Muda o aluno de turma (também para uma turma do ano seguinte, na virada): a matrícula de agora
   * se encerra com `mudou_de_turma` (os registros da turma antiga saem em 90 dias) e uma nova abre
   * na turma pedida com a mesma situação (a ativa continua ocupando a mesma vaga). A turma nova
   * precisa estar ativa e ter lugar (409 `CLASS_FULL`). Ordem das travas: as vagas, a turma nova
   * (`for share`) e só então a matrícula (`for update`), a mesma ordem de encerrar o ano (turmas
   * antes das matrículas): as duas ao mesmo tempo esperam uma pela outra, sem se travar.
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
      return { student: await this.studentOf(tx, current.registrationId), opened: opened.id }
    })
    this.deps.logger.info('institutions.school.enrollment_moved', {
      institutionId,
      enrollmentId: id,
      newEnrollmentId: result.opened,
      classId: targetId,
      actorId: actor.userId,
    })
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
