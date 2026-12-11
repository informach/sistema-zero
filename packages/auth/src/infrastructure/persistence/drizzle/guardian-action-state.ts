import type { GuardianActionConsent } from '@sistemazero/core/family-identity/guardian-action-consent'
import {
  type GovernanceGuardian,
  type GuardianTransaction,
  readGovernanceGuardiansOn,
} from './guardian-governance-state'

/** Ordenação única do retrato das relações; não deduz guarda de compras, autoria ou parentesco. */
export function guardianActionRoster(
  profileId: string,
  guardians: Map<string, GovernanceGuardian>,
): GuardianActionConsent {
  return [...guardians]
    .map(([userId, guardian]) => ({
      profileId,
      userId,
      authorizationVersion: guardian.row.authorizationVersion,
      authorityRef: guardian.row.authorityDecisionRef,
      approval: null,
    }))
    .sort((a, b) => (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0))
}

export function guardianActionRosterForProfiles(
  profiles: Map<string, Map<string, GovernanceGuardian>>,
): GuardianActionConsent {
  return [...profiles]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .flatMap(([profileId, guardians]) => guardianActionRoster(profileId, guardians))
}

export async function readGuardianActionProfilesOn(
  tx: GuardianTransaction,
  profileIds: readonly string[],
  now: Date,
  budget: () => Promise<void>,
) {
  const result = new Map<string, Map<string, GovernanceGuardian>>()
  for (const profileId of [...new Set(profileIds)].sort())
    result.set(
      profileId,
      await readGovernanceGuardiansOn(tx, profileId, now, budget, ['active', 'archived']),
    )
  return result
}
