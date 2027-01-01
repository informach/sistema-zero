import { saoPauloDayKey } from '@sistemazero/core/time'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { profileAgeOn } from '@/lib/profile-age'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import type { getSession } from '@/server/session'

export async function suggestions(session: Awaited<ReturnType<typeof getSession>>) {
  if (!canViewParentArea(session)) return []
  const dir = await readParentLearnerDirectory().catch(() => null)
  if (dir?.kind !== 'ok') return []
  const { legacy, guarded } = parentDirectoryGroups(dir.value)
  const day = saoPauloDayKey()
  return [
    ...legacy.map((p) => ({ name: p.name, age: profileAgeOn(p.birthDate, day) })),
    ...guarded
      .filter((p) => p.guardian.permissions.includes('organize_activities'))
      .map((p) => ({ name: p.label, age: null })),
  ].flatMap(({ name, age }, i) => {
    const first = name?.trim().split(/\s+/)[0]
    return first && (age === null || age < 18)
      ? [{ first, age: age ?? undefined, key: String(i) }]
      : []
  })
}
