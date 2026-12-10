'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import {
  ActivityRequestError,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import {
  ActivityStudioPlayStage,
  ActivityStudioWorkspace,
} from '@sistemazero/member-shell/components/activity-library/activity-studio-workspace'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { activityAttemptHref } from '@/lib/activity-return'

/** Player da tentativa no Kids, sobre o BFF `/api/bibliotecas`. */
export function AttemptPlayer({ attemptId, from }: { attemptId: string; from?: string }) {
  const router = useRouter()
  const api = useMemo(() => createActivityPlayerApi('/api/bibliotecas'), [])
  const [view, setView] = useState<ActivityPlayerView | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const load = useCallback(async () => {
    setFailure(null)
    try {
      setView(await api.get(attemptId))
    } catch (error) {
      setFailure(
        error instanceof ActivityRequestError
          ? error.message
          : 'Não deu para abrir a atividade agora.',
      )
    }
  }, [api, attemptId])
  useEffect(() => {
    void load()
  }, [load])
  if (failure) return <KidsAccessUnavailable title={failure} onRetry={load} />
  if (!view)
    return (
      <p role="status" aria-busy="true">
        Abrindo a atividade...
      </p>
    )
  return (
    <ActivityPlayer
      key={view.attempt.id}
      initial={view}
      api={api}
      workspace={ActivityStudioWorkspace}
      playStage={ActivityStudioPlayStage}
      onRestarted={(next) => router.push(activityAttemptHref(next, from))}
    />
  )
}
