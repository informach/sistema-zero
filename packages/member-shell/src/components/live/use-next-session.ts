'use client'

import type { LiveCatalogView, LiveRoomView, LiveSessionSummary } from '@sistemazero/core/live'
import { useEffect, useState } from 'react'
import { liveRequest } from '../../lib/live/client'

export type NextSession =
  | { status: 'loading' | 'last' | 'unknown' }
  | { status: 'found'; session: LiveSessionSummary }

/**
 * O encontro seguinte da MESMA turma, pela agenda. "Último" só quando a agenda veio inteira (sem
 * próxima página): uma agenda cortada nunca afirma que acabou.
 */
export function useNextSession(room: LiveRoomView): NextSession {
  const [next, setNext] = useState<NextSession>({ status: 'loading' })
  const cohortId = room.cohort.id
  const after = Date.parse(room.occurrence?.startsAt ?? room.session.startsAt)
  useEffect(() => {
    const controller = new AbortController()
    liveRequest<LiveCatalogView>('/api/live/catalog', undefined, 'GET', controller.signal)
      .then((view) => {
        const following = view.sessions
          .filter(
            (item) =>
              item.cohortId === cohortId &&
              item.occurrenceState !== 'cancelled' &&
              Date.parse(item.occurrenceStartsAt ?? item.startsAt) > after,
          )
          .sort(
            (a, b) =>
              Date.parse(a.occurrenceStartsAt ?? a.startsAt) -
              Date.parse(b.occurrenceStartsAt ?? b.startsAt),
          )[0]
        setNext(
          following
            ? { status: 'found', session: following }
            : { status: view.nextCursor ? 'unknown' : 'last' },
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) setNext({ status: 'unknown' })
      })
    return () => controller.abort()
  }, [cohortId, after])
  return next
}
