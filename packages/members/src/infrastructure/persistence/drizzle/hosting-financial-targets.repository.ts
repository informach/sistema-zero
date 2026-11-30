import { type PublicationBinding, PublicationBindingSchema } from '@sistemazero/core/multiplayer'
import { sql } from 'drizzle-orm'
import type { HostingFinancialTargetsPort } from '../../../domain/ports/hosting-financial-targets.port'
import type { PurchaseSource } from '../../../domain/ports/purchase-contract.port'
import { lockBillingAccountState } from './billing-owner-lock'
import type { Database } from './db'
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
      return [...targets.values()].sort(
        (left, right) => left.kind.localeCompare(right.kind) || left.id.localeCompare(right.id),
      )
    })
  }
}
