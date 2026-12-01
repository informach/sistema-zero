import { sql } from 'drizzle-orm'
import type {
  GrantEntitlementScope,
  GrantEntitlementUnitOfWork,
} from '../../../domain/ports/purchase-contract.port'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { DrizzleEntitlementRepository } from './entitlement.repository'
import { rethrowFinancialWriterError } from './financial-writer-error'
import { DrizzlePurchaseContractRepository } from './purchase-contract.repository'

export class DrizzleGrantEntitlementUnitOfWork implements GrantEntitlementUnitOfWork {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  async run<T>(
    accountId: string,
    operation: (scope: GrantEntitlementScope) => Promise<T>,
  ): Promise<T> {
    return this.db
      .transaction(async (tx) => {
        await tx.execute(sql`set local lock_timeout='1500ms'`)
        await tx.execute(sql`set local statement_timeout='5000ms'`)
        const lockedAccountId = await lockBillingAccount(tx, accountId)
        await tx.execute(sql`select set_config('members.financial_source_event_id','',true),
        set_config('members.entitlement_admin_action_id','',true)`)
        return operation({
          accountId: lockedAccountId,
          clock: () => new Date(this.clock().getTime()),
          entitlements: new DrizzleEntitlementRepository(tx),
          contracts: new DrizzlePurchaseContractRepository(tx),
        })
      })
      .catch(rethrowFinancialWriterError)
  }
}
