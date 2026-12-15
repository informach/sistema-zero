'use client'
import { Skeleton } from '@sistemazero/ui/skeleton'
import { GuardedChildProgress } from './guarded-child-progress'
import { type ChildrenStats, statsFor } from './use-children-stats'

export { ConversationCard } from './parent-progress-parts'

/**
 * Mesma apresentação factual para o perfil legado: autorização não depende de conta financeira. Quem
 * abre esta página é a família dona do perfil, que edita os dados dele.
 */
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
        <Skeleton className="h-72 rounded-2xl" />
        {aside}
      </div>
    )
  const child = statsFor(stats, profileId)
  const pending =
    stats.state === 'failed' ? stats.pending : stats.pendingProfileIds?.includes(profileId)
  return (
    <GuardedChildProgress
      name={name}
      read={child ? { kind: 'ok', value: child } : { kind: pending ? 'pending' : 'unavailable' }}
      aside={aside}
      canEditDetails
      decidePedidosDoMural
    />
  )
}
