import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import {
  type ParentLearnerDirectoryEntry,
  parentDirectoryProfileId,
} from '@sistemazero/core/family-identity/parent-directory'
import type { ProfileView } from '@/lib/types'

/** No synthetic registration fields; legacy financial flows receive only positively classified legacy. */
export function parentDirectoryGroups(entries: readonly ParentLearnerDirectoryEntry[]): {
  legacy: ProfileView[]
  guarded: GuardedProfileSummary[]
} {
  const legacy: ProfileView[] = []
  const guarded: GuardedProfileSummary[] = []
  for (const entry of entries) {
    if (entry.kind === 'legacy_profile') legacy.push(entry.profile)
    else guarded.push(entry.profile)
  }
  return { legacy, guarded }
}

/** Fotos são da vitrine Kids; aparelhos exigem a permissão própria, independente do papel. */
export function parentDirectoryEnrichmentTargets(
  legacy: readonly Pick<ProfileView, 'id'>[],
  guarded: readonly Pick<GuardedProfileSummary, 'profileId' | 'guardian'>[],
): { photoIds: string[]; grantIds: string[] } {
  const legacyIds = legacy.map((profile) => profile.id)
  return {
    photoIds: [...new Set([...legacyIds, ...guarded.map((profile) => profile.profileId)])],
    grantIds: [
      ...new Set([
        ...legacyIds,
        ...guarded
          .filter((profile) => profile.guardian.permissions.includes('organize_activities'))
          .map((profile) => profile.profileId),
      ]),
    ],
  }
}

export function parentDirectoryMenuEntry(entry: ParentLearnerDirectoryEntry) {
  return {
    id: parentDirectoryProfileId(entry),
    name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
    photoUrl: entry.kind === 'guarded_profile' ? entry.profile.avatarUrl : null,
  }
}

/** Somente a guarda formal traz versões de consentimentos e convites para o cartão de pendências. */
export function guardianAttention(profile: Pick<GuardedProfileSummary, 'guardian'>) {
  return {
    canManageConsents: profile.guardian.permissions.includes('manage_consents'),
    principal: profile.guardian.role === 'principal',
  }
}
