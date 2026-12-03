'use client'
import { Skeleton } from '@sistemazero/ui/skeleton'
import { GuardedChildProgress } from './guarded-child-progress'
import { type ChildrenStats, statsFor } from './use-children-stats'

export { ConversationCard, CurriculumProgress } from './parent-progress-parts'

/** Mesma apresentação factual para o perfil legado: autorização não depende de conta financeira. */
export function ChildProgress({
  profileId,
  name = 'esta criança',
  stats,
  aside,
}: {
  profileId: string
  name?: string
  stats: ChildrenStats
  aside?: React.ReactNode
}) {
  if (stats.state === 'loading')
    return (
      <div aria-busy className="space-y-4">
        <Skeleton className="h-72 rounded-(--raio-carta)" />
        {aside}
      </div>
    )
  const child = statsFor(stats, profileId)
  return (
    <GuardedChildProgress
      name={name}
      read={child ? { kind: 'ok', value: child } : { kind: 'unavailable' }}
      aside={aside}
    />
  )
}
