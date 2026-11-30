import type { EntitlementRepository } from './entitlement-repository.port'

export type EntitlementAction = 'revoke' | 'expire' | 'extend'
export interface EntitlementAdminUnitOfWork {
  /** Records explicit human intent, not inferred from CAS changes or natural expiry. */
  run<T>(
    input: { id: string; actorId?: string; action: EntitlementAction; expiresAt?: Date },
    work: (scope: { entitlements: EntitlementRepository; now: Date }) => Promise<T>,
  ): Promise<T>
}
