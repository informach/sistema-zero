import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import type {
  FinancialRefreshClaim,
  FinancialRefreshCoordinationPort,
} from '../../domain/ports/financial-refresh-coordination.port'
import type { FinancialSourceRefreshPort } from '../../domain/ports/financial-source-refresh.port'
import type { FinancialSourceUnitOfWork } from '../../domain/ports/financial-source-transaction.port'
import type { PurchaseSource } from '../../domain/ports/purchase-contract.port'

export interface FinancialRefreshResult {
  status: 'applied' | 'refreshed' | 'obsolete' | 'account-deleted' | 'busy' | 'missing' | 'review'
  sourceVersion?: number
}

/** Reconciles an already fulfilled source. First grants and course access changes have their own flow. */
export class RefreshFinancialSourceService {
  constructor(
    private readonly deps: {
      coordination: FinancialRefreshCoordinationPort
      authority: FinancialSourceRefreshPort
      financial: FinancialSourceUnitOfWork
    },
  ) {}

  async execute(
    accountId: string,
    source: PurchaseSource,
    options?: { signal?: AbortSignal },
  ): Promise<FinancialRefreshResult> {
    let claim: FinancialRefreshClaim
    try {
      options?.signal?.throwIfAborted()
      claim = await this.deps.coordination.claim(accountId, source)
    } catch {
      throw new FinancialSourceUnavailableError()
    }
    if (claim.status !== 'claimed') return claim
    const { work } = claim
    try {
      options?.signal?.throwIfAborted()
      // claim() has committed. The authority RPC must never run under billing/source SQL locks.
      const observation = await this.deps.authority.refresh(
        {
          accountId: work.accountId,
          contractId: work.contractId,
          reference: work.requested,
        },
        { expectedConsumerId: work.expectedConsumerId, signal: options?.signal },
      )
      options?.signal?.throwIfAborted()
      const result = await this.deps.financial.run(
        {
          accountId: work.accountId,
          expectedConsumerId: work.expectedConsumerId,
          requested: work.requested,
          observation,
          contractHash: work.contractHash,
        },
        async (scope) => {
          options?.signal?.throwIfAborted()
          // Read and apply actual stored facts. The RPC cannot submit normalized intervals.
          await scope.hosting.normalize()
          options?.signal?.throwIfAborted()
        },
      )
      await this.deps.coordination.finish(work, result.outcome !== 'account-deleted')
      return { status: result.outcome, sourceVersion: result.sourceVersion }
    } catch {
      try {
        await this.deps.coordination.finish(work, false)
      } catch {
        // A database outage cannot pin the source forever: the persisted reservation expires.
        // It also cannot make an old financial observation fresh or authorize execution.
      }
      throw new FinancialSourceUnavailableError()
    }
  }
}
