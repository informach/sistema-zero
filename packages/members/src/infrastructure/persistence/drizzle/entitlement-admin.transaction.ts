import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { desc, eq, sql } from 'drizzle-orm'
import {
  EntitlementConflictError,
  EntitlementNotFoundError,
  InvalidEntitlementCommandError,
} from '../../../domain/entitlement/entitlement.errors'
import { hashEntitlementAdminAction } from '../../../domain/entitlement/entitlement-admin-action'
import type {
  EntitlementAction,
  EntitlementAdminUnitOfWork,
} from '../../../domain/ports/entitlement-admin-transaction.port'
import type { EntitlementRepository } from '../../../domain/ports/entitlement-repository.port'
import { lockBillingAccount } from './billing-owner-lock'
import type { MembersDatabaseExecutor } from './db'
import { DrizzleEntitlementRepository } from './entitlement.repository'
import { entitlementAdminActions } from './entitlement-admin-schema'
import { reactToFinancialEntitlementAdmin } from './financial-entitlement-admin-reaction'
import { invalidateHostingPoliciesAfterAdmin } from './hosting-policy-invalidation'
import { DrizzleIndependentEntitlementAccessStore } from './independent-entitlement-access.store'
import { independentEntitlementGrants } from './independent-entitlement-schema'
import { entitlements } from './schema'

/** Explicit admin intent and its exact local mutation. No network or fabricated financial source. */
export class DrizzleEntitlementAdminUnitOfWork implements EntitlementAdminUnitOfWork {
  constructor(
    private readonly db: Pick<MembersDatabaseExecutor, 'transaction'>,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async run<T>(
    input: { id: string; actorId?: string; action: EntitlementAction; expiresAt?: Date },
    work: (scope: { entitlements: EntitlementRepository; now: Date }) => Promise<T>,
  ): Promise<T> {
    const identity = IdentityUuidSchema.safeParse(input.id),
      actor = IdentityUuidSchema.safeParse(input.actorId)
    if (
      !identity.success ||
      !actor.success ||
      !['revoke', 'expire', 'extend'].includes(input.action)
    )
      throw new InvalidEntitlementCommandError(
        'Não foi possível identificar o responsável pela alteração.',
      )
    const id = identity.data,
      actorId = actor.data,
      action = input.action
    const requestedExpiresAt =
      action === 'extend' && input.expiresAt ? new Date(input.expiresAt.getTime()) : null
    if (
      action === 'extend' &&
      (!requestedExpiresAt ||
        !Number.isFinite(requestedExpiresAt.getTime()) ||
        requestedExpiresAt.getUTCFullYear() > 9999)
    )
      throw new InvalidEntitlementCommandError(
        'A ação "extend" exige uma validade válida no futuro.',
      )
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const [hint] = await tx
        .select({ userId: entitlements.userId })
        .from(entitlements)
        .where(eq(entitlements.id, id))
      if (!hint) throw new EntitlementNotFoundError()
      // This is the stored entitlement owner lock. It never creates an Auth account/profile mapping.
      await lockBillingAccount(tx, hint.userId)
      const [before] = await tx
        .select()
        .from(entitlements)
        .where(eq(entitlements.id, id))
        .for('update')
      if (!before) throw new EntitlementNotFoundError()
      if (before.userId !== hint.userId || before.version < 0 || before.version >= 2147483647)
        throw new EntitlementConflictError()
      const now = new Date(this.clock().getTime())
      if (
        !Number.isFinite(now.getTime()) ||
        now.getUTCFullYear() < 100 ||
        now.getUTCFullYear() > 9999
      )
        throw new InvalidEntitlementCommandError(
          'Não foi possível conferir o horário da alteração.',
        )
      const [previousAction] = await tx
        .select({ effectiveAt: entitlementAdminActions.effectiveAt })
        .from(entitlementAdminActions)
        .where(eq(entitlementAdminActions.entitlementId, id))
        .orderBy(desc(entitlementAdminActions.resultingVersion))
        .limit(1)
      if (previousAction && now.getTime() < previousAction.effectiveAt.getTime())
        throw new InvalidEntitlementCommandError(
          'O horário da alteração precisa ser conferido antes de continuar.',
        )
      const actionId = randomUUID()
      await tx.execute(sql`select set_config('members.entitlement_admin_action_id',${actionId},true),
        set_config('members.financial_source_event_id','',true)`)
      const value = await work({
        entitlements: new DrizzleEntitlementRepository(tx),
        now: new Date(now.getTime()),
      })
      const [after] = await tx.select().from(entitlements).where(eq(entitlements.id, id))
      if (
        !after ||
        after.version !== before.version + 1 ||
        canonicalJson(definition(before)) !== canonicalJson(definition(after))
      )
        throw new EntitlementConflictError('A alteração não corresponde à matrícula bloqueada.')
      const record = {
        id: actionId,
        recordVersion: 2,
        entitlementId: id,
        ownerId: before.userId,
        actorId,
        productId: before.productId,
        sourceKind: before.sourceKind,
        sourceId: before.sourceId,
        previousVersion: before.version,
        resultingVersion: after.version,
        action,
        effectiveAt: now,
        requestedExpiresAt,
        previousStatus: before.status,
        previousExpiresAt: before.expiresAt,
        previousRevokedAt: before.revokedAt,
        resultingStatus: after.status,
        resultingExpiresAt: after.expiresAt,
        resultingRevokedAt: after.revokedAt,
        snapshotHash: hash(before.snapshot),
        createdAt: now,
      }
      const payloadHash = hashEntitlementAdminAction(record)
      await tx.insert(entitlementAdminActions).values({ ...record, payloadHash })
      if (after.sourceKind === 'manual') {
        const [original] = await tx
          .select({ id: independentEntitlementGrants.entitlementId })
          .from(independentEntitlementGrants)
          .where(eq(independentEntitlementGrants.entitlementId, after.id))
          .limit(1)
        if (original)
          await new DrizzleIndependentEntitlementAccessStore(tx, after.userId).reconcile(
            [after.id],
            now,
          )
      }
      const hostingAccountId = await reactToFinancialEntitlementAdmin(
        tx,
        after,
        () => new Date(now.getTime()),
      )
      if (hostingAccountId)
        await invalidateHostingPoliciesAfterAdmin(tx, {
          accountId: hostingAccountId,
          actionId,
          payloadHash,
          now,
        })
      return value
    })
  }
}

function hash(value: unknown) {
  return createHash('sha256').update(canonicalJson(value)).digest('hex')
}
function definition(row: typeof entitlements.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    productId: row.productId,
    productKind: row.productKind,
    accessType: row.accessType,
    courseRef: row.courseRef,
    offerId: row.offerId,
    snapshot: row.snapshot,
    sourceKind: row.sourceKind,
    sourceId: row.sourceId,
    subscriptionId: row.subscriptionId,
    grantedAt: row.grantedAt.toISOString(),
    idempotencyKey: row.idempotencyKey,
    createdAt: row.createdAt.toISOString(),
  }
}
