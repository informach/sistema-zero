import { DomainError, ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyScholarshipViewSchema,
  type ScholarshipAwardAdminView,
  ScholarshipAwardAdminViewSchema,
  type ScholarshipAwardListQuery,
  ScholarshipAwardRestrictedViewSchema,
  ScholarshipFinanceSummarySchema,
  ScholarshipHistoryEntrySchema,
  type ScholarshipOperationKind,
  type ScholarshipProgramView,
  ScholarshipProgramViewSchema,
} from '@sistemazero/core/scholarships'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  ResolvedStaffAccessRightsAuthorization,
  StaffAccessRightsRequest,
} from '@sistemazero/core/staff'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, asc, desc, eq, gt, inArray, lte, or, sql } from 'drizzle-orm'
import type { z } from 'zod'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import type {
  ClaimedScholarshipNotification,
  ScholarshipNotificationKind,
  ScholarshipRepository,
} from '../../../domain/ports/scholarship-repository.port'
import {
  assertDistinctApprover,
  budgetReservation,
  expiringFrom,
  refundable,
  renewalsAllowed,
  scholarshipCovers,
  scholarshipErrors,
  scholarshipGrants,
  scholarshipPeriod,
  scopeCapacity,
} from '../../../domain/scholarships/scholarship-program'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { applyAccessSourceInTransaction } from './access-rights.repository'
import { withAccessRightsAdminContext } from './access-rights-admin-context'
import {
  type AccessSourceTransaction,
  lockAccessOperations,
  lockSource,
} from './access-source-ledger'
import type { Database } from './db'
import { allocateProfileInSource, lockProfileAllocation } from './profile-allocation-state'
import {
  scholarshipAwardNotes,
  scholarshipAwardPeriods,
  scholarshipAwards,
  scholarshipBudgetReservations,
  scholarshipBudgets,
  scholarshipNotifications,
  scholarshipOperations,
  scholarshipPrograms,
} from './schema'
import { assertScholarshipLibrary, readScholarshipLibraries } from './scholarship-library-state'

type Tx = AccessSourceTransaction
type AwardRow = typeof scholarshipAwards.$inferSelect
type ProgramRow = typeof scholarshipPrograms.$inferSelect
type BudgetRow = typeof scholarshipBudgets.$inferSelect
type Reader = Pick<Database, 'select'>
const CLOSED_STATES = ['rejected', 'canceled', 'revoked', 'ended'] as const
const DAY = 86_400_000

function validClock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio das bolsas inválido.')
}

function encodeCursor(row: Pick<AwardRow, 'updatedAt' | 'id'>) {
  return Buffer.from(JSON.stringify([row.updatedAt.toISOString(), row.id])).toString('base64url')
}
function decodeCursor(cursor: string | undefined) {
  if (!cursor) return null
  let parts: unknown
  try {
    parts = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
  } catch {
    throw new ValidationError('Cursor de bolsas inválido.')
  }
  const [at, id] = Array.isArray(parts) ? parts : []
  const date = new Date(String(at)),
    parsed = IdentityUuidSchema.safeParse(id)
  if (!parsed.success || !Number.isFinite(date.getTime()))
    throw new ValidationError('Cursor de bolsas inválido.')
  return { at: date, id: parsed.data }
}

/** Erro de gravação sem a consulta nem os parâmetros (que podem trazer texto restrito). */
class ScholarshipStorageError extends Error {
  constructor(code: string | null) {
    super(`Falha ao gravar a bolsa${code ? ` (${code})` : ''}.`)
    this.name = 'ScholarshipStorageError'
  }
}

function sanitized(error: unknown) {
  if (error instanceof DomainError || error instanceof ForbiddenError) return error
  const nested = (error as { cause?: { code?: unknown }; code?: unknown } | null) ?? null
  const code = nested?.cause?.code ?? nested?.code
  return new ScholarshipStorageError(
    typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code) ? code : null,
  )
}

type OperationMeta = {
  operationId: string
  kind: ScholarshipOperationKind
  actorUserId: string
  target: Record<string, unknown>
}

function operationHash(meta: OperationMeta) {
  return sha256Hex(
    JSON.stringify({ kind: meta.kind, actor: meta.actorUserId, target: meta.target }),
  )
}

/** Alvos do hash: só o pedido do cliente e o ator; nada que o servidor descobre depois. */
const targets = {
  nominate: (input: {
    programId: string
    profileIds: readonly string[]
    justification: string
  }) => ({
    programId: input.programId,
    profileIds: [...input.profileIds],
    justification: sha256Hex(input.justification),
  }),
  approve: (awardId: string, input: { expectedVersion: number }) => ({
    awardId,
    expectedVersion: input.expectedVersion,
  }),
  renew: (awardId: string, input: { expectedVersion: number; reason: string }) => ({
    awardId,
    expectedVersion: input.expectedVersion,
    reason: sha256Hex(input.reason),
  }),
}

function sourceOf(awardId: string, version: number) {
  return { kind: 'scholarship' as const, id: awardId, version }
}

/** Ativa, programa aberto, renovações restantes e o período atual em curso (nada já renovado). */
function renewableOf(award: AwardRow, programState: string, now: Date) {
  return (
    award.state === 'active' &&
    programState === 'active' &&
    award.renewalsUsed < renewalsAllowed(award.renewal) &&
    award.periodStartsAt !== null &&
    award.periodEndsAt !== null &&
    award.periodStartsAt.getTime() <= now.getTime() &&
    now.getTime() < award.periodEndsAt.getTime()
  )
}

function adminView(
  award: AwardRow,
  program: Pick<ProgramRow, 'name' | 'state'>,
  now: Date,
): ScholarshipAwardAdminView {
  return ScholarshipAwardAdminViewSchema.parse({
    id: award.id,
    programId: award.programId,
    programName: program.name,
    familyId: award.familyId,
    profileIds: award.profileIds,
    scope: award.scope,
    renewal: award.renewal,
    state: award.state,
    version: award.version,
    requestedBy: award.requestedBy,
    decidedBy: award.decidedBy,
    decidedAt: award.decidedAt?.toISOString() ?? null,
    period:
      award.periodIndex !== null && award.periodStartsAt && award.periodEndsAt
        ? {
            index: award.periodIndex,
            startsAt: award.periodStartsAt.toISOString(),
            endsAt: award.periodEndsAt.toISOString(),
          }
        : null,
    renewalsUsed: award.renewalsUsed,
    renewable: renewableOf(award, program.state, now),
    createdAt: award.createdAt.toISOString(),
    updatedAt: award.updatedAt.toISOString(),
  })
}

function budgetView(row: BudgetRow) {
  return {
    id: row.id,
    programId: row.programId,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    placesLimit: row.placesLimit,
    amountLimitCents: row.amountLimitCents,
    awardValueCents: row.awardValueCents,
    placesReserved: row.placesReserved,
    amountReservedCents: row.amountReservedCents,
    version: row.version,
  }
}

async function programCounts(tx: Reader, programIds: readonly string[]) {
  const counts = new Map<string, { pending: number; active: number }>()
  for (const id of programIds) counts.set(id, { pending: 0, active: 0 })
  if (!programIds.length) return counts
  const rows = await tx
    .select({
      programId: scholarshipAwards.programId,
      state: scholarshipAwards.state,
      count: sql<number>`count(*)::int`,
    })
    .from(scholarshipAwards)
    .where(
      and(
        inArray(scholarshipAwards.programId, [...programIds]),
        inArray(scholarshipAwards.state, ['pending', 'active']),
      ),
    )
    .groupBy(scholarshipAwards.programId, scholarshipAwards.state)
  for (const row of rows) {
    const entry = counts.get(row.programId)
    if (entry && (row.state === 'pending' || row.state === 'active')) entry[row.state] = row.count
  }
  return counts
}

async function programViews(tx: Reader, programs: readonly ProgramRow[]) {
  const ids = programs.map((program) => program.id)
  const budgets = ids.length
    ? await tx
        .select()
        .from(scholarshipBudgets)
        .where(inArray(scholarshipBudgets.programId, ids))
        .orderBy(asc(scholarshipBudgets.startsOn))
    : []
  const counts = await programCounts(tx, ids)
  return programs.map(
    (program): ScholarshipProgramView =>
      ScholarshipProgramViewSchema.parse({
        id: program.id,
        owner:
          program.ownerKind === 'platform'
            ? { kind: 'platform' }
            : { kind: 'institution', institutionId: program.ownerInstitutionId },
        name: program.name,
        criteria: program.criteria,
        eligibility: program.eligibility,
        scope: program.scope,
        renewal: program.renewal,
        state: program.state,
        version: program.version,
        budgets: budgets.filter((budget) => budget.programId === program.id).map(budgetView),
        counts: counts.get(program.id) ?? { pending: 0, active: 0 },
        createdAt: program.createdAt.toISOString(),
        updatedAt: program.updatedAt.toISOString(),
      }),
  )
}

async function programView(tx: Tx, programId: string) {
  const [program] = await tx
    .select()
    .from(scholarshipPrograms)
    .where(eq(scholarshipPrograms.id, programId))
  if (!program) throw scholarshipErrors.notFound()
  const [view] = await programViews(tx, [program])
  return view as ScholarshipProgramView
}

async function lockProgram(tx: Tx, programId: string, mode: 'update' | 'share') {
  const query = tx.select().from(scholarshipPrograms).where(eq(scholarshipPrograms.id, programId))
  const [program] = await (mode === 'update' ? query.for('update') : query.for('share'))
  if (!program) throw scholarshipErrors.notFound()
  return program
}

async function lockAward(tx: Tx, awardId: string, expectedVersion: number) {
  const [award] = await tx
    .select()
    .from(scholarshipAwards)
    .where(eq(scholarshipAwards.id, awardId))
    .for('update')
  if (!award) throw scholarshipErrors.notFound()
  if (award.version !== expectedVersion) throw scholarshipErrors.version()
  return award
}

/** Orçamento cujo dia civil de início (São Paulo) cobre o período, travado para a reserva. */
async function lockCoveringBudget(tx: Tx, programId: string, startsAt: Date) {
  const day = saoPauloDayKey(startsAt)
  const [budget] = await tx
    .select()
    .from(scholarshipBudgets)
    .where(
      and(
        eq(scholarshipBudgets.programId, programId),
        lte(scholarshipBudgets.startsOn, day),
        gt(scholarshipBudgets.endsOn, day),
      ),
    )
    .for('update')
  if (!budget)
    throw scholarshipErrors.budget('Nenhum orçamento do programa cobre o início do período.')
  return budget
}

async function reserve(
  tx: Tx,
  input: { budget: BudgetRow; awardId: string; periodIndex: number },
  now: Date,
) {
  const reservation = budgetReservation(input.budget)
  if (!reservation) throw scholarshipErrors.budget()
  await tx
    .update(scholarshipBudgets)
    .set({
      placesReserved: input.budget.placesReserved + reservation.places,
      amountReservedCents: input.budget.amountReservedCents + reservation.amountCents,
      version: input.budget.version + 1,
      updatedAt: now,
    })
    .where(eq(scholarshipBudgets.id, input.budget.id))
  await tx.insert(scholarshipBudgetReservations).values({
    id: stableAccessId('scholarship-reservation', input.awardId, String(input.periodIndex)),
    budgetId: input.budget.id,
    awardId: input.awardId,
    periodIndex: input.periodIndex,
    places: reservation.places,
    amountCents: reservation.amountCents,
    state: 'consumed',
    createdAt: now,
  })
}

async function note(
  tx: Tx,
  input: {
    operationId: string
    awardId: string
    kind: 'nomination' | 'rejection' | 'cancellation' | 'revocation' | 'renewal'
    text: string
    actorUserId: string
  },
  now: Date,
) {
  await tx.insert(scholarshipAwardNotes).values({
    id: stableAccessId('scholarship-note', input.operationId),
    awardId: input.awardId,
    kind: input.kind,
    text: input.text,
    authorUserId: input.actorUserId,
    createdAt: now,
  })
}

async function notify(
  tx: Tx,
  input: { awardId: string; periodIndex: number; kind: ScholarshipNotificationKind },
  now: Date,
) {
  await tx
    .insert(scholarshipNotifications)
    .values({
      id: stableAccessId(
        'scholarship-notification',
        input.awardId,
        `${input.periodIndex}`,
        input.kind,
      ),
      awardId: input.awardId,
      periodIndex: input.periodIndex,
      kind: input.kind,
      state: 'pending',
      nextAttemptAt: now,
      createdAt: now,
    })
    .onConflictDoNothing()
}

async function awardResult(tx: Tx, awardId: string, now: Date) {
  const [row] = await tx
    .select({
      award: scholarshipAwards,
      name: scholarshipPrograms.name,
      state: scholarshipPrograms.state,
    })
    .from(scholarshipAwards)
    .innerJoin(scholarshipPrograms, eq(scholarshipPrograms.id, scholarshipAwards.programId))
    .where(eq(scholarshipAwards.id, awardId))
  if (!row) throw scholarshipErrors.notFound()
  return adminView(row.award, row, now)
}

/** Acrescenta apenas termos congelados aos recibos publicados antes destes campos no DTO. */
async function awardReceipt(reader: Reader, input: unknown) {
  const receipt = ScholarshipAwardAdminViewSchema.unwrap()
    .partial({ scope: true, renewal: true })
    .parse(input)
  if (receipt.scope && receipt.renewal) return ScholarshipAwardAdminViewSchema.parse(receipt)
  const [frozen] = await reader
    .select({ scope: scholarshipAwards.scope, renewal: scholarshipAwards.renewal })
    .from(scholarshipAwards)
    .where(eq(scholarshipAwards.id, receipt.id))
  if (!frozen)
    throw scholarshipErrors.state(
      'Termos históricos da concessão indisponíveis; revisão necessária.',
    )
  return ScholarshipAwardAdminViewSchema.parse({
    ...receipt,
    scope: receipt.scope ?? frozen.scope,
    renewal: receipt.renewal ?? frozen.renewal,
  })
}

/**
 * Repositório canônico das bolsas. Ordem das travas em todo comando: operação → concessão →
 * programa → orçamento → operação/fonte dos direitos → alocações. Nenhuma chamada externa aqui.
 */
export class DrizzleScholarshipRepository implements ScholarshipRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  /** O mesmo operationId devolve o recibo gravado; com outro pedido, conflito; falha não grava. */
  private operation<T>(
    meta: OperationMeta,
    schema: z.ZodType<T>,
    authorization: ResolvedStaffAccessRightsAuthorization,
    work: (tx: Tx, at: () => Date) => Promise<{ result: T; programId?: string; awardId?: string }>,
  ): Promise<T> {
    const hash = operationHash(meta)
    const action: StaffAccessRightsRequest['action'] =
      meta.kind === 'award_reject' || meta.kind === 'award_revoke'
        ? 'revoke_manual'
        : meta.kind === 'award_nominate' || meta.kind === 'award_cancel'
          ? 'read'
          : 'grant_manual'
    return withAccessRightsAdminContext(
      this.db,
      authorization,
      meta.actorUserId,
      action,
      this.clock,
      async (tx, window) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`scholarship-operation:${meta.operationId}`}, 0))`,
        )
        const [prior] = await tx
          .select()
          .from(scholarshipOperations)
          .where(eq(scholarshipOperations.id, meta.operationId))
        if (prior) {
          if (prior.requestHash !== hash || prior.kind !== meta.kind)
            throw scholarshipErrors.operation()
          const result = meta.kind.startsWith('award_')
            ? await awardReceipt(tx, prior.result)
            : prior.result
          return schema.parse(result)
        }
        const at = () => new Date(window.assertCurrent())
        const done = await work(tx, at)
        await tx.insert(scholarshipOperations).values({
          id: meta.operationId,
          kind: meta.kind,
          requestHash: hash,
          actorUserId: meta.actorUserId,
          programId: done.programId ?? null,
          awardId: done.awardId ?? null,
          result: done.result,
          createdAt: at(),
        })
        return done.result
      },
    ).catch((error: unknown) => {
      throw sanitized(error)
    })
  }

  /** Recibo já gravado, lido antes de qualquer dependência externa (resposta perdida). */
  async replayed(request: Parameters<ScholarshipRepository['replayed']>[0]) {
    const { input } = request
    // Cada ramo usa `request.input`, estreitado pelo `kind`, sem conversão de tipo.
    const target =
      request.kind === 'award_nominate'
        ? targets.nominate(request.input)
        : request.kind === 'award_approve'
          ? targets.approve(request.awardId, request.input)
          : targets.renew(request.awardId, request.input)
    const [prior] = await this.db
      .select()
      .from(scholarshipOperations)
      .where(eq(scholarshipOperations.id, input.operationId))
    if (!prior) return null
    const hash = operationHash({
      operationId: input.operationId,
      kind: request.kind,
      actorUserId: input.actorUserId,
      target,
    })
    if (prior.requestHash !== hash || prior.kind !== request.kind)
      throw scholarshipErrors.operation()
    return awardReceipt(this.db, prior.result)
  }

  createProgram(
    input: Parameters<ScholarshipRepository['createProgram']>[0],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, owner, program } = input
    return this.operation(
      { operationId, kind: 'program_create', actorUserId, target: { owner, program } },
      ScholarshipProgramViewSchema,
      authorization,
      async (tx, at) => {
        const now = at()
        if (owner.kind !== 'platform') throw scholarshipErrors.owner()
        scopeCapacity(program.scope)
        await assertScholarshipLibrary(tx, program.scope)
        const id = stableAccessId('scholarship-program', operationId)
        await tx.insert(scholarshipPrograms).values({
          id,
          ownerKind: 'platform',
          ownerInstitutionId: null,
          name: program.name,
          criteria: program.criteria,
          eligibility: program.eligibility,
          scope: program.scope,
          renewal: program.renewal,
          state: 'draft',
          version: 1,
          createdBy: actorUserId,
          createdAt: now,
          updatedAt: now,
        })
        return { result: await programView(tx, id), programId: id }
      },
    )
  }

  updateProgram(
    programId: string,
    input: Parameters<ScholarshipRepository['updateProgram']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, program } = input
    return this.operation(
      {
        operationId,
        kind: 'program_update',
        actorUserId,
        target: { programId, expectedVersion, program },
      },
      ScholarshipProgramViewSchema,
      authorization,
      async (tx, at) => {
        const current = await lockProgram(tx, programId, 'update')
        if (current.version !== expectedVersion) throw scholarshipErrors.version()
        if (current.state === 'closed')
          throw scholarshipErrors.state('Programa encerrado não muda.')
        scopeCapacity(program.scope)
        if (canonicalJson(current.scope) !== canonicalJson(program.scope))
          await assertScholarshipLibrary(tx, program.scope)
        const now = at()
        await tx
          .update(scholarshipPrograms)
          .set({
            name: program.name,
            criteria: program.criteria,
            eligibility: program.eligibility,
            scope: program.scope,
            renewal: program.renewal,
            version: current.version + 1,
            updatedAt: now,
          })
          .where(eq(scholarshipPrograms.id, programId))
        return { result: await programView(tx, programId), programId }
      },
    )
  }

  transitionProgram(
    programId: string,
    input: Parameters<ScholarshipRepository['transitionProgram']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, state } = input
    return this.operation(
      {
        operationId,
        kind: 'program_transition',
        actorUserId,
        target: { programId, expectedVersion, state },
      },
      ScholarshipProgramViewSchema,
      authorization,
      async (tx, at) => {
        const current = await lockProgram(tx, programId, 'update')
        if (current.version !== expectedVersion) throw scholarshipErrors.version()
        const allowed =
          (current.state === 'draft' && (state === 'active' || state === 'closed')) ||
          (current.state === 'active' && state === 'closed')
        if (!allowed) throw scholarshipErrors.state('Mudança de estado do programa não permitida.')
        if (state === 'active') await assertScholarshipLibrary(tx, current.scope)
        const now = at()
        await tx
          .update(scholarshipPrograms)
          .set({ state, version: current.version + 1, updatedAt: now })
          .where(eq(scholarshipPrograms.id, programId))
        return { result: await programView(tx, programId), programId }
      },
    )
  }

  addBudget(
    programId: string,
    input: Parameters<ScholarshipRepository['addBudget']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, budget } = input
    return this.operation(
      {
        operationId,
        kind: 'budget_add',
        actorUserId,
        target: { programId, expectedVersion, budget },
      },
      ScholarshipProgramViewSchema,
      authorization,
      async (tx, at) => {
        const current = await lockProgram(tx, programId, 'update')
        if (current.version !== expectedVersion) throw scholarshipErrors.version()
        if (current.state === 'closed')
          throw scholarshipErrors.state('Programa encerrado não recebe orçamento.')
        const [overlap] = await tx
          .select({ id: scholarshipBudgets.id })
          .from(scholarshipBudgets)
          .where(
            and(
              eq(scholarshipBudgets.programId, programId),
              sql`${scholarshipBudgets.startsOn} < ${budget.endsOn}`,
              sql`${scholarshipBudgets.endsOn} > ${budget.startsOn}`,
            ),
          )
          .limit(1)
        if (overlap)
          throw scholarshipErrors.state('A janela se sobrepõe a outro orçamento do programa.')
        const now = at()
        await tx.insert(scholarshipBudgets).values({
          id: stableAccessId('scholarship-budget', operationId),
          programId,
          startsOn: budget.startsOn,
          endsOn: budget.endsOn,
          placesLimit: budget.placesLimit,
          amountLimitCents: budget.amountLimitCents,
          awardValueCents: budget.awardValueCents,
          version: 1,
          createdAt: now,
          updatedAt: now,
        })
        await tx
          .update(scholarshipPrograms)
          .set({ version: current.version + 1, updatedAt: now })
          .where(eq(scholarshipPrograms.id, programId))
        return { result: await programView(tx, programId), programId }
      },
    )
  }

  adjustBudget(
    budgetId: string,
    input: Parameters<ScholarshipRepository['adjustBudget']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, placesLimit, amountLimitCents } = input
    return this.operation(
      {
        operationId,
        kind: 'budget_adjust',
        actorUserId,
        target: { budgetId, expectedVersion, placesLimit, amountLimitCents },
      },
      ScholarshipProgramViewSchema,
      authorization,
      async (tx, at) => {
        const [found] = await tx
          .select({ programId: scholarshipBudgets.programId })
          .from(scholarshipBudgets)
          .where(eq(scholarshipBudgets.id, budgetId))
        if (!found) throw scholarshipErrors.notFound()
        const program = await lockProgram(tx, found.programId, 'update')
        const [budget] = await tx
          .select()
          .from(scholarshipBudgets)
          .where(eq(scholarshipBudgets.id, budgetId))
          .for('update')
        if (!budget || budget.version !== expectedVersion) throw scholarshipErrors.version()
        if ((amountLimitCents === null) !== (budget.amountLimitCents === null))
          throw scholarshipErrors.state(
            'O ajuste não troca o tipo de limite; crie outro orçamento.',
          )
        if (
          (placesLimit !== null && placesLimit < budget.placesReserved) ||
          (amountLimitCents !== null && amountLimitCents < budget.amountReservedCents)
        )
          throw scholarshipErrors.budget('O novo limite fica abaixo do que já foi concedido.')
        const now = at()
        await tx
          .update(scholarshipBudgets)
          .set({ placesLimit, amountLimitCents, version: budget.version + 1, updatedAt: now })
          .where(eq(scholarshipBudgets.id, budgetId))
        await tx
          .update(scholarshipPrograms)
          .set({ version: program.version + 1, updatedAt: now })
          .where(eq(scholarshipPrograms.id, program.id))
        return { result: await programView(tx, program.id), programId: program.id }
      },
    )
  }

  nominate(
    input: Parameters<ScholarshipRepository['nominate']>[0],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, programId, profileIds, justification, familyId } = input
    return this.operation(
      {
        operationId,
        kind: 'award_nominate',
        actorUserId,
        target: targets.nominate({ programId, profileIds, justification }),
      },
      ScholarshipAwardAdminViewSchema,
      authorization,
      async (tx, at) => {
        const program = await lockProgram(tx, programId, 'share')
        if (program.state !== 'active')
          throw scholarshipErrors.state('O programa não está aberto a indicações.')
        if (profileIds.length > scopeCapacity(program.scope))
          throw scholarshipErrors.beneficiary('Mais perfis do que a bolsa cobre.')
        await assertScholarshipLibrary(tx, program.scope)
        const sorted = [...profileIds].sort()
        for (const profileId of sorted)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`scholarship-profile:${programId}:${profileId}`}, 0))`,
          )
        const [open] = await tx
          .select({ id: scholarshipAwards.id })
          .from(scholarshipAwards)
          .where(
            and(
              eq(scholarshipAwards.programId, programId),
              inArray(scholarshipAwards.state, ['pending', 'active']),
              sql`${scholarshipAwards.profileIds} && array[${sql.join(
                sorted.map((id) => sql`${id}`),
                sql`, `,
              )}]::uuid[]`,
            ),
          )
          .limit(1)
        if (open)
          throw scholarshipErrors.state(
            'Já existe indicação ou bolsa ativa deste programa para o perfil.',
          )
        const now = at()
        const id = stableAccessId('scholarship-award', operationId)
        await tx.insert(scholarshipAwards).values({
          id,
          programId,
          familyId,
          profileIds: sorted,
          scope: program.scope,
          renewal: program.renewal,
          state: 'pending',
          version: 1,
          requestedBy: actorUserId,
          createdAt: now,
          updatedAt: now,
        })
        await note(
          tx,
          { operationId, awardId: id, kind: 'nomination', text: justification, actorUserId },
          now,
        )
        return { result: await awardResult(tx, id, now), programId, awardId: id }
      },
    )
  }

  approve(
    awardId: string,
    input: Parameters<ScholarshipRepository['approve']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, familyId } = input
    return this.operation(
      {
        operationId,
        kind: 'award_approve',
        actorUserId,
        target: targets.approve(awardId, { expectedVersion }),
      },
      ScholarshipAwardAdminViewSchema,
      authorization,
      async (tx, at) => {
        const award = await lockAward(tx, awardId, expectedVersion)
        if (award.state !== 'pending') throw scholarshipErrors.state('A indicação já foi decidida.')
        assertDistinctApprover(award.requestedBy, actorUserId)
        if (award.familyId !== familyId)
          throw scholarshipErrors.beneficiary('A família do perfil mudou desde a indicação.')
        const program = await lockProgram(tx, award.programId, 'share')
        if (program.state !== 'active') throw scholarshipErrors.state('O programa não está aberto.')
        const scope = award.scope
        const budget = await lockCoveringBudget(tx, award.programId, at())
        const source = sourceOf(awardId, 1)
        const sourceOperationId = stableAccessId('scholarship-source', awardId, '1')
        await lockAccessOperations(tx, [sourceOperationId])
        await lockSource(tx, source)
        for (const profileId of [...award.profileIds].sort())
          await lockProfileAllocation(
            tx,
            stableAccessId('scholarship-allocation', awardId, profileId),
          )
        await assertScholarshipLibrary(tx, scope)
        const now = at()
        const day = saoPauloDayKey(now)
        if (day < budget.startsOn || day >= budget.endsOn)
          throw scholarshipErrors.budget(
            'A janela do orçamento mudou durante a espera; tente novamente.',
          )
        const period = scholarshipPeriod(1, now, scope.periodMonths)
        await reserve(tx, { budget, awardId, periodIndex: 1 }, now)
        await applyAccessSourceInTransaction(
          tx,
          {
            operationId: sourceOperationId,
            expectedVersion: 0,
            source,
            beneficiary: { kind: 'family', familyId },
            profileCapacity: award.profileIds.length,
            state: 'confirmed',
            grants: scholarshipGrants({
              awardId,
              familyId,
              scope,
              sourceVersion: 1,
              startsAt: period.startsAt,
              endsAt: period.endsAt,
            }),
          },
          now,
        )
        for (const profileId of [...award.profileIds].sort())
          await allocateProfileInSource(
            tx,
            {
              operationId,
              allocationId: stableAccessId('scholarship-allocation', awardId, profileId),
              source,
              profileId,
            },
            now,
          )
        await tx.insert(scholarshipAwardPeriods).values({
          awardId,
          periodIndex: 1,
          startsAt: period.startsAt,
          endsAt: period.endsAt,
          sourceVersion: 1,
          budgetId: budget.id,
          createdAt: now,
        })
        await tx
          .update(scholarshipAwards)
          .set({
            state: 'active',
            version: award.version + 1,
            decidedBy: actorUserId,
            decidedAt: now,
            sourceVersion: 1,
            periodIndex: 1,
            periodStartsAt: period.startsAt,
            periodEndsAt: period.endsAt,
            updatedAt: now,
          })
          .where(eq(scholarshipAwards.id, awardId))
        await notify(tx, { awardId, periodIndex: 1, kind: 'awarded' }, now)
        return { result: await awardResult(tx, awardId, now), programId: award.programId, awardId }
      },
    )
  }

  reject(
    awardId: string,
    input: Parameters<ScholarshipRepository['reject']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    return this.closePending(awardId, input, 'rejected', authorization)
  }

  cancel(
    awardId: string,
    input: Parameters<ScholarshipRepository['cancel']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    return this.closePending(awardId, input, 'canceled', authorization, input.admin)
  }

  private closePending(
    awardId: string,
    input: Parameters<ScholarshipRepository['reject']>[1],
    state: 'rejected' | 'canceled',
    authorization: ResolvedStaffAccessRightsAuthorization,
    admin = false,
  ) {
    const { operationId, actorUserId, expectedVersion, reason } = input
    return this.operation(
      {
        operationId,
        kind: state === 'rejected' ? 'award_reject' : 'award_cancel',
        actorUserId,
        target: { awardId, expectedVersion, reason: sha256Hex(reason) },
      },
      ScholarshipAwardAdminViewSchema,
      authorization,
      async (tx, at) => {
        const award = await lockAward(tx, awardId, expectedVersion)
        if (award.state !== 'pending') throw scholarshipErrors.state('A indicação já foi decidida.')
        if (state === 'rejected') assertDistinctApprover(award.requestedBy, actorUserId)
        else if (!admin && award.requestedBy !== actorUserId)
          throw new ForbiddenError('Só quem indicou ou a administração retira a indicação.')
        const now = at()
        await tx
          .update(scholarshipAwards)
          .set({
            state,
            version: award.version + 1,
            decidedBy: actorUserId,
            decidedAt: now,
            updatedAt: now,
          })
          .where(eq(scholarshipAwards.id, awardId))
        await note(
          tx,
          {
            operationId,
            awardId,
            kind: state === 'rejected' ? 'rejection' : 'cancellation',
            text: reason,
            actorUserId,
          },
          now,
        )
        return { result: await awardResult(tx, awardId, now), programId: award.programId, awardId }
      },
    )
  }

  revoke(
    awardId: string,
    input: Parameters<ScholarshipRepository['revoke']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, reason } = input
    return this.operation(
      {
        operationId,
        kind: 'award_revoke',
        actorUserId,
        target: { awardId, expectedVersion, reason: sha256Hex(reason) },
      },
      ScholarshipAwardAdminViewSchema,
      authorization,
      async (tx, at) => {
        const award = await lockAward(tx, awardId, expectedVersion)
        if (award.state !== 'active')
          throw scholarshipErrors.state('Só uma bolsa ativa pode ser revogada.')
        const periods = await tx
          .select()
          .from(scholarshipAwardPeriods)
          .where(eq(scholarshipAwardPeriods.awardId, awardId))
          .orderBy(asc(scholarshipAwardPeriods.periodIndex))
        const reservations = await tx
          .select()
          .from(scholarshipBudgetReservations)
          .where(
            and(
              eq(scholarshipBudgetReservations.awardId, awardId),
              eq(scholarshipBudgetReservations.state, 'consumed'),
            ),
          )
          .orderBy(asc(scholarshipBudgetReservations.budgetId))
        const budgets = new Map<string, BudgetRow>()
        for (const reservation of reservations) {
          if (!budgets.has(reservation.budgetId)) {
            const [budget] = await tx
              .select()
              .from(scholarshipBudgets)
              .where(eq(scholarshipBudgets.id, reservation.budgetId))
              .for('update')
            if (!budget) throw scholarshipErrors.notFound()
            budgets.set(budget.id, budget)
          }
        }
        const version = award.sourceVersion + 1
        const sourceOperationId = stableAccessId('scholarship-source', awardId, String(version))
        await lockAccessOperations(tx, [sourceOperationId])
        await lockSource(tx, sourceOf(awardId, version))
        const now = at()
        const future = new Set(
          periods.filter((period) => refundable(period, now)).map((period) => period.periodIndex),
        )
        const current = [...periods].reverse().find((period) => !refundable(period, now))
        if (!current) throw scholarshipErrors.state('A bolsa ainda não tem período iniciado.')
        // Classificar só depois de esperar todos os orçamentos e a fonte.
        for (const reservation of reservations) {
          if (future.has(reservation.periodIndex)) {
            const budget = budgets.get(reservation.budgetId)
            if (!budget) throw scholarshipErrors.notFound()
            const updated = {
              ...budget,
              placesReserved: budget.placesReserved - reservation.places,
              amountReservedCents: budget.amountReservedCents - reservation.amountCents,
              version: budget.version + 1,
              updatedAt: now,
            }
            await tx
              .update(scholarshipBudgets)
              .set({
                placesReserved: updated.placesReserved,
                amountReservedCents: updated.amountReservedCents,
                version: updated.version,
                updatedAt: now,
              })
              .where(eq(scholarshipBudgets.id, budget.id))
            budgets.set(budget.id, updated)
            await tx
              .update(scholarshipBudgetReservations)
              .set({ state: 'released', releasedAt: now })
              .where(eq(scholarshipBudgetReservations.id, reservation.id))
          }
        }
        // Encerramento comercial: preserva a continuidade 30/90 e não toca outras fontes.
        await applyAccessSourceInTransaction(
          tx,
          {
            operationId: sourceOperationId,
            expectedVersion: award.sourceVersion,
            source: sourceOf(awardId, version),
            beneficiary: { kind: 'family', familyId: award.familyId },
            profileCapacity: award.profileIds.length,
            state: 'revoked',
            endCause: 'commercial_end',
            grants: [],
          },
          now,
        )
        await tx
          .update(scholarshipAwards)
          .set({
            state: 'revoked',
            version: award.version + 1,
            sourceVersion: version,
            periodIndex: current.periodIndex,
            periodStartsAt: current.startsAt,
            periodEndsAt: current.endsAt,
            updatedAt: now,
          })
          .where(eq(scholarshipAwards.id, awardId))
        await note(tx, { operationId, awardId, kind: 'revocation', text: reason, actorUserId }, now)
        await notify(tx, { awardId, periodIndex: current.periodIndex, kind: 'ended' }, now)
        return { result: await awardResult(tx, awardId, now), programId: award.programId, awardId }
      },
    )
  }

  renew(
    awardId: string,
    input: Parameters<ScholarshipRepository['renew']>[1],
    authorization: ResolvedStaffAccessRightsAuthorization,
  ) {
    const { operationId, actorUserId, expectedVersion, reason } = input
    return this.operation(
      {
        operationId,
        kind: 'award_renew',
        actorUserId,
        target: targets.renew(awardId, { expectedVersion, reason }),
      },
      ScholarshipAwardAdminViewSchema,
      authorization,
      async (tx, at) => {
        const award = await lockAward(tx, awardId, expectedVersion)
        if (
          award.state !== 'active' ||
          !award.periodIndex ||
          !award.periodStartsAt ||
          !award.periodEndsAt
        )
          throw scholarshipErrors.state('Só uma bolsa ativa pode ser renovada.')
        const program = await lockProgram(tx, award.programId, 'share')
        if (program.state !== 'active') throw scholarshipErrors.state('O programa não está aberto.')
        if (award.renewalsUsed >= renewalsAllowed(award.renewal))
          throw scholarshipErrors.state('Esta bolsa não tem mais renovações disponíveis.')
        const beforeBudget = at()
        if (beforeBudget.getTime() >= award.periodEndsAt.getTime())
          throw scholarshipErrors.state('O período já terminou; faça uma nova indicação.')
        if (beforeBudget.getTime() < award.periodStartsAt.getTime())
          throw scholarshipErrors.state('O próximo período já está renovado.')
        const scope = award.scope
        const period = scholarshipPeriod(
          award.periodIndex + 1,
          award.periodEndsAt,
          scope.periodMonths,
        )
        const budget = await lockCoveringBudget(tx, award.programId, period.startsAt)
        const [first] = await tx
          .select({ startsAt: scholarshipAwardPeriods.startsAt })
          .from(scholarshipAwardPeriods)
          .where(
            and(
              eq(scholarshipAwardPeriods.awardId, awardId),
              eq(scholarshipAwardPeriods.periodIndex, 1),
            ),
          )
        if (!first)
          throw scholarshipErrors.state('Histórico de períodos incompleto; revisão necessária.')
        const version = award.sourceVersion + 1
        const sourceOperationId = stableAccessId('scholarship-source', awardId, String(version))
        await lockAccessOperations(tx, [sourceOperationId])
        await lockSource(tx, sourceOf(awardId, version))
        await assertScholarshipLibrary(tx, scope)
        const now = at()
        if (now.getTime() >= award.periodEndsAt.getTime())
          throw scholarshipErrors.state('O período já terminou; faça uma nova indicação.')
        if (now.getTime() < award.periodStartsAt.getTime())
          throw scholarshipErrors.state('O próximo período já está renovado.')
        await reserve(tx, { budget, awardId, periodIndex: period.index }, now)
        await applyAccessSourceInTransaction(
          tx,
          {
            operationId: sourceOperationId,
            expectedVersion: award.sourceVersion,
            source: sourceOf(awardId, version),
            beneficiary: { kind: 'family', familyId: award.familyId },
            profileCapacity: award.profileIds.length,
            state: 'confirmed',
            grants: scholarshipGrants({
              awardId,
              familyId: award.familyId,
              scope,
              sourceVersion: version,
              startsAt: first.startsAt,
              endsAt: period.endsAt,
            }),
          },
          now,
        )
        await tx.insert(scholarshipAwardPeriods).values({
          awardId,
          periodIndex: period.index,
          startsAt: period.startsAt,
          endsAt: period.endsAt,
          sourceVersion: version,
          budgetId: budget.id,
          createdAt: now,
        })
        await tx
          .update(scholarshipAwards)
          .set({
            version: award.version + 1,
            renewalsUsed: award.renewalsUsed + 1,
            sourceVersion: version,
            periodIndex: period.index,
            periodStartsAt: period.startsAt,
            periodEndsAt: period.endsAt,
            updatedAt: now,
          })
          .where(eq(scholarshipAwards.id, awardId))
        await note(tx, { operationId, awardId, kind: 'renewal', text: reason, actorUserId }, now)
        await notify(tx, { awardId, periodIndex: period.index, kind: 'renewed' }, now)
        return { result: await awardResult(tx, awardId, now), programId: award.programId, awardId }
      },
    )
  }

  async awardCheck(awardId: string) {
    const [row] = await this.db
      .select({
        familyId: scholarshipAwards.familyId,
        profileIds: scholarshipAwards.profileIds,
        requestedBy: scholarshipAwards.requestedBy,
        state: scholarshipAwards.state,
      })
      .from(scholarshipAwards)
      .where(eq(scholarshipAwards.id, awardId))
    return row ? { ...row, state: row.state as ScholarshipAwardAdminView['state'] } : null
  }

  async programs() {
    const rows = await this.db
      .select()
      .from(scholarshipPrograms)
      .orderBy(desc(scholarshipPrograms.updatedAt), desc(scholarshipPrograms.id))
    return programViews(this.db, rows)
  }

  libraries(query: Parameters<ScholarshipRepository['libraries']>[0]) {
    return readScholarshipLibraries(this.db, query)
  }

  async awards(query: ScholarshipAwardListQuery, now: Date) {
    validClock(now)
    const cursor = decodeCursor(query.cursor)
    const filter =
      query.filter === 'pending'
        ? eq(scholarshipAwards.state, 'pending')
        : query.filter === 'active'
          ? eq(scholarshipAwards.state, 'active')
          : query.filter === 'expiring'
            ? and(
                eq(scholarshipAwards.state, 'active'),
                gt(scholarshipAwards.periodEndsAt, now),
                lte(scholarshipAwards.periodEndsAt, new Date(now.getTime() + 7 * DAY)),
              )
            : inArray(scholarshipAwards.state, [...CLOSED_STATES])
    const rows = await this.db
      .select({
        award: scholarshipAwards,
        name: scholarshipPrograms.name,
        state: scholarshipPrograms.state,
      })
      .from(scholarshipAwards)
      .innerJoin(scholarshipPrograms, eq(scholarshipPrograms.id, scholarshipAwards.programId))
      .where(
        and(
          filter,
          query.programId ? eq(scholarshipAwards.programId, query.programId) : undefined,
          cursor
            ? or(
                sql`${scholarshipAwards.updatedAt} < ${cursor.at.toISOString()}::timestamptz`,
                and(
                  sql`${scholarshipAwards.updatedAt} = ${cursor.at.toISOString()}::timestamptz`,
                  sql`${scholarshipAwards.id} < ${cursor.id}::uuid`,
                ),
              )
            : undefined,
        ),
      )
      .orderBy(desc(scholarshipAwards.updatedAt), desc(scholarshipAwards.id))
      .limit(query.limit + 1)
    const page = rows.slice(0, query.limit)
    const last = page.at(-1)
    return {
      items: page.map((row) => adminView(row.award, row, now)),
      nextCursor: rows.length > query.limit && last ? encodeCursor(last.award) : null,
    }
  }

  async restricted(awardId: string, now: Date) {
    validClock(now)
    const [row] = await this.db
      .select({
        award: scholarshipAwards,
        name: scholarshipPrograms.name,
        state: scholarshipPrograms.state,
      })
      .from(scholarshipAwards)
      .innerJoin(scholarshipPrograms, eq(scholarshipPrograms.id, scholarshipAwards.programId))
      .where(eq(scholarshipAwards.id, awardId))
    if (!row) return null
    const notes = await this.db
      .select()
      .from(scholarshipAwardNotes)
      .where(eq(scholarshipAwardNotes.awardId, awardId))
      .orderBy(asc(scholarshipAwardNotes.createdAt), asc(scholarshipAwardNotes.id))
    return ScholarshipAwardRestrictedViewSchema.parse({
      award: adminView(row.award, row, now),
      notes: notes.map((item) => ({
        kind: item.kind,
        text: item.text,
        authorUserId: item.authorUserId,
        at: item.createdAt.toISOString(),
      })),
    })
  }

  async history(awardId: string) {
    const rows = await this.db
      .select({
        id: scholarshipOperations.id,
        kind: scholarshipOperations.kind,
        actorUserId: scholarshipOperations.actorUserId,
        createdAt: scholarshipOperations.createdAt,
      })
      .from(scholarshipOperations)
      .where(eq(scholarshipOperations.awardId, awardId))
      .orderBy(asc(scholarshipOperations.createdAt), asc(scholarshipOperations.id))
      .limit(200)
    return rows.map((row) =>
      ScholarshipHistoryEntrySchema.parse({
        operationId: row.id,
        kind: row.kind,
        actorUserId: row.actorUserId,
        at: row.createdAt.toISOString(),
      }),
    )
  }

  async financeSummary(now: Date) {
    validClock(now)
    const programs = await this.programs()
    return ScholarshipFinanceSummarySchema.parse({
      generatedAt: now.toISOString(),
      programs: programs.map((program) => ({
        programId: program.id,
        name: program.name,
        ownerKind: program.owner.kind,
        state: program.state,
        activeAwards: program.counts.active,
        pendingAwards: program.counts.pending,
        budgets: program.budgets.map((budget) => ({
          budgetId: budget.id,
          startsOn: budget.startsOn,
          endsOn: budget.endsOn,
          placesLimit: budget.placesLimit,
          placesReserved: budget.placesReserved,
          amountLimitCents: budget.amountLimitCents,
          amountReservedCents: budget.amountReservedCents,
        })),
      })),
    })
  }

  async familyScholarships(familyId: string, now: Date) {
    validClock(now)
    const rows = await this.db
      .select({
        award: scholarshipAwards,
        name: scholarshipPrograms.name,
        state: scholarshipPrograms.state,
      })
      .from(scholarshipAwards)
      .innerJoin(scholarshipPrograms, eq(scholarshipPrograms.id, scholarshipAwards.programId))
      .where(
        and(
          eq(scholarshipAwards.familyId, familyId),
          inArray(scholarshipAwards.state, ['active', 'ended', 'revoked']),
        ),
      )
      .orderBy(desc(scholarshipAwards.periodStartsAt), desc(scholarshipAwards.id))
      .limit(50)
    return rows.flatMap(({ award, ...program }) => {
      if (award.periodIndex === null || !award.periodStartsAt || !award.periodEndsAt) return []
      const elapsed = award.periodEndsAt.getTime() <= now.getTime()
      const state = award.state === 'active' && elapsed ? 'ended' : award.state
      return [
        FamilyScholarshipViewSchema.parse({
          awardId: award.id,
          programName: program.name,
          covers: scholarshipCovers(award.scope, award.profileIds.length),
          profileIds: award.profileIds,
          state,
          period: {
            index: award.periodIndex,
            startsAt: award.periodStartsAt.toISOString(),
            endsAt: award.periodEndsAt.toISOString(),
          },
          renewable: !elapsed && renewableOf(award, program.state, now),
        }),
      ]
    })
  }

  /** Término natural: a fonte não é revogada (a decisão já trata a vigência); só estado e aviso. */
  async endElapsed(now: Date, limit: number) {
    validClock(now)
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select()
        .from(scholarshipAwards)
        .where(and(eq(scholarshipAwards.state, 'active'), lte(scholarshipAwards.periodEndsAt, now)))
        .orderBy(asc(scholarshipAwards.periodEndsAt), asc(scholarshipAwards.id))
        .limit(limit)
        .for('update', { skipLocked: true })
      for (const award of due) {
        const periodIndex = award.periodIndex ?? 1
        await tx
          .update(scholarshipAwards)
          .set({ state: 'ended', version: award.version + 1, updatedAt: now })
          .where(eq(scholarshipAwards.id, award.id))
        await tx
          .insert(scholarshipOperations)
          .values({
            id: stableAccessId('scholarship-end', award.id, `${periodIndex}`),
            kind: 'award_end',
            requestHash: sha256Hex(
              JSON.stringify({ kind: 'award_end', award: award.id, periodIndex }),
            ),
            actorUserId: null,
            programId: award.programId,
            awardId: award.id,
            result: { awardId: award.id, periodIndex, state: 'ended' },
            createdAt: now,
          })
          .onConflictDoNothing()
        await notify(tx, { awardId: award.id, periodIndex, kind: 'ended' }, now)
      }
      return due.length
    })
  }

  async queueExpiring(now: Date, limit: number) {
    validClock(now)
    const due = await this.db
      .select({
        id: scholarshipAwards.id,
        periodIndex: scholarshipAwards.periodIndex,
        endsAt: scholarshipAwards.periodEndsAt,
      })
      .from(scholarshipAwards)
      .where(
        and(
          eq(scholarshipAwards.state, 'active'),
          gt(scholarshipAwards.periodEndsAt, now),
          lte(scholarshipAwards.periodEndsAt, new Date(now.getTime() + 7 * DAY)),
          sql`not exists (select 1 from ${scholarshipNotifications} n where n.award_id = ${scholarshipAwards.id} and n.period_index = ${scholarshipAwards.periodIndex} and n.kind = 'expiring')`,
        ),
      )
      .orderBy(asc(scholarshipAwards.periodEndsAt), asc(scholarshipAwards.id))
      .limit(limit)
    let queued = 0
    for (const row of due) {
      if (row.periodIndex === null || !row.endsAt || expiringFrom(row.endsAt) > now) continue
      await this.db.transaction((tx) =>
        notify(
          tx,
          { awardId: row.id, periodIndex: row.periodIndex as number, kind: 'expiring' },
          now,
        ),
      )
      queued += 1
    }
    return queued
  }

  async claimNotifications(now: Date, limit: number, leaseMs: number) {
    validClock(now)
    const leaseUntil = new Date(now.getTime() + leaseMs)
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select({ id: scholarshipNotifications.id, attempts: scholarshipNotifications.attempts })
        .from(scholarshipNotifications)
        .where(
          and(
            eq(scholarshipNotifications.state, 'pending'),
            lte(scholarshipNotifications.nextAttemptAt, now),
            or(
              sql`${scholarshipNotifications.leaseUntil} is null`,
              lte(scholarshipNotifications.leaseUntil, now),
            ),
          ),
        )
        .orderBy(asc(scholarshipNotifications.nextAttemptAt), asc(scholarshipNotifications.id))
        .limit(limit)
        .for('update', { skipLocked: true })
      if (!due.length) return []
      const claimed: ClaimedScholarshipNotification[] = []
      for (const item of due) {
        await tx
          .update(scholarshipNotifications)
          .set({ leaseUntil, attempts: item.attempts + 1 })
          .where(eq(scholarshipNotifications.id, item.id))
        const [row] = await tx
          .select({
            notification: scholarshipNotifications,
            award: scholarshipAwards,
            name: scholarshipPrograms.name,
            state: scholarshipPrograms.state,
            periodEndsAt: scholarshipAwardPeriods.endsAt,
          })
          .from(scholarshipNotifications)
          .innerJoin(scholarshipAwards, eq(scholarshipAwards.id, scholarshipNotifications.awardId))
          .innerJoin(scholarshipPrograms, eq(scholarshipPrograms.id, scholarshipAwards.programId))
          .innerJoin(
            scholarshipAwardPeriods,
            and(
              eq(scholarshipAwardPeriods.awardId, scholarshipNotifications.awardId),
              eq(scholarshipAwardPeriods.periodIndex, scholarshipNotifications.periodIndex),
            ),
          )
          .where(eq(scholarshipNotifications.id, item.id))
        if (!row) continue
        claimed.push({
          id: item.id,
          attempts: item.attempts + 1,
          kind: row.notification.kind as ScholarshipNotificationKind,
          awardId: row.award.id,
          periodIndex: row.notification.periodIndex,
          currentPeriodIndex: row.award.periodIndex,
          profileIds: row.award.profileIds,
          programName: row.name,
          periodEndsAt: row.periodEndsAt,
          renewable: renewableOf(row.award, row.state, now),
          familyId: row.award.familyId,
          awardState: row.award.state as ClaimedScholarshipNotification['awardState'],
        })
      }
      return claimed
    })
  }

  async settleNotification(
    claim: Pick<ClaimedScholarshipNotification, 'id' | 'attempts'>,
    outcome: Parameters<ScholarshipRepository['settleNotification']>[1],
    now: Date,
  ) {
    validClock(now)
    const fence = and(
      eq(scholarshipNotifications.id, claim.id),
      eq(scholarshipNotifications.attempts, claim.attempts),
      eq(scholarshipNotifications.state, 'pending'),
    )
    const changed = await this.db
      .update(scholarshipNotifications)
      .set(
        outcome.state === 'retry'
          ? { leaseUntil: null, nextAttemptAt: outcome.nextAttemptAt }
          : {
              state: outcome.state,
              leaseUntil: null,
              sentAt: outcome.state === 'sent' ? now : null,
            },
      )
      .where(fence)
      .returning({ id: scholarshipNotifications.id })
    return changed.length === 1
  }
}
