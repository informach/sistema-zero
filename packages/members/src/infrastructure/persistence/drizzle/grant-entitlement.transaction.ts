import { sql } from 'drizzle-orm'
import type {
  GrantEntitlementScope,
  GrantEntitlementUnitOfWork,
} from '../../../domain/ports/purchase-contract.port'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { DrizzleEntitlementRepository } from './entitlement.repository'
import { DrizzlePurchaseContractRepository } from './purchase-contract.repository'

export class DrizzleGrantEntitlementUnitOfWork implements GrantEntitlementUnitOfWork {
  constructor(private readonly db: Database) {}
  async run<T>(
    accountId: string,
    operation: (scope: GrantEntitlementScope) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const lockedAccountId = await lockBillingAccount(tx, accountId)
      return operation({
        accountId: lockedAccountId,
        entitlements: new DrizzleEntitlementRepository(tx),
        contracts: new DrizzlePurchaseContractRepository(tx),
      })
    })
  }
}
