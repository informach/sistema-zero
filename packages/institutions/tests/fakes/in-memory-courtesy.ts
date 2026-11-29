import {
  CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES,
  COURTESY_MAX_SLOTS,
  type CodePlanPayerCandidate,
  type CourtesyEndReason,
  courtesySlots,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { InstitutionCourtesyService } from '../../src/application/institution-courtesy.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import {
  type CourtesyAdminBoard,
  type CourtesyBoard,
  CourtesyConflictError,
  type CourtesyCountRecord,
  type CourtesyCycleItem,
  type CourtesyGrantInput,
  type CourtesyGrantOutcome,
  type CourtesyGrantRecord,
  type CourtesyInstitution,
  type CourtesyListItem,
  type CourtesyRecord,
  type CourtesyRepository,
  type CourtesyTenantRepository,
  type InsertIndicatedResult,
  type NewCourtesy,
} from '../../src/domain/courtesy'
import {
  CheckViolation,
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  type InMemoryInvitationStore,
  type InMemoryStaffRepository,
  silentLogger,
} from './in-memory'
import { inMemoryIdentity } from './in-memory-identity'

const OPEN = new Set<string>(['indicada', 'ativa'])
const ELIGIBLE = new Set<string>(CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES)
const MONTH = /^[0-9]{4}-(0[1-9]|1[0-2])$/

/** Os CHECKs de regra da tabela `courtesies` (a mesma régua da migration 0005). */
function assertCourtesyRules(row: CourtesyRecord): void {
  if (!(row.slot >= 1 && row.slot <= COURTESY_MAX_SLOTS))
    throw new CheckViolation('courtesies_slot_check')
  if (row.email !== row.email.toLowerCase() || row.email.indexOf('@') < 1)
    throw new CheckViolation('courtesies_email_check')
  if (row.childName.trim().length < 3) throw new CheckViolation('courtesies_child_name_check')
  if (row.grantedMonth !== null && !MONTH.test(row.grantedMonth))
    throw new CheckViolation('courtesies_granted_month_check')
  if (
    row.status === 'ativa' &&
    (row.accountId === null ||
      row.enrollmentId === null ||
      row.acceptedAt === null ||
      row.grantedMonth === null ||
      row.accessUntil === null)
  )
    throw new CheckViolation('courtesies_active_check')
  const final = row.status === 'encerrada' || row.status === 'cancelada'
  if (final !== (row.endedAt !== null) || final !== (row.endedReason !== null))
    throw new CheckViolation('courtesies_ended_check')
  if ((row.grantedMonth === null) !== (row.accessUntil === null))
    throw new CheckViolation('courtesies_granted_check')
}

/**
 * As cortesias em memória, com as regras do banco que importam aqui: os quatro únicos parciais das
 * abertas (vaga, e-mail, conta e inscrição, lançando `CourtesyConflictError`), os CHECKs, a FK
 * composta (a inscrição precisa ser da mesma instituição), a PK do mês liberado e o espaço de uma
 * instituição sem ver as cortesias de outra (a política de linha). Entre ler e gravar a indicação há
 * uma volta no laço de eventos: duas indicações ao mesmo tempo leem a mesma foto, como no banco.
 */
export class InMemoryCourtesyStore implements CourtesyRepository {
  readonly rows: CourtesyRecord[] = []
  readonly grants: CourtesyGrantRecord[] = []
  readonly counts = new Map<string, CourtesyCountRecord>()
  /** Quantas vezes a contagem leu as inscrições candidatas (para provar que não reconta). */
  payerCandidateReads = 0
  private seq = 0

  constructor(
    readonly staff: InMemoryStaffRepository,
    readonly enrollments: InMemoryEnrollmentStore,
    readonly clock: () => Date = () => new Date(),
  ) {}

  id(): string {
    this.seq += 1
    return `cccccccc-cccc-4ccc-8ccc-${String(this.seq).padStart(12, '0')}`
  }

  tenant(institutionId: string): CourtesyTenantRepository {
    return new InMemoryCourtesyTenant(this, institutionId)
  }

  now(): string {
    return this.clock().toISOString()
  }

  /** Uma contagem do dia já gravada (para montar o cenário). */
  setCount(institutionId: string, payingFamilies: number, countedOn = '2026-12-01'): void {
    this.counts.set(institutionId, {
      institutionId,
      payingFamilies,
      countedOn,
      countedAt: this.now(),
    })
  }

  /** Confere os CHECKs, a FK composta e os únicos parciais antes de gravar. */
  private assertWritable(candidate: CourtesyRecord): void {
    assertCourtesyRules(candidate)
    if (candidate.enrollmentId !== null) {
      const enrollment = this.enrollments.rows.find((r) => r.id === candidate.enrollmentId)
      if (!enrollment || enrollment.institutionId !== candidate.institutionId)
        throw new CheckViolation('courtesies_enrollment_fk')
    }
    if (!OPEN.has(candidate.status)) return
    for (const other of this.rows) {
      if (other.id === candidate.id || !OPEN.has(other.status)) continue
      const same = other.institutionId === candidate.institutionId
      if (same && other.slot === candidate.slot) throw new CourtesyConflictError('slot')
      if (same && other.email === candidate.email) throw new CourtesyConflictError('email')
      if (same && candidate.accountId !== null && other.accountId === candidate.accountId)
        throw new CourtesyConflictError('account')
      if (candidate.enrollmentId !== null && other.enrollmentId === candidate.enrollmentId)
        throw new CourtesyConflictError('enrollment')
    }
  }

  insert(row: CourtesyRecord): CourtesyRecord {
    this.assertWritable(row)
    this.rows.push(row)
    return { ...row }
  }

  /** Grava a mudança conferindo as regras (como o UPDATE do banco). */
  write(row: CourtesyRecord, patch: Partial<CourtesyRecord>): CourtesyRecord {
    const candidate = { ...row, ...patch, updatedAt: this.now() }
    this.assertWritable(candidate)
    Object.assign(row, candidate)
    return { ...row }
  }

  institutionOf(id: string): CourtesyInstitution | null {
    const found = this.staff.institutions.get(id)
    return found
      ? {
          id: found.id,
          name: found.name,
          kind: found.kind,
          status: found.status,
          contractModes: [...found.contractModes],
        }
      : null
  }

  oldestActiveCode(institutionId: string): string | null {
    const code = [...this.staff.codes.values()].find(
      (c) => c.institutionId === institutionId && c.status === 'active',
    )
    return code?.code ?? null
  }

  /** A posição da `ativa` entre as ativas da instituição, pela vaga (o `dense_rank`). */
  rankOf(row: CourtesyRecord): number | null {
    if (row.status !== 'ativa') return null
    const actives = this.rows
      .filter((r) => r.institutionId === row.institutionId && r.status === 'ativa')
      .sort((a, b) => a.slot - b.slot)
    return actives.findIndex((r) => r.id === row.id) + 1
  }

  itemOf(row: CourtesyRecord): CourtesyListItem {
    const enrollment = row.enrollmentId
      ? this.enrollments.rows.find((r) => r.id === row.enrollmentId)
      : undefined
    return {
      courtesy: { ...row },
      enrollment: enrollment
        ? {
            id: enrollment.id,
            accountId: enrollment.accountId,
            childName: enrollment.childName,
            status: enrollment.status,
          }
        : null,
      rank: this.rankOf(row),
    }
  }

  /** As abertas pela vaga e as 10 últimas fechadas de uma instituição. */
  itemsOf(institutionId: string): CourtesyListItem[] {
    const own = this.rows.filter((r) => r.institutionId === institutionId)
    const open = own.filter((r) => OPEN.has(r.status)).sort((a, b) => a.slot - b.slot)
    const closed = own
      .filter((r) => !OPEN.has(r.status))
      .sort((a, b) => (b.endedAt ?? '').localeCompare(a.endedAt ?? ''))
      .slice(0, 10)
    return [...open, ...closed].map((r) => this.itemOf(r))
  }

  boardOf(institutionId: string): CourtesyBoard | null {
    const institution = this.institutionOf(institutionId)
    if (!institution) return null
    return {
      institution,
      count: this.counts.get(institutionId) ?? null,
      oldestActiveCode: this.oldestActiveCode(institutionId),
      items: this.itemsOf(institutionId),
    }
  }

  async listPayerCandidates(
    afterAccountId: string | null,
    accountLimit: number,
  ): Promise<CodePlanPayerCandidate[]> {
    this.payerCandidateReads += 1
    const eligible = this.enrollments.rows.filter((r) => ELIGIBLE.has(r.status))
    const accounts = [...new Set(eligible.map((r) => r.accountId))]
      .filter((id) => afterAccountId === null || id > afterAccountId)
      .sort()
      .slice(0, accountLimit)
    const wanted = new Set(accounts)
    return eligible
      .filter((r) => wanted.has(r.accountId))
      .sort(
        (a, b) =>
          a.accountId.localeCompare(b.accountId) ||
          (a.confirmedAt ?? '').localeCompare(b.confirmedAt ?? '') ||
          a.id.localeCompare(b.id),
      )
      .map((r) => ({
        accountId: r.accountId,
        institutionId: r.institutionId,
        enrollmentId: r.id,
        confirmedAt: r.confirmedAt ?? '',
        paidHere: this.enrollments.plans.some(
          (p) => p.enrollmentId === r.id && p.source === 'pagamento',
        ),
      }))
  }

  async writeCounts(counts: ReadonlyMap<string, number>, countedOn: string): Promise<number> {
    let written = 0
    // Todas as instituições: sem o modo `codigo`, zero (como o SQL).
    for (const institution of this.staff.institutions.values()) {
      this.counts.set(institution.id, {
        institutionId: institution.id,
        payingFamilies: institution.contractModes.includes('codigo')
          ? (counts.get(institution.id) ?? 0)
          : 0,
        countedOn,
        countedAt: this.now(),
      })
      written += 1
    }
    return written
  }

  async latestCountedOn(): Promise<string | null> {
    const days = [...this.counts.values()].map((c) => c.countedOn).sort()
    return days.at(-1) ?? null
  }

  async findOpenFor(institutionId: string, email: string): Promise<CourtesyRecord | null> {
    const row = this.rows.find(
      (r) => r.institutionId === institutionId && r.email === email && OPEN.has(r.status),
    )
    return row ? { ...row } : null
  }

  async bind(
    courtesyId: string,
    accountId: string,
    enrollmentId: string,
  ): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    if (
      row?.status !== 'indicada' ||
      (row.accountId !== null && row.accountId !== accountId) ||
      (row.enrollmentId !== null && row.enrollmentId !== enrollmentId)
    )
      return null
    return this.write(row, { accountId, enrollmentId })
  }

  async ensureGrantRow(input: CourtesyGrantInput): Promise<CourtesyGrantRecord> {
    let row = this.grants.find((g) => g.courtesyId === input.courtesyId && g.month === input.month)
    if (!row) {
      if (!MONTH.test(input.month)) throw new CheckViolation('courtesy_grants_month_check')
      row = {
        courtesyId: input.courtesyId,
        institutionId: input.institutionId,
        month: input.month,
        sourceId: input.sourceId,
        deliveryId: input.deliveryId,
        expiresAt: input.expiresAt.toISOString(),
        status: 'pendente',
        attempts: 0,
        lastStatus: null,
        grantedAt: null,
        createdAt: this.now(),
        updatedAt: this.now(),
      }
      this.grants.push(row)
    }
    return { ...row }
  }

  async markGrant(
    courtesyId: string,
    month: string,
    result: { outcome: CourtesyGrantOutcome; httpStatus: number; countAttempt?: boolean },
  ): Promise<CourtesyGrantRecord | null> {
    const row = this.grants.find((g) => g.courtesyId === courtesyId && g.month === month)
    if (row?.status !== 'pendente') return null
    Object.assign(row, {
      status: result.outcome,
      attempts: result.countAttempt === false ? row.attempts : row.attempts + 1,
      lastStatus: result.httpStatus,
      grantedAt: result.outcome === 'liberada' ? this.now() : null,
      updatedAt: this.now(),
    })
    return { ...row }
  }

  async discardPendingGrant(courtesyId: string, month: string): Promise<boolean> {
    const index = this.grants.findIndex(
      (g) => g.courtesyId === courtesyId && g.month === month && g.status === 'pendente',
    )
    if (index < 0) return false
    this.grants.splice(index, 1)
    return true
  }

  async stopRenewalBySystem(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    if (row?.status !== 'ativa' || row.renewalStoppedAt !== null) return null
    return this.write(row, { renewalStoppedAt: at.toISOString() })
  }

  async recordGrantedMonth(
    courtesyId: string,
    month: string,
    accessUntil: Date,
  ): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    if (!row || !OPEN.has(row.status)) return null
    if (row.grantedMonth !== null && row.grantedMonth >= month) return null
    return this.write(row, {
      grantedMonth: month,
      accessUntil: accessUntil.toISOString(),
      endingNotifiedAt: null,
    })
  }

  async activate(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    if (
      row?.status !== 'indicada' ||
      row.accountId === null ||
      row.enrollmentId === null ||
      row.grantedMonth === null
    )
      return null
    return this.write(row, { status: 'ativa', acceptedAt: at.toISOString() })
  }

  async findById(courtesyId: string): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    return row ? { ...row } : null
  }

  async listCycleWork(): Promise<CourtesyCycleItem[]> {
    return this.rows
      .filter((r) => r.status === 'ativa' || (r.status === 'indicada' && r.enrollmentId !== null))
      .sort((a, b) => a.institutionId.localeCompare(b.institutionId) || a.slot - b.slot)
      .flatMap((r) => {
        const institution = this.institutionOf(r.institutionId)
        if (!institution) return []
        return [
          {
            ...this.itemOf(r),
            institution,
            payingFamilies: this.counts.get(r.institutionId)?.payingFamilies ?? 0,
          },
        ]
      })
  }

  async listPendingGrants(): Promise<CourtesyGrantRecord[]> {
    return this.grants
      .filter((g) => {
        const courtesy = this.rows.find((r) => r.id === g.courtesyId)
        return g.status === 'pendente' && courtesy !== undefined && OPEN.has(courtesy.status)
      })
      .map((g) => ({ ...g }))
  }

  async markEndingNotified(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    if (row?.status !== 'ativa' || row.endingNotifiedAt !== null) return null
    return this.write(row, { endingNotifiedAt: at.toISOString() })
  }

  async end(
    courtesyId: string,
    from: 'indicada' | 'ativa',
    reason: CourtesyEndReason,
    at: Date,
  ): Promise<CourtesyRecord | null> {
    const row = this.rows.find((r) => r.id === courtesyId)
    if (row?.status !== from) return null
    return this.write(row, {
      status: from === 'ativa' ? 'encerrada' : 'cancelada',
      endedAt: at.toISOString(),
      endedReason: reason,
    })
  }

  async expireInvites(now: Date): Promise<number> {
    let expired = 0
    for (const row of this.rows) {
      const released = this.grants.some((g) => g.courtesyId === row.id && g.status === 'liberada')
      if (
        row.status === 'indicada' &&
        row.grantedMonth === null &&
        !released &&
        Date.parse(row.inviteExpiresAt) < now.getTime()
      ) {
        this.write(row, { status: 'cancelada', endedAt: now.toISOString(), endedReason: 'prazo' })
        expired += 1
      }
    }
    return expired
  }

  async adminBoard(institutionId: string): Promise<CourtesyAdminBoard | null> {
    const board = this.boardOf(institutionId)
    if (!board) return null
    return {
      ...board,
      grants: this.grants
        .filter((g) => g.institutionId === institutionId)
        .sort((a, b) => a.month.localeCompare(b.month))
        .map((g) => ({ ...g })),
    }
  }
}

/** O espaço de UMA instituição: só as cortesias dela (a política de linha). */
class InMemoryCourtesyTenant implements CourtesyTenantRepository {
  constructor(
    private readonly store: InMemoryCourtesyStore,
    readonly institutionId: string,
  ) {}

  private own(id: string): CourtesyRecord | undefined {
    return this.store.rows.find((r) => r.id === id && r.institutionId === this.institutionId)
  }

  async board(): Promise<CourtesyBoard | null> {
    return this.store.boardOf(this.institutionId)
  }

  async find(courtesyId: string): Promise<CourtesyRecord | null> {
    const row = this.own(courtesyId)
    return row ? { ...row } : null
  }

  async insertIndicated(input: NewCourtesy): Promise<InsertIndicatedResult> {
    const slots = courtesySlots(this.store.counts.get(this.institutionId)?.payingFamilies ?? 0)
    const open = this.store.rows.filter(
      (r) => r.institutionId === this.institutionId && OPEN.has(r.status),
    )
    if (open.some((r) => r.email === input.email)) return { outcome: 'exists' }
    if (open.length >= slots) return { outcome: 'no-slot' }
    const taken = new Set(open.map((r) => r.slot))
    let slot = 1
    while (taken.has(slot)) slot += 1
    if (slot > slots) return { outcome: 'no-slot' }
    // Uma volta no laço de eventos entre ler e gravar (a corrida de duas indicações).
    await Promise.resolve()
    const now = this.store.now()
    const courtesy = this.store.insert({
      id: this.store.id(),
      institutionId: this.institutionId,
      slot,
      status: 'indicada',
      email: input.email,
      childName: input.childName,
      indicatedVia: input.indicatedVia,
      indicatedBy: input.indicatedBy,
      indicatedByName: input.indicatedByName,
      indicatedAt: now,
      inviteExpiresAt: input.inviteExpiresAt.toISOString(),
      accountId: null,
      enrollmentId: null,
      acceptedAt: null,
      grantedMonth: null,
      accessUntil: null,
      renewalStoppedAt: null,
      renewalStoppedBy: null,
      endingNotifiedAt: null,
      endedAt: null,
      endedReason: null,
      createdAt: now,
      updatedAt: now,
    })
    return { outcome: 'inserted', courtesy }
  }

  async cancel(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    const row = this.own(courtesyId)
    if (row?.status !== 'indicada') return null
    return this.store.write(row, {
      status: 'cancelada',
      endedAt: at.toISOString(),
      endedReason: 'cancelada',
    })
  }

  async stopRenewal(courtesyId: string, actorId: string, at: Date): Promise<CourtesyRecord | null> {
    const row = this.own(courtesyId)
    if (row?.status !== 'ativa' || row.renewalStoppedAt !== null) return null
    return this.store.write(row, {
      renewalStoppedAt: at.toISOString(),
      renewalStoppedBy: actorId,
    })
  }
}

/** A trava do ciclo em memória: `held` simula outra réplica com a trava. */
export class FakeCycleLock {
  held = false
  runs = 0
  readonly lock = async (work: () => Promise<void>): Promise<boolean> => {
    if (this.held) return false
    this.held = true
    try {
      this.runs += 1
      await work()
    } finally {
      this.held = false
    }
    return true
  }
}

/** Um logger que guarda tudo (para conferir o que vai e o que nunca vai ao log). */
export class RecordingLogger implements Logger {
  readonly entries: { level: string; event: string; data: unknown }[] = []
  debug = (event: string, data?: unknown) => this.entries.push({ level: 'debug', event, data })
  info = (event: string, data?: unknown) => this.entries.push({ level: 'info', event, data })
  warn = (event: string, data?: unknown) => this.entries.push({ level: 'warn', event, data })
  error = (event: string, data?: unknown) => this.entries.push({ level: 'error', event, data })
}

/**
 * O serviço da cortesia (e o da inscrição) sobre as lojas em memória, com um relógio mutável.
 */
export function inMemoryCourtesies(opts: {
  staff: InMemoryStaffRepository
  invitations: InMemoryInvitationStore
  gateway?: FakeInstitutionsGateway
  now?: { value: Date }
  kidsCommunityUrl?: string | null
  logger?: Logger
  enrollmentStore?: InMemoryEnrollmentStore
  grantsPerCycle?: number
}) {
  const gateway = opts.gateway ?? new FakeInstitutionsGateway()
  const now = opts.now ?? { value: new Date('2026-12-01T15:00:00Z') }
  const clock = () => now.value
  const logger = opts.logger ?? silentLogger
  const enrollmentStore =
    opts.enrollmentStore ?? new InMemoryEnrollmentStore(opts.staff, opts.invitations)
  const store = new InMemoryCourtesyStore(opts.staff, enrollmentStore, clock)
  const lock = new FakeCycleLock()
  const enrollments = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(enrollmentStore, gateway, clock),
    repo: enrollmentStore,
    tenant: (id) => enrollmentStore.tenant(id),
    gateway,
    logger,
    clock,
    courtesyOffer: (institutionId, account) => service.familyOffer(institutionId, account),
  })
  const service: InstitutionCourtesyService = new InstitutionCourtesyService({
    repo: store,
    tenant: (id) => store.tenant(id),
    staff: opts.staff,
    enrollmentRepo: enrollmentStore,
    enrollments,
    gateway,
    kidsCommunityUrl:
      opts.kidsCommunityUrl === undefined ? 'https://kids.exemplo.com.br' : opts.kidsCommunityUrl,
    lock: lock.lock,
    logger,
    clock,
    grantsPerCycle: opts.grantsPerCycle,
  })
  return { service, enrollments, store, enrollmentStore, gateway, lock, now }
}
