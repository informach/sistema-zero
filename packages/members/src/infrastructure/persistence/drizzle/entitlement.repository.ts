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
  gt,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  notInArray,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import { EntitlementAggregate } from '../../../domain/entitlement/entitlement.aggregate'
import type {
  CourseGrantFilter,
  EntitlementRepository,
  ListMembersFilter,
  ListMembersResult,
} from '../../../domain/ports/entitlement-repository.port'
import type { Database } from './db'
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

/** Same legacy active predicate/mapper, usable by a qualified read-only transaction. */
export async function readActiveEntitlements(
  db: Pick<Database, 'select'>,
  userId: string,
  now: Date,
) {
  const rows = await activeEntitlementQuery(db, userId, now)
  return rows.map(fromRow)
}

/** A decisão transacional consome as próprias linhas travadas, sem releitura de outro snapshot. */
export async function readActiveEntitlementsForReservation(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  userId: string,
  now: Date,
) {
  const rows = await activeEntitlementQuery(tx, userId, now)
    .orderBy(asc(entitlements.id))
    .for('share')
  return rows.map(fromRow)
}

function activeEntitlementQuery(db: Pick<Database, 'select'>, userId: string, now: Date) {
  return db.select().from(entitlements).where(activePredicate(userId, now))
}

/** Matrícula ativa = `status='active'` E (vitalícia OU dentro da validade). */
function activePredicate(userId: string, now: Date) {
  return and(
    eq(entitlements.userId, userId),
    eq(entitlements.status, 'active'),
    or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, now)),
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
  constructor(private readonly db: Database) {}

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
      throw error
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
    return updated.length > 0
  }

  async findActiveForCourse(
    userId: string,
    courseRef: string,
    now: Date,
    opts?: CourseGrantFilter,
  ): Promise<EntitlementAggregate | null> {
    // Acesso ao curso = matrícula específica (courseRef) OU a chave-mestra da
    // AUDIÊNCIA do curso (`all_courses` p/ adult, `all_kids_courses` p/ kids).
    // Pode haver mais de uma ativa (ex.: vitalícia + assinatura + chave-mestra);
    // escolhe a "mais forte": vitalícia (expiresAt nulo) primeiro, senão a de
    // validade mais distante. `masterType` ausente/null → só a matrícula específica.
    // Acesso por matrícula ESPECÍFICA é só de entitlement `course` (o `courseRef`
    // de um `community` é a chave da comunidade — não casa curso). + master da audiência.
    const ownCourse = and(
      eq(entitlements.accessType, 'course'),
      eq(entitlements.courseRef, courseRef),
      opts?.paymentOnly ? eq(entitlements.sourceKind, 'payment') : undefined,
      opts?.independentOnly || opts?.paymentOnly
        ? and(
            isNull(entitlements.subscriptionId),
            ne(entitlements.sourceKind, 'subscription'),
            lte(entitlements.grantedAt, now),
            isNull(entitlements.revokedAt),
          )
        : undefined,
    )
    const coverage =
      !opts?.paymentOnly && !opts?.independentOnly && opts?.masterType
        ? or(ownCourse, eq(entitlements.accessType, opts.masterType))
        : ownCourse
    const [row] = await this.db
      .select()
      .from(entitlements)
      .where(and(activePredicate(userId, now), coverage))
      .orderBy(sql`${entitlements.expiresAt} is null desc`, desc(entitlements.expiresAt))
      .limit(1)
    return row ? fromRow(row) : null
  }

  async listActiveByUser(userId: string, now: Date): Promise<EntitlementAggregate[]> {
    return readActiveEntitlements(this.db, userId, now)
  }

  async latestActiveFixedExpiry(
    userId: string,
    offerSlug: string,
    now: Date,
    excludeSourceId?: string,
  ): Promise<Date | null> {
    const [row] = await this.db
      .select({
        latest: sql<Date | null>`max(${entitlements.expiresAt})`.mapWith(entitlements.expiresAt),
      })
      .from(entitlements)
      .where(
        and(
          eq(entitlements.userId, userId),
          eq(entitlements.status, 'active'),
          // Nunca uma assinatura: a renovação antecipada é só da compra de prazo fixo.
          eq(entitlements.sourceKind, 'payment'),
          isNotNull(entitlements.expiresAt),
          gt(entitlements.expiresAt, now),
          sql`${entitlements.snapshot} ->> 'offerSlug' = ${offerSlug}`,
          sql`${entitlements.snapshot} -> 'accessPolicy' ->> 'mode' = 'fixed'`,
          excludeSourceId ? ne(entitlements.sourceId, excludeSourceId) : undefined,
        ),
      )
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
          eq(entitlements.status, 'active'),
          or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, now)),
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
    const activeFilter = sql`${entitlements.status} = 'active' and (${entitlements.expiresAt} is null or ${entitlements.expiresAt} > ${now.toISOString()}::timestamptz)`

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
