import type { EntitlementAdminUnitOfWork } from '../../src/domain/ports/entitlement-admin-transaction.port'
import type { EntitlementRepository } from '../../src/domain/ports/entitlement-repository.port'

/** Application fixture only. SQL atomicity, identity and audit are covered by the real adapter tests. */
export class FakeEntitlementAdminUnitOfWork implements EntitlementAdminUnitOfWork {
  constructor(
    private readonly entitlements: EntitlementRepository,
    private readonly clock: () => Date,
  ) {}

  async run<T>(
    _input: Parameters<EntitlementAdminUnitOfWork['run']>[0],
    work: (scope: { entitlements: EntitlementRepository; now: Date }) => Promise<T>,
  ): Promise<T> {
    return work({ entitlements: this.entitlements, now: new Date(this.clock().getTime()) })
  }
}
