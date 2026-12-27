'use client'

import {
  ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT,
  type ActivityCatalogueCursor,
} from '@sistemazero/core/activity-attempts/catalogue-page'
import { useCallback, useEffect, useRef, useState } from 'react'

export type CataloguePage<T, M = undefined, C = ActivityCatalogueCursor> = {
  items: T[]
  nextCursor: C | null
  hasMore: boolean
  metadata?: M
}
export function cataloguePageQuery(cursor: object | null) {
  const query = new URLSearchParams({ limit: '20' })
  if (cursor) query.set('after', JSON.stringify(cursor))
  return query
}

/** As atividades de UMA biblioteca (`/api/bibliotecas/acervo/…`): o mapa espera o acervo inteiro. */
export function libraryItemsPageQuery(cursor: object | null) {
  const query = cataloguePageQuery(cursor)
  query.set('limit', String(ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT))
  return query
}

/** Navigation only: authority remains server-side. Scope changes discard pages and late ACKs. */
export function useCataloguePage<T, M = undefined, C = ActivityCatalogueCursor>(
  scope: string,
  load: (cursor: C | null, signal: AbortSignal) => Promise<CataloguePage<T, M, C>>,
  idOf: (item: T) => string,
) {
  const sequence = useRef(0),
    active = useRef<AbortController | null>(null)
  const [state, setState] = useState<{
    scope: string
    page: CataloguePage<T, M, C> | null
    loading: boolean
    error: string | null
  }>({ scope, page: null, loading: false, error: null })
  const read = useCallback(
    async (cursor: C | null) => {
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
