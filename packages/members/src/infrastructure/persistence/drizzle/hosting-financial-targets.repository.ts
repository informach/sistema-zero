import { type PublicationBinding, PublicationBindingSchema } from '@sistemazero/core/multiplayer'
import { and, eq, inArray, or, sql } from 'drizzle-orm'
import type { HostingFinancialTargetsPort } from '../../../domain/ports/hosting-financial-targets.port'
import type { PurchaseSource } from '../../../domain/ports/purchase-contract.port'
import { lockBillingAccountState } from './billing-owner-lock'
import type { Database } from './db'
import { financialSourceRefreshClaims as claims } from './financial-refresh-schema'
import { financialEntitlementSourceHeads as heads } from './financial-source-schema'
import { readFrozenFinancialHostingBenefits } from './hosting-frozen-benefits.reader'
import { readVerifiedCurrentHostingSources } from './hosting-source.reader'

/** Discovers actual hosting benefits from original purchased snapshots, never course names or price. */
export class DrizzleHostingFinancialTargets implements HostingFinancialTargetsPort {
  constructor(private readonly db: Database) {}

  async list(rawBinding: PublicationBinding): Promise<PurchaseSource[]> {
    const binding = PublicationBindingSchema.parse(rawBinding)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const account = await lockBillingAccountState(tx, binding.accountId)
      if (account.deletionFencedAt) return []
      const verified = await readVerifiedCurrentHostingSources(tx, binding)
      const frozen = await readFrozenFinancialHostingBenefits(tx, verified)
      const targets = new Map<string, PurchaseSource>()
      for (const { source, benefits } of frozen.values()) {
        if (
          benefits.status !== 'resolved' ||
          (!benefits.benefits.singlePlayer && !benefits.benefits.multiplayer)
        )
          continue
        targets.set(`${source.kind}:${source.id}`, source)
      }
      const candidates = [...targets.values()]
      if (!candidates.length) return []
      const schedule = await tx
        .select({
          kind: claims.sourceKind,
          id: claims.sourceId,
          nextAttemptAt: claims.nextAttemptAt,
          busy: sql<boolean>`${claims.nextAttemptAt}>statement_timestamp() or (${claims.token} is not null and ${claims.leaseUntil}>statement_timestamp())`,
        })
        .from(claims)
        .innerJoin(
          heads,
          and(eq(heads.sourceKind, claims.sourceKind), eq(heads.sourceId, claims.sourceId)),
        )
        .where(
          and(
            eq(heads.accountId, binding.accountId),
            or(
              and(
                eq(claims.sourceKind, 'payment'),
                inArray(
                  claims.sourceId,
                  candidates
                    .filter((source) => source.kind === 'payment')
                    .map((source) => source.id),
                ),
              ),
              and(
                eq(claims.sourceKind, 'subscription'),
                inArray(
                  claims.sourceId,
                  candidates
                    .filter((source) => source.kind === 'subscription')
                    .map((source) => source.id),
                ),
              ),
            ),
          ),
        )
        .limit(candidates.length + 1)
      const scheduling = new Map(schedule.map((entry) => [`${entry.kind}:${entry.id}`, entry]))
      // A slow or repeatedly failing source must not starve unattempted sources on every bounded pass.
      // Scheduling metadata never substitutes financial authority; claim() still checks all fences.
      return candidates.sort((left, right) => {
        const a = scheduling.get(`${left.kind}:${left.id}`),
          b = scheduling.get(`${right.kind}:${right.id}`)
        return (
          Number(a?.busy ?? false) - Number(b?.busy ?? false) ||
          (a?.nextAttemptAt.getTime() ?? 0) - (b?.nextAttemptAt.getTime() ?? 0) ||
          left.kind.localeCompare(right.kind) ||
          left.id.localeCompare(right.id)
        )
      })
    })
  }
}
