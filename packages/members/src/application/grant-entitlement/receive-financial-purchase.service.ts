import { FinancialSourceConflictError } from '../../domain/entitlement/financial-source.errors'
import { PurchaseContractUnavailableError } from '../../domain/entitlement/purchase-contract'
import type { FinancialSourceUnitOfWork } from '../../domain/ports/financial-source-transaction.port'
import type { GrantEntitlementService } from './grant-entitlement.service'
import type { PrepareFinancialPurchaseService } from './prepare-financial-purchase.service'

/** The network preparation finishes before the single local financial grant transaction opens. */
export class ReceiveFinancialPurchaseService {
  constructor(
    private readonly deps: {
      prepare: Pick<PrepareFinancialPurchaseService, 'execute'>
      grants: Pick<GrantEntitlementService, 'prepare'>
      financial: FinancialSourceUnitOfWork
    },
  ) {}

  async execute(input: unknown, context: { expectedConsumerId: string; signal?: AbortSignal }) {
    context = { ...context }
    const signal = context.signal,
      prepared = await this.deps.prepare.execute(input, context),
      grant = prepared.grant,
      application = prepared.application
    signal?.throwIfAborted()
    const operation = await this.deps.grants.prepare({
      userId: grant.userId,
      offerRef: grant.offerRef,
      paymentId: grant.paymentId,
      grantedAt: new Date(grant.paidAt),
      purchaseFulfillment: grant.purchaseFulfillment,
      purchaseTermsVersion: grant.purchaseTermsVersion,
      accessPolicy: grant.accessPolicy,
      stackOnActiveSameOffer: grant.stackOnActiveSameOffer,
      subscription: grant.subscription,
    })
    if (
      operation.accountId !== application.accountId ||
      operation.source.kind !== application.requested.source.kind ||
      operation.source.id !== application.requested.source.id
    )
      throw new FinancialSourceConflictError()
    signal?.throwIfAborted()
    return this.deps.financial.run(application, async (scope) => {
      signal?.throwIfAborted()
      const result = await operation.apply(scope)
      if (!result.offerFound || result.itemsResolved === 0)
        throw new PurchaseContractUnavailableError()
      // This reads the actual frozen rows and writes source heads/outbox in this same transaction.
      await scope.hosting.normalize()
      signal?.throwIfAborted()
      return result
    })
  }
}
