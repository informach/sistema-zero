'use client'

import type { ActivityCatalogueCursor } from '@sistemazero/core/activity-attempts'
import { useCallback, useEffect, useRef, useState } from 'react'

export type CataloguePage<T, M = undefined> = {
  items: T[]
  nextCursor: ActivityCatalogueCursor | null
  hasMore: boolean
  metadata?: M
}
export function cataloguePageQuery(cursor: ActivityCatalogueCursor | null) {
  const query = new URLSearchParams({ limit: '20' })
  if (cursor) query.set('after', JSON.stringify(cursor))
  return query
}

/** Navigation only: authority remains server-side. Scope changes discard pages and late ACKs. */
export function useCataloguePage<T, M = undefined>(
  scope: string,
  load: (
    cursor: ActivityCatalogueCursor | null,
    signal: AbortSignal,
  ) => Promise<CataloguePage<T, M>>,
  idOf: (item: T) => string,
) {
  const sequence = useRef(0),
    active = useRef<AbortController | null>(null)
  const [state, setState] = useState<{
    scope: string
    page: CataloguePage<T, M> | null
    loading: boolean
    error: string | null
  }>({ scope, page: null, loading: false, error: null })
  const read = useCallback(
    async (cursor: ActivityCatalogueCursor | null) => {
      const ticket = ++sequence.current
      active.current?.abort()
      const controller = new AbortController()
      active.current = controller
      setState((old) => ({
        scope,
        page: cursor && old.scope === scope ? old.page : null,
        loading: true,
        error: null,
      }))
      try {
        const page = await load(cursor, controller.signal)
        if (sequence.current !== ticket || controller.signal.aborted) return
        setState((old) => {
          const previous = cursor && old.scope === scope ? (old.page?.items ?? []) : []
          const unique = new Map([...previous, ...page.items].map((item) => [idOf(item), item]))
          return {
            scope,
            page: { ...page, items: [...unique.values()] },
            loading: false,
            error: null,
          }
        })
      } catch (error) {
        if (sequence.current !== ticket || controller.signal.aborted) return
        setState((old) => ({
          ...old,
          loading: false,
          error: error instanceof Error ? error.message : 'Não deu para carregar agora.',
        }))
      }
    },
    [scope, load, idOf],
  )
  useEffect(() => {
    void read(null)
    return () => {
      sequence.current++
      active.current?.abort()
    }
  }, [read])
  const page = state.scope === scope ? state.page : null
  return {
    page,
    loading: state.scope === scope && state.loading,
    error: state.scope === scope ? state.error : null,
    reload: () => read(null),
    more: () => (page?.hasMore ? read(page.nextCursor) : Promise.resolve()),
  }
}
