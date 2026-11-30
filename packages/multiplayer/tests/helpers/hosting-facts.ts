import { randomUUID } from 'node:crypto'
import { type PublicationBinding, RightsIntervalSchema } from '@sistemazero/core/multiplayer'
import type { HostingSourceProposal } from '../../../members/src/domain/studio/hosting-source-state'
import type { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleHostingSourceStore } from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.store'
import { hostingSourceProposal } from '../../../members/tests/fakes/hosting-source'

/** Controlled normalized facts for projection/HTTP tests, not Auth, purchases or license proofs. */
export function createHostingFactsFixture(connection: ReturnType<typeof createDbConnection>) {
  const known = new Map<string, HostingSourceProposal>()
  return async (
    binding: PublicationBinding,
    options: {
      id?: string
      kind?: 'purchase' | 'subscription' | 'manual' | 'institution'
      version?: number
      startsAt?: string
      endsAt?: string | null
      capability?: 'single-player' | 'multiplayer' | 'both'
      revokedAt?: string
      empty?: boolean
      review?: boolean
      beneficiary?: 'account' | 'profile'
    } = {},
  ) => {
    const sourceId = options.id ?? randomUUID(),
      kind = options.kind ?? 'purchase'
    const beneficiary = options.beneficiary ?? (kind === 'institution' ? 'profile' : 'account')
    const key = JSON.stringify([
      binding.accountId,
      beneficiary === 'profile' ? binding.profileId : null,
      kind,
      sourceId,
    ])
    let base = known.get(key)
    if (!base) {
      base = hostingSourceProposal()
      base.definition.accountId = binding.accountId
      base.definition.beneficiary =
        beneficiary === 'profile'
          ? { kind: 'profile', profileId: binding.profileId }
          : { kind: 'account' }
      const actual = base.definition.authority
      if (actual.kind !== 'entitlement') throw new Error('Controlled entitlement fixture missing')
      actual.ownerId = binding.accountId
      if (kind === 'institution') {
        const allocationId = randomUUID()
        base.definition.authority = {
          kind: 'institution-license',
          allocationId,
          institutionId: randomUUID(),
          licenseId: randomUUID(),
          profileId: binding.profileId,
        }
        base.definition.source = { kind: 'institution-license', id: allocationId }
        base.definition.dependencyKeys = [
          { kind: 'institution', id: allocationId },
          { kind: 'benefits', id: allocationId },
          { kind: 'normalizer', id: 'hosting' },
        ]
      } else {
        actual.origin.kind = kind === 'purchase' ? 'payment' : kind
        base.definition.source =
          kind === 'manual'
            ? { kind: 'manual', id: `entitlement-grant:${actual.entitlementId}` }
            : { kind, id: `${actual.origin.id}:entitlement:${actual.entitlementId}` }
        if (kind === 'manual')
          base.definition.dependencyKeys = base.definition.dependencyKeys
            .filter((entry) => entry.kind !== 'payments')
            .concat({ kind: 'manual', id: actual.entitlementId })
      }
    }
    const proposal = structuredClone(base)
    const producer =
      kind === 'manual' ? 'manual' : kind === 'institution' ? 'institution' : 'payments'
    proposal.dependencies = proposal.definition.dependencyKeys.map((entry) => ({
      ...entry,
      version: entry.kind === 'admin' ? 0 : entry.kind === producer ? (options.version ?? 1) : 1,
      hash:
        entry.kind === producer ? String(options.version ?? 1).padStart(64, '0') : 'b'.repeat(64),
    }))
    const capability = options.capability ?? 'multiplayer'
    const window = RightsIntervalSchema.parse({
      sourceId: 'fixture',
      sourceVersion: 1,
      startsAt: options.startsAt ?? '2027-01-01T00:00:00Z',
      endsAt: options.endsAt === undefined ? '2027-02-01T00:00:00Z' : options.endsAt,
      benefits: {
        singlePlayer: capability !== 'multiplayer',
        multiplayer: capability !== 'single-player',
      },
    })
    const end =
      options.revokedAt &&
      (window.endsAt === null || Date.parse(options.revokedAt) < Date.parse(window.endsAt))
        ? new Date(options.revokedAt).toISOString()
        : window.endsAt
    proposal.resolution = options.review
      ? { status: 'review', reason: 'financial-proof-unavailable' }
      : {
          status: 'resolved',
          effectiveAt: options.revokedAt ?? window.startsAt,
          intervals:
            options.empty || (end !== null && Date.parse(end) <= Date.parse(window.startsAt))
              ? []
              : [
                  {
                    startsAt: window.startsAt,
                    endsAt: end,
                    benefits: window.benefits,
                  },
                ],
        }
    if (options.review)
      proposal.dependencies = proposal.dependencies.map((entry) =>
        entry.kind === producer ? { ...entry, version: null, hash: 'e'.repeat(64) } : entry,
      )
    const result = await connection.db.transaction((tx) =>
      new DrizzleHostingSourceStore(
        tx,
        { accountId: binding.accountId, source: proposal.definition.source },
        () => new Date('2026-11-30T12:00:00.000Z'),
      ).write(proposal),
    )
    known.set(key, base)
    return { id: result.snapshot.eventId, sourceId, snapshot: result.snapshot }
  }
}
