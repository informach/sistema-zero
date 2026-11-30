import { randomUUID } from 'node:crypto'
import type { HostingSourceProposal } from '../../src/domain/studio/hosting-source-state'

/** Controlled normalized storage facts, not financial confirmation or an Auth/license proof. */
export function hostingSourceProposal(): HostingSourceProposal {
  const accountId = randomUUID(),
    entitlementId = randomUUID(),
    paymentId = randomUUID()
  const keys = [
    { kind: 'normalizer' as const, id: 'hosting' },
    { kind: 'payments' as const, id: paymentId },
    { kind: 'admin' as const, id: entitlementId },
    { kind: 'benefits' as const, id: entitlementId },
  ]
  return {
    definition: {
      version: 1,
      accountId,
      source: { kind: 'purchase', id: `${paymentId}:entitlement:${entitlementId}` },
      beneficiary: { kind: 'account' },
      authority: {
        kind: 'entitlement',
        entitlementId,
        ownerId: accountId,
        productId: randomUUID(),
        origin: { kind: 'payment', id: paymentId },
        snapshotHash: 'a'.repeat(64),
      },
      dependencyKeys: keys,
    },
    dependencies: keys.map((entry) => ({
      ...entry,
      version: entry.kind === 'admin' ? 0 : 1,
      hash: 'b'.repeat(64),
    })),
    resolution: {
      status: 'resolved',
      effectiveAt: '2026-11-01T00:00:00.000Z',
      intervals: [
        {
          startsAt: '2026-11-01T00:00:00.000Z',
          endsAt: '2026-12-01T00:00:00.000Z',
          benefits: { singlePlayer: true, multiplayer: true },
        },
      ],
    },
  }
}
