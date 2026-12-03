import {
  CODE_PLAN_OFFER_SLUG_PREFIX,
  CODE_PLAN_PRODUCT_SKU,
  INSTITUTION_SOURCE_PREFIX,
} from '@sistemazero/core/family-tier'
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  lte,
  ne,
  notInArray,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import { EntitlementAggregate } from '../../../domain/entitlement/entitlement.aggregate'
import { EntitlementAccessUnavailableError } from '../../../domain/entitlement/entitlement-access-definition'
import type { EntitlementReadModel } from '../../../domain/entitlement/entitlement-read-model'
import type { CourseEntitlementReadDecision } from '../../../domain/ports/entitlement-access-read.port'
import type {
  EntitlementRepository,
  ListMembersFilter,
  ListMembersResult,
} from '../../../domain/ports/entitlement-repository.port'
import type { MembersDatabaseExecutor } from './db'
import {
  activeEntitlementAccess,
  activeLicensedEntitlementAccess,
  latestLicensedEntitlementExpiry,
  unavailableLicensedEntitlementAccess,
} from './entitlement-access.predicate'
import {
  DrizzleEntitlementAccessReader,
  ENTITLEMENT_ACCESS_READ_LIMIT,
} from './entitlement-access.reader'
import { rethrowFinancialWriterError } from './financial-writer-error'
import { courses, entitlements } from './schema'

type Row = typeof entitlements.$inferSelect
type InsertRow = typeof entitlements.$inferInsert

class EntitlementBatchConflict extends Error {
  constructor() {
    super('entitlement batch conflict')
  }
}

function fromRow(row: Row): EntitlementAggregate {
  return EntitlementAggregate.restore({
    id: row.id,
    version: row.version,
    userId: row.userId,
    productId: row.productId,
    productKind: row.productKind,
    accessType: row.accessType,
    courseRef: row.courseRef,
    offerId: row.offerId,
    snapshot: row.snapshot,
    status: row.status,
    sourceKind: row.sourceKind,
    sourceId: row.sourceId,
    subscriptionId: row.subscriptionId,
    grantedAt: row.grantedAt,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    idempotencyKey: row.idempotencyKey,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  })
}

/** Reads proved access on the caller's transaction, without rebuilding grants from receipts. */
export async function readActiveEntitlements(
  db: MembersDatabaseExecutor,
  userId: string,
  now: Date,
): Promise<EntitlementReadModel[]> {
  return readActiveEntitlementModels(db, userId, now, false)
}

/** Locks the same candidate receipts before evaluating their current access proof. */
export async function readActiveEntitlementsForReservation(
  tx: MembersDatabaseExecutor,
  userId: string,
  now: Date,
): Promise<EntitlementReadModel[]> {
  return readActiveEntitlementModels(tx, userId, now, true)
}

async function readActiveEntitlementModels(
  db: MembersDatabaseExecutor,
  userId: string,
  now: Date,
  lockRows: boolean,
): Promise<EntitlementReadModel[]> {
  const at = new Date(now.getTime()),
    reader = new DrizzleEntitlementAccessReader(db, userId)
  if (!Number.isFinite(at.getTime()) || at.getUTCFullYear() < 100 || at.getUTCFullYear() > 9999)
    throw new EntitlementAccessUnavailableError()
  const query = db
    .select({ id: entitlements.id })
    .from(entitlements)
    .where(
      and(
        eq(entitlements.userId, userId),
        sql`members.projected_entitlement_access_active(${userId}::uuid,${entitlements.id},${at.toISOString()}::timestamptz)`,
      ),
    )
    .orderBy(asc(entitlements.id))
    .limit(ENTITLEMENT_ACCESS_READ_LIMIT + 1)
  const candidates = await (lockRows ? query.for('share') : query)
  if (candidates.length > ENTITLEMENT_ACCESS_READ_LIMIT)
    throw new EntitlementAccessUnavailableError()
  // Membership may change before this second statement. Every returned original and its
  // decision still share the reader's MVCC snapshot; deleted/inactive rows never grant access.
  const models = await reader.readMany(
    candidates.map((row) => row.id),
    at,
  )
  return [...models.values()].filter(
    (model): model is EntitlementReadModel => model?.isActiveAt(at) === true,
  )
}

function toInsertRow(entitlement: EntitlementAggregate): InsertRow {
  const s = entitlement.toSnapshot()
  return {
    id: s.id,
    version: s.version,
    userId: s.userId,
    productId: s.productId,
    productKind: s.productKind,
    accessType: s.accessType,
    courseRef: s.courseRef,
    offerId: s.offerId,
    snapshot: s.snapshot,
    status: s.status,
    sourceKind: s.sourceKind,
    sourceId: s.sourceId,
    subscriptionId: s.subscriptionId,
    grantedAt: s.grantedAt,
    expiresAt: s.expiresAt,
    revokedAt: s.revokedAt,
    idempotencyKey: s.idempotencyKey,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  }
}

export class DrizzleEntitlementRepository implements EntitlementRepository {
  constructor(private readonly db: MembersDatabaseExecutor) {}

  async findByIdempotencyKey(idempotencyKey: string): Promise<EntitlementAggregate | null> {
    const [row] = await this.db
      .select()
      .from(entitlements)
      .where(eq(entitlements.idempotencyKey, idempotencyKey))
      .limit(1)
    return row ? fromRow(row) : null
  }

  async findById(id: string): Promise<EntitlementAggregate | null> {
    const [row] = await this.db.select().from(entitlements).where(eq(entitlements.id, id)).limit(1)
    return row ? fromRow(row) : null
  }

  async save(entitlement: EntitlementAggregate): Promise<boolean> {
    const inserted = await this.db
      .insert(entitlements)
      .values(toInsertRow(entitlement))
      // Sem alvo: cobre QUALQUER índice único (idempotency_key E
      // user_product_source) — um conflito em qualquer um vira no-op (false), não
      // exceção. Defesa contra um caminho futuro que derive a idempotencyKey diferente.
      .onConflictDoNothing()
      .returning({ id: entitlements.id })
      .catch(rethrowFinancialWriterError)
    return inserted.length > 0
  }

  async saveMany(items: EntitlementAggregate[]): Promise<boolean> {
    if (items.length === 0) return true
    try {
      await this.db.transaction(async (tx) => {
        for (const item of items) {
          const inserted = await tx
            .insert(entitlements)
            .values(toInsertRow(item))
            // Mesmo perfil do `save`: qualquer índice único conflitante aborta
            // o lote inteiro (rollback da transaction via exceção controlada).
            .onConflictDoNothing()
            .returning({ id: entitlements.id })
          if (inserted.length === 0) throw new EntitlementBatchConflict()
        }
      })
      return true
    } catch (error) {
      if (error instanceof EntitlementBatchConflict) return false
      rethrowFinancialWriterError(error)
    }
  }

  async update(entitlement: EntitlementAggregate): Promise<boolean> {
    const s = entitlement.toSnapshot()
    const updated = await this.db
      .update(entitlements)
      .set({
        status: s.status,
        expiresAt: s.expiresAt,
        revokedAt: s.revokedAt,
        updatedAt: s.updatedAt,
        version: s.version + 1,
      })
      .where(and(eq(entitlements.id, s.id), eq(entitlements.version, s.version)))
      .returning({ id: entitlements.id })
      .catch(rethrowFinancialWriterError)
    return updated.length > 0
  }

  async resolveCourseAccess(
    userId: string,
    courseRef: string,
    now: Date,
    opts?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<CourseEntitlementReadDecision> {
    return new DrizzleEntitlementAccessReader(this.db, userId).resolveCourse(courseRef, now, opts)
  }

  async resolveCourseAccessBatch(
    userId: string,
    courseRefs: readonly string[],
    now: Date,
    opts?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<ReadonlyMap<string, CourseEntitlementReadDecision>> {
    return new DrizzleEntitlementAccessReader(this.db, userId).resolveCourses(courseRefs, now, opts)
  }

  async listActiveByUser(userId: string, now: Date): Promise<EntitlementReadModel[]> {
    return readActiveEntitlements(this.db, userId, now)
  }

  async latestActiveFixedExpiry(
    userId: string,
    offerSlug: string,
    now: Date,
    excludeSourceId?: string,
    asOf: Date = now,
  ): Promise<Date | null> {
    const [row] = await this.db
      .select({
        unavailable: sql<boolean>`coalesce(bool_or(${unavailableLicensedEntitlementAccess(entitlements, asOf)}),false)`,
        latest:
          sql<Date | null>`max(${latestLicensedEntitlementExpiry(entitlements, now, asOf)})`.mapWith(
            entitlements.expiresAt,
          ),
      })
      .from(entitlements)
      .where(
        and(
          eq(entitlements.userId, userId),
          // Nunca uma assinatura: a renovação antecipada é só da compra de prazo fixo.
          eq(entitlements.sourceKind, 'payment'),
          sql`${entitlements.snapshot} ->> 'offerSlug' = ${offerSlug}`,
          sql`${entitlements.snapshot} -> 'accessPolicy' ->> 'mode' = 'fixed'`,
          excludeSourceId ? ne(entitlements.sourceId, excludeSourceId) : undefined,
        ),
      )
    if (row?.unavailable) throw new EntitlementAccessUnavailableError()
    const latest = row?.latest
    return latest ? new Date(latest) : null
  }

  /**
   * Espelho SQL do `isPaidCodePlanEntitlement` do core (lote 16). As constantes vêm do core; o
   * prefixo é conferido por `left()` (nunca LIKE com curinga: `_` e `%` no slug casariam
   * qualquer coisa); `starts_with` não estraga o índice de `user_id` (`entitlements_user_idx`).
   */
  async listCodePlanPayerAccounts(accountIds: readonly string[], now: Date): Promise<string[]> {
    if (accountIds.length === 0) return []
    const offerSlug = sql`${entitlements.snapshot} ->> 'offerSlug'`
    const rows = await this.db
      .selectDistinct({ userId: entitlements.userId })
      .from(entitlements)
      .where(
        and(
          inArray(entitlements.userId, [...accountIds]),
          activeLicensedEntitlementAccess(entitlements, now),
          inArray(entitlements.sourceKind, ['payment', 'subscription']),
          sql`left(${entitlements.sourceId}, ${INSTITUTION_SOURCE_PREFIX.length}) <> ${INSTITUTION_SOURCE_PREFIX}`,
          sql`jsonb_typeof(${entitlements.snapshot} -> 'offerSlug') = 'string'`,
          or(
            sql`${offerSlug} = ${CODE_PLAN_PRODUCT_SKU}`,
            sql`left(${offerSlug}, ${CODE_PLAN_OFFER_SLUG_PREFIX.length}) = ${CODE_PLAN_OFFER_SLUG_PREFIX}`,
          ),
        ),
      )
    return rows.map((row) => row.userId)
  }

  async readAccessByIds(userId: string, ids: readonly string[], now: Date) {
    return new DrizzleEntitlementAccessReader(this.db, userId).readMany(ids, now)
  }

  async listByUserId(userId: string): Promise<EntitlementAggregate[]> {
    const rows = await this.db
      .select()
      .from(entitlements)
      .where(eq(entitlements.userId, userId))
      .orderBy(desc(entitlements.grantedAt))
    return rows.map(fromRow)
  }

  async listMembers(filter: ListMembersFilter, now: Date): Promise<ListMembersResult> {
    // Predicado "ativo agora" reusado p/ `activeCount` e p/ o filtro de status='active'.
    // ⚠️ Em fragmento `sql` cru o Drizzle NÃO aplica o mapper da coluna: um Date
    // viraria `toString()` JS (inparseável no PG → 500). Passe ISO + cast.
    const activeFilter = activeEntitlementAccess(entitlements, now)

    // Membership (HAVING): mantém o grupo se ele tem ≥1 matrícula que casa o filtro.
    // As contagens do sumário continuam sobre o conjunto TODO do membro (não filtrado).
    const having: SQL[] = []
    if (filter.learner === 'parents') {
      const parentGrant = sql`(${entitlements.accessType} = 'all_kids_courses' or
        (${entitlements.accessType} = 'course' and exists (
          select 1 from ${courses} where ${courses.slug} = ${entitlements.courseRef}
            and ${courses.audience} = 'kids' and ${courses.learner} = 'parents'
        )))`
      const matching: SQL[] = [parentGrant]
      if (filter.status === 'active') matching.push(activeFilter)
      else if (filter.status) matching.push(sql`${entitlements.status}::text = ${filter.status}`)
      if (filter.courseRef) matching.push(sql`${entitlements.courseRef} = ${filter.courseRef}`)
      having.push(sql`count(*) filter (where ${and(...matching)}) > 0`)
    } else {
      if (filter.status === 'active') {
        having.push(sql`count(*) filter (where ${activeFilter}) > 0`)
      } else if (filter.status) {
        having.push(
          sql`count(*) filter (where ${entitlements.status}::text = ${filter.status}) > 0`,
        )
      }
      if (filter.courseRef) {
        having.push(
          sql`count(*) filter (where ${entitlements.courseRef} = ${filter.courseRef}) > 0`,
        )
      }
    }
    // Todo grupo tem ≥1 linha → `count(*) > 0` é no-op (quando não há filtro).
    const havingCond = having.length > 0 ? and(...having) : sql`count(*) > 0`

    const rows = await this.db
      .select({
        userId: entitlements.userId,
        totalCount: sql<number>`count(*)::int`,
        activeCount: sql<number>`count(*) filter (where ${activeFilter})::int`,
        lastGrantedAt: sql<Date>`max(${entitlements.grantedAt})`,
        courseRefs: sql<
          string[]
        >`coalesce(array_agg(distinct ${entitlements.courseRef}) filter (where ${entitlements.courseRef} is not null), '{}')`,
      })
      .from(entitlements)
      .groupBy(entitlements.userId)
      .having(havingCond)
      .orderBy(sql`max(${entitlements.grantedAt}) desc`, asc(entitlements.userId))
      .limit(filter.limit)
      .offset(filter.offset)

    // Total = nº de GRUPOS que passam no filtro (subquery — não conta linhas).
    const grouped = this.db
      .select({ userId: entitlements.userId })
      .from(entitlements)
      .groupBy(entitlements.userId)
      .having(havingCond)
      .as('grouped')
    const [totalRow] = await this.db.select({ total: sql<number>`count(*)::int` }).from(grouped)

    return {
      items: rows.map((r) => ({
        userId: r.userId,
        totalCount: r.totalCount,
        activeCount: r.activeCount,
        lastGrantedAt: new Date(r.lastGrantedAt),
        courseRefs: r.courseRefs ?? [],
      })),
      total: totalRow?.total ?? 0,
    }
  }

  async revokeBySubscriptionId(
    subscriptionId: string,
    now: Date,
  ): Promise<{ affected: number; userIds: string[] }> {
    const updated = await this.db
      .update(entitlements)
      .set({
        status: 'revoked',
        revokedAt: now,
        updatedAt: now,
        version: sql`${entitlements.version} + 1`,
      })
      .where(
        and(eq(entitlements.subscriptionId, subscriptionId), ne(entitlements.status, 'revoked')),
      )
      .returning({ userId: entitlements.userId })
      .catch(rethrowFinancialWriterError)
    return { affected: updated.length, userIds: [...new Set(updated.map((r) => r.userId))] }
  }

  async expireBySubscriptionId(
    subscriptionId: string,
    now: Date,
  ): Promise<{ affected: number; userIds: string[] }> {
    const updated = await this.db
      .update(entitlements)
      .set({ status: 'expired', updatedAt: now, version: sql`${entitlements.version} + 1` })
      .where(
        and(
          eq(entitlements.subscriptionId, subscriptionId),
          notInArray(entitlements.status, ['revoked', 'expired']),
        ),
      )
      .returning({ userId: entitlements.userId })
      .catch(rethrowFinancialWriterError)
    return { affected: updated.length, userIds: [...new Set(updated.map((r) => r.userId))] }
  }

  async expireLapsed(now: Date, limit: number): Promise<number> {
    // A validade já EMBUTE a carência (`computeExpiry` soma os dias de graça), então
    // vencer exatamente em `expires_at` é o certo. Vitalícia (`null`) nunca entra.
    // ⭐ Seguro por desenho: se a renovação chegar depois, `extendTo` REATIVA a
    // vencida (a régua do agregado já previa isso) — marcar não fecha porta.
    const alvos = this.db
      .select({ id: entitlements.id })
      .from(entitlements)
      .where(
        and(
          eq(entitlements.status, 'active'),
          isNotNull(entitlements.expiresAt),
          lte(entitlements.expiresAt, now),
        ),
      )
      .limit(limit)
    const updated = await this.db
      .update(entitlements)
      .set({ status: 'expired', updatedAt: now, version: sql`${entitlements.version} + 1` })
      // O SELECT interno pode ter visto a versão anterior de uma linha que estava
      // bloqueada por uma renovação. No READ COMMITTED, o Postgres reavalia ESTE
      // predicado após o lock: repetir a régua aqui impede o sweep de sobrescrever
      // a validade futura que acabou de ser confirmada.
      .where(
        and(
          inArray(entitlements.id, alvos),
          eq(entitlements.status, 'active'),
          isNotNull(entitlements.expiresAt),
          lte(entitlements.expiresAt, now),
        ),
      )
      .returning({ id: entitlements.id })
    return updated.length
  }
}
