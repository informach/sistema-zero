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

export function parentDirectoryMenuEntry(entry: ParentLearnerDirectoryEntry) {
  return {
    id: parentDirectoryProfileId(entry),
    name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
    photoUrl: entry.kind === 'guarded_profile' ? entry.profile.avatarUrl : null,
  }
}
