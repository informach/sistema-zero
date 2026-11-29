import {
  CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES,
  COURTESY_OPEN_STATUSES,
  type CodePlanPayerCandidate,
  type CourtesyEndReason,
  courtesySlots,
} from '@sistemazero/core/institutions'
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import {
  type CourtesyAdminBoard,
  type CourtesyBoard,
  CourtesyConflictError,
  type CourtesyConflictKind,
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
} from '../../../domain/courtesy'
import type { Database } from './db'
import { isUniqueViolation, uniqueConstraintName } from './pg-errors'
import {
  courtesies,
  courtesyCounts,
  courtesyGrants,
  enrollmentPlans,
  enrollments,
  institutionCodes,
  institutions,
} from './schema'
import { type Transaction, withInstitution, withStaff } from './tenant'

type CourtesyRow = typeof courtesies.$inferSelect
type GrantRow = typeof courtesyGrants.$inferSelect
type CountRow = typeof courtesyCounts.$inferSelect

/** As 10 últimas cortesias fechadas que a tela mostra junto das abertas. */
const CLOSED_SHOWN = 10
const OPEN = [...COURTESY_OPEN_STATUSES]
const ELIGIBLE = [...CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES]

function iso(value: Date | null): string | null {
  return value?.toISOString() ?? null
}

function courtesyRecord(row: CourtesyRow): CourtesyRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    slot: row.slot,
    status: row.status,
    email: row.email,
    childName: row.childName,
    indicatedVia: row.indicatedVia,
    indicatedBy: row.indicatedBy,
    indicatedByName: row.indicatedByName,
    indicatedAt: row.indicatedAt.toISOString(),
    inviteExpiresAt: row.inviteExpiresAt.toISOString(),
    accountId: row.accountId,
    enrollmentId: row.enrollmentId,
    acceptedAt: iso(row.acceptedAt),
    grantedMonth: row.grantedMonth,
    accessUntil: iso(row.accessUntil),
    renewalStoppedAt: iso(row.renewalStoppedAt),
    renewalStoppedBy: row.renewalStoppedBy,
    endingNotifiedAt: iso(row.endingNotifiedAt),
    endedAt: iso(row.endedAt),
    endedReason: row.endedReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function grantRecord(row: GrantRow): CourtesyGrantRecord {
  return {
    courtesyId: row.courtesyId,
    institutionId: row.institutionId,
    month: row.month,
    sourceId: row.sourceId,
    deliveryId: row.deliveryId,
    expiresAt: row.expiresAt.toISOString(),
    status: row.status,
    attempts: row.attempts,
    lastStatus: row.lastStatus,
    grantedAt: iso(row.grantedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function countRecord(row: CountRow): CourtesyCountRecord {
  return {
    institutionId: row.institutionId,
    payingFamilies: row.payingFamilies,
    countedOn: row.countedOn,
    countedAt: row.countedAt.toISOString(),
  }
}

const institutionColumns = {
  id: institutions.id,
  name: institutions.name,
  kind: institutions.kind,
  status: institutions.status,
  contractModes: institutions.contractModes,
}

function institutionOf(row: CourtesyInstitution): CourtesyInstitution {
  return { ...row, contractModes: [...row.contractModes] }
}

/**
 * A posição da `ativa` entre as ativas da instituição, pela vaga (`dense_rank`); `null` nas outras.
 * O `partition by` inclui a situação: a janela de cada linha só conta as da mesma situação.
 */
const rankColumn = sql<
  number | null
>`case when ${courtesies.status} = 'ativa' then (dense_rank() over (partition by ${courtesies.institutionId}, ${courtesies.status} order by ${courtesies.slot}))::int end`

const itemColumns = {
  courtesy: courtesies,
  enrollment: {
    id: enrollments.id,
    accountId: enrollments.accountId,
    childName: enrollments.childName,
    status: enrollments.status,
  },
  rank: rankColumn,
}

function itemOf(row: {
  courtesy: CourtesyRow
  enrollment: CourtesyListItem['enrollment']
  rank: number | null
}): CourtesyListItem {
  return {
    courtesy: courtesyRecord(row.courtesy),
    enrollment: row.enrollment ? { ...row.enrollment } : null,
    rank: row.courtesy.status === 'ativa' ? (row.rank ?? null) : null,
  }
}

/**
 * As abertas (pela vaga) e as 10 últimas fechadas. Sem `institutionId` (o espaço), a política de
 * linha decide; com ele (a equipe), o filtro é a instituição pedida.
 */
async function listItems(tx: Transaction, institutionId?: string): Promise<CourtesyListItem[]> {
  const scope = institutionId ? eq(courtesies.institutionId, institutionId) : undefined
  const open = await tx
    .select(itemColumns)
    .from(courtesies)
    .leftJoin(enrollments, eq(enrollments.id, courtesies.enrollmentId))
    .where(and(inArray(courtesies.status, OPEN), scope))
    .orderBy(asc(courtesies.slot))
  const closed = await tx
    .select(itemColumns)
    .from(courtesies)
    .leftJoin(enrollments, eq(enrollments.id, courtesies.enrollmentId))
    .where(and(inArray(courtesies.status, ['encerrada', 'cancelada']), scope))
    .orderBy(desc(courtesies.endedAt), desc(courtesies.id))
    .limit(CLOSED_SHOWN)
  return [...open, ...closed].map(itemOf)
}

/** O código ativo mais antigo da instituição (o link do e-mail da indicação). */
async function oldestActiveCode(tx: Transaction, institutionId?: string): Promise<string | null> {
  const [row] = await tx
    .select({ code: institutionCodes.code })
    .from(institutionCodes)
    .where(
      and(
        eq(institutionCodes.status, 'active'),
        institutionId ? eq(institutionCodes.institutionId, institutionId) : undefined,
      ),
    )
    .orderBy(asc(institutionCodes.createdAt), asc(institutionCodes.id))
    .limit(1)
  return row?.code ?? null
}

/** Qual único parcial das abertas o banco segurou (`null` quando não é violação de único). */
function conflictKind(error: unknown): CourtesyConflictKind | null {
  if (!isUniqueViolation(error)) return null
  switch (uniqueConstraintName(error)) {
    case 'courtesies_open_email_uq':
      return 'email'
    case 'courtesies_open_account_uq':
      return 'account'
    case 'courtesies_open_enrollment_uq':
      return 'enrollment'
    default:
      return 'slot'
  }
}

/**
 * A porta do ESPAÇO da instituição (`withInstitution`). ⚠️ As consultas não filtram por
 * `institution_id` de propósito: quem filtra é a política de linha do banco.
 */
export class DrizzleCourtesyTenantRepository implements CourtesyTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  private run<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return withInstitution(this.db, this.institutionId, fn)
  }

  board(): Promise<CourtesyBoard | null> {
    return this.run(async (tx) => {
      const [institution] = await tx.select(institutionColumns).from(institutions).limit(1)
      if (!institution) return null
      const [count] = await tx.select().from(courtesyCounts).limit(1)
      return {
        institution: institutionOf(institution),
        count: count ? countRecord(count) : null,
        oldestActiveCode: await oldestActiveCode(tx),
        items: await listItems(tx),
      }
    })
  }

  find(courtesyId: string): Promise<CourtesyRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx.select().from(courtesies).where(eq(courtesies.id, courtesyId)).limit(1)
      return row ? courtesyRecord(row) : null
    })
  }

  async insertIndicated(input: NewCourtesy): Promise<InsertIndicatedResult> {
    try {
      return await this.run(async (tx): Promise<InsertIndicatedResult> => {
        const [count] = await tx
          .select({ payingFamilies: courtesyCounts.payingFamilies })
          .from(courtesyCounts)
          .limit(1)
        const slots = courtesySlots(count?.payingFamilies ?? 0)
        const open = await tx
          .select({ slot: courtesies.slot, email: courtesies.email })
          .from(courtesies)
          .where(inArray(courtesies.status, OPEN))
        if (open.some((c) => c.email === input.email)) return { outcome: 'exists' }
        if (open.length >= slots) return { outcome: 'no-slot' }
        // O menor número de vaga livre (as abertas acima das vagas de hoje não ocupam número
        // abaixo delas).
        const taken = new Set(open.map((c) => c.slot))
        let slot = 1
        while (taken.has(slot)) slot += 1
        if (slot > slots) return { outcome: 'no-slot' }
        const [row] = await tx
          .insert(courtesies)
          .values({
            institutionId: this.institutionId,
            slot,
            email: input.email,
            childName: input.childName,
            indicatedVia: input.indicatedVia,
            indicatedBy: input.indicatedBy,
            indicatedByName: input.indicatedByName,
            inviteExpiresAt: input.inviteExpiresAt,
          })
          .returning()
        if (!row) throw new Error('Cortesia não gravada')
        return { outcome: 'inserted', courtesy: courtesyRecord(row) }
      })
    } catch (error) {
      // Duas indicações ao mesmo tempo: o único parcial segura; a transação já caiu.
      const kind = conflictKind(error)
      if (kind) throw new CourtesyConflictError(kind)
      throw error
    }
  }

  cancel(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({ status: 'cancelada', endedAt: at, endedReason: 'cancelada', updatedAt: sql`now()` })
        .where(and(eq(courtesies.id, courtesyId), eq(courtesies.status, 'indicada')))
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }

  stopRenewal(courtesyId: string, actorId: string, at: Date): Promise<CourtesyRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({ renewalStoppedAt: at, renewalStoppedBy: actorId, updatedAt: sql`now()` })
        .where(
          and(
            eq(courtesies.id, courtesyId),
            eq(courtesies.status, 'ativa'),
            isNull(courtesies.renewalStoppedAt),
          ),
        )
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }
}

/**
 * A porta da EQUIPE e do SISTEMA (`withStaff`). ⚠️ A leitura da família (`findOpenFor`) filtra
 * SEMPRE pela instituição e pelo e-mail da sessão: é a autorização.
 */
export class DrizzleCourtesyRepository implements CourtesyRepository {
  constructor(private readonly db: Database) {}

  listPayerCandidates(
    afterAccountId: string | null,
    accountLimit: number,
  ): Promise<CodePlanPayerCandidate[]> {
    return withStaff(this.db, async (tx) => {
      const eligible = inArray(enrollments.status, ELIGIBLE)
      const accounts = await tx
        .selectDistinct({ accountId: enrollments.accountId })
        .from(enrollments)
        .where(
          and(eligible, afterAccountId ? gt(enrollments.accountId, afterAccountId) : undefined),
        )
        .orderBy(asc(enrollments.accountId))
        .limit(accountLimit)
      if (accounts.length === 0) return []
      const rows = await tx
        .select({
          accountId: enrollments.accountId,
          institutionId: enrollments.institutionId,
          enrollmentId: enrollments.id,
          confirmedAt: enrollments.confirmedAt,
          paidHere: sql<boolean>`${enrollmentPlans.enrollmentId} is not null`,
        })
        .from(enrollments)
        .leftJoin(
          enrollmentPlans,
          and(
            eq(enrollmentPlans.enrollmentId, enrollments.id),
            eq(enrollmentPlans.planSource, 'pagamento'),
          ),
        )
        .where(
          and(
            eligible,
            inArray(
              enrollments.accountId,
              accounts.map((a) => a.accountId),
            ),
          ),
        )
        .orderBy(asc(enrollments.accountId), asc(enrollments.confirmedAt), asc(enrollments.id))
      return rows.map((row) => ({
        accountId: row.accountId,
        institutionId: row.institutionId,
        enrollmentId: row.enrollmentId,
        // As elegíveis sempre têm a data (CHECKs da confirmação e da espera da criança).
        confirmedAt: row.confirmedAt?.toISOString() ?? '',
        paidHere: row.paidHere === true,
      }))
    })
  }

  writeCounts(counts: ReadonlyMap<string, number>, countedOn: string): Promise<number> {
    return withStaff(this.db, async (tx) => {
      // Todas as instituições: quem não tem o modo `codigo` fica com zero (o número antigo não
      // sobra), e o dia avança mesmo sem nenhuma com `codigo`.
      const rows = await tx
        .select({ id: institutions.id, contractModes: institutions.contractModes })
        .from(institutions)
      if (rows.length === 0) return 0
      await tx
        .insert(courtesyCounts)
        .values(
          rows.map((row) => ({
            institutionId: row.id,
            payingFamilies: row.contractModes.includes('codigo') ? (counts.get(row.id) ?? 0) : 0,
            countedOn,
          })),
        )
        .onConflictDoUpdate({
          target: courtesyCounts.institutionId,
          set: {
            payingFamilies: sql`excluded.paying_families`,
            countedOn: sql`excluded.counted_on`,
            countedAt: sql`now()`,
          },
        })
      return rows.length
    })
  }

  latestCountedOn(): Promise<string | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({ latest: sql<string | null>`max(${courtesyCounts.countedOn})::text` })
        .from(courtesyCounts)
      return row?.latest ?? null
    })
  }

  findOpenFor(institutionId: string, email: string): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select()
        .from(courtesies)
        .where(
          and(
            eq(courtesies.institutionId, institutionId),
            eq(courtesies.email, email),
            inArray(courtesies.status, OPEN),
          ),
        )
        .limit(1)
      return row ? courtesyRecord(row) : null
    })
  }

  async bind(
    courtesyId: string,
    accountId: string,
    enrollmentId: string,
  ): Promise<CourtesyRecord | null> {
    try {
      return await withStaff(this.db, async (tx) => {
        const [row] = await tx
          .update(courtesies)
          .set({ accountId, enrollmentId, updatedAt: sql`now()` })
          .where(
            and(
              eq(courtesies.id, courtesyId),
              eq(courtesies.status, 'indicada'),
              or(isNull(courtesies.accountId), eq(courtesies.accountId, accountId)),
              or(isNull(courtesies.enrollmentId), eq(courtesies.enrollmentId, enrollmentId)),
            ),
          )
          .returning()
        return row ? courtesyRecord(row) : null
      })
    } catch (error) {
      const kind = conflictKind(error)
      if (kind) throw new CourtesyConflictError(kind)
      throw error
    }
  }

  ensureGrantRow(input: CourtesyGrantInput): Promise<CourtesyGrantRecord> {
    return withStaff(this.db, async (tx) => {
      await tx
        .insert(courtesyGrants)
        .values({
          courtesyId: input.courtesyId,
          institutionId: input.institutionId,
          month: input.month,
          sourceId: input.sourceId,
          deliveryId: input.deliveryId,
          expiresAt: input.expiresAt,
        })
        .onConflictDoNothing({ target: [courtesyGrants.courtesyId, courtesyGrants.month] })
      const [row] = await tx
        .select()
        .from(courtesyGrants)
        .where(
          and(
            eq(courtesyGrants.courtesyId, input.courtesyId),
            eq(courtesyGrants.month, input.month),
          ),
        )
        .limit(1)
      if (!row) throw new Error('Linha da liberação não gravada')
      return grantRecord(row)
    })
  }

  markGrant(
    courtesyId: string,
    month: string,
    result: { outcome: CourtesyGrantOutcome; httpStatus: number; countAttempt?: boolean },
  ): Promise<CourtesyGrantRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(courtesyGrants)
        .set({
          status: result.outcome,
          attempts:
            result.countAttempt === false
              ? sql`${courtesyGrants.attempts}`
              : sql`${courtesyGrants.attempts} + 1`,
          lastStatus: result.httpStatus,
          grantedAt: result.outcome === 'liberada' ? sql`now()` : null,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(courtesyGrants.courtesyId, courtesyId),
            eq(courtesyGrants.month, month),
            eq(courtesyGrants.status, 'pendente'),
          ),
        )
        .returning()
      return row ? grantRecord(row) : null
    })
  }

  discardPendingGrant(courtesyId: string, month: string): Promise<boolean> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .delete(courtesyGrants)
        .where(
          and(
            eq(courtesyGrants.courtesyId, courtesyId),
            eq(courtesyGrants.month, month),
            eq(courtesyGrants.status, 'pendente'),
          ),
        )
        .returning({ month: courtesyGrants.month })
      return rows.length > 0
    })
  }

  stopRenewalBySystem(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({ renewalStoppedAt: at, updatedAt: sql`now()` })
        .where(
          and(
            eq(courtesies.id, courtesyId),
            eq(courtesies.status, 'ativa'),
            isNull(courtesies.renewalStoppedAt),
          ),
        )
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }

  recordGrantedMonth(
    courtesyId: string,
    month: string,
    accessUntil: Date,
  ): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({ grantedMonth: month, accessUntil, endingNotifiedAt: null, updatedAt: sql`now()` })
        .where(
          and(
            eq(courtesies.id, courtesyId),
            inArray(courtesies.status, OPEN),
            or(isNull(courtesies.grantedMonth), lt(courtesies.grantedMonth, month)),
          ),
        )
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }

  activate(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({ status: 'ativa', acceptedAt: at, updatedAt: sql`now()` })
        .where(
          and(
            eq(courtesies.id, courtesyId),
            eq(courtesies.status, 'indicada'),
            isNotNull(courtesies.accountId),
            isNotNull(courtesies.enrollmentId),
            isNotNull(courtesies.grantedMonth),
          ),
        )
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }

  findById(courtesyId: string): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx.select().from(courtesies).where(eq(courtesies.id, courtesyId)).limit(1)
      return row ? courtesyRecord(row) : null
    })
  }

  listCycleWork(): Promise<CourtesyCycleItem[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({
          ...itemColumns,
          institution: institutionColumns,
          payingFamilies: sql<number>`coalesce(${courtesyCounts.payingFamilies}, 0)::int`,
        })
        .from(courtesies)
        .innerJoin(institutions, eq(institutions.id, courtesies.institutionId))
        .leftJoin(enrollments, eq(enrollments.id, courtesies.enrollmentId))
        .leftJoin(courtesyCounts, eq(courtesyCounts.institutionId, courtesies.institutionId))
        .where(
          or(
            eq(courtesies.status, 'ativa'),
            and(eq(courtesies.status, 'indicada'), isNotNull(courtesies.enrollmentId)),
          ),
        )
        .orderBy(asc(courtesies.institutionId), asc(courtesies.slot))
      return rows.map((row) => ({
        ...itemOf(row),
        institution: institutionOf(row.institution),
        payingFamilies: Number(row.payingFamilies),
      }))
    })
  }

  listPendingGrants(): Promise<CourtesyGrantRecord[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({ grant: courtesyGrants })
        .from(courtesyGrants)
        .innerJoin(courtesies, eq(courtesies.id, courtesyGrants.courtesyId))
        .where(and(eq(courtesyGrants.status, 'pendente'), inArray(courtesies.status, OPEN)))
        .orderBy(asc(courtesyGrants.createdAt), asc(courtesyGrants.courtesyId))
      return rows.map((row) => grantRecord(row.grant))
    })
  }

  markEndingNotified(courtesyId: string, at: Date): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({ endingNotifiedAt: at, updatedAt: sql`now()` })
        .where(
          and(
            eq(courtesies.id, courtesyId),
            eq(courtesies.status, 'ativa'),
            isNull(courtesies.endingNotifiedAt),
          ),
        )
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }

  end(
    courtesyId: string,
    from: 'indicada' | 'ativa',
    reason: CourtesyEndReason,
    at: Date,
  ): Promise<CourtesyRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(courtesies)
        .set({
          status: from === 'ativa' ? 'encerrada' : 'cancelada',
          endedAt: at,
          endedReason: reason,
          updatedAt: sql`now()`,
        })
        .where(and(eq(courtesies.id, courtesyId), eq(courtesies.status, from)))
        .returning()
      return row ? courtesyRecord(row) : null
    })
  }

  expireInvites(now: Date): Promise<number> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .update(courtesies)
        .set({ status: 'cancelada', endedAt: now, endedReason: 'prazo', updatedAt: sql`now()` })
        .where(
          and(
            eq(courtesies.status, 'indicada'),
            lt(courtesies.inviteExpiresAt, now),
            // Sem nenhum mês liberado: a sem conta e a presa cujo aceite nunca liberou.
            isNull(courtesies.grantedMonth),
            // ⚠️ Nomes qualificados à mão: numa consulta de uma tabela só o drizzle escreve a coluna
            // sem a tabela, e dentro da subconsulta ela poderia cair na tabela de dentro.
            sql`not exists (select 1 from "institutions"."courtesy_grants" g where g.courtesy_id = "institutions"."courtesies"."id" and g.status = 'liberada')`,
          ),
        )
        .returning({ id: courtesies.id })
      return rows.length
    })
  }

  adminBoard(institutionId: string): Promise<CourtesyAdminBoard | null> {
    return withStaff(this.db, async (tx) => {
      const [institution] = await tx
        .select(institutionColumns)
        .from(institutions)
        .where(eq(institutions.id, institutionId))
        .limit(1)
      if (!institution) return null
      const [count] = await tx
        .select()
        .from(courtesyCounts)
        .where(eq(courtesyCounts.institutionId, institutionId))
        .limit(1)
      const grants = await tx
        .select()
        .from(courtesyGrants)
        .where(eq(courtesyGrants.institutionId, institutionId))
        .orderBy(asc(courtesyGrants.month))
      return {
        institution: institutionOf(institution),
        count: count ? countRecord(count) : null,
        oldestActiveCode: await oldestActiveCode(tx, institutionId),
        items: await listItems(tx, institutionId),
        grants: grants.map(grantRecord),
      }
    })
  }
}

/** Fábrica do espaço de cada instituição para a cortesia (uma instância por pedido). */
export function courtesyTenantFactory(db: Database) {
  return (institutionId: string): CourtesyTenantRepository =>
    new DrizzleCourtesyTenantRepository(db, institutionId)
}
