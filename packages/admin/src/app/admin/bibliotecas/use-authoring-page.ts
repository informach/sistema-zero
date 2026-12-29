'use client'
import {
  ACTIVITY_AUTHORING_PAGE_LIMIT,
  type ActivityAuthoringCursor,
} from '@sistemazero/core/activity-library'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { activityErrorMessage, activityRequest } from '@/lib/activity-library'

type Page<T> = { items: T[]; nextCursor: ActivityAuthoringCursor | null; hasMore: boolean }
/** Bounded navigation only. Point refreshes never replace or complete an outstanding page. */
export function useAuthoringPage<T>(
  scope: string,
  path: string | null,
  schema: z.ZodType<Page<T>>,
  idOf: (item: T) => string,
  prefer: (before: T, after: T) => T,
) {
  const live = useRef<{
    scope: string
    generation: number
    epoch: number
    itemEpoch: number
    mounted: boolean
    request: AbortController | null
    itemRequest: AbortController | null
    overlayVersion: number
    overlays: Map<string, { item: T; version: number }>
  }>({
    scope,
    generation: 0,
    epoch: 0,
    itemEpoch: 0,
    mounted: false,
    request: null,
    itemRequest: null,
    overlayVersion: 0,
    overlays: new Map(),
  })
  if (live.current.scope !== scope) {
    live.current.scope = scope
    live.current.generation++
    live.current.epoch++
    live.current.itemEpoch++
    live.current.overlays.clear()
  }
  const generation = live.current.generation
  const [state, setState] = useState<{
    scope: string
    page: Page<T> | null
    loading: boolean
    error: string | null
  }>({ scope, page: null, loading: false, error: null })
  useLayoutEffect(() => {
    live.current.mounted = true
    return () => {
      live.current.mounted = false
      live.current.epoch++
      live.current.itemEpoch++
      live.current.request?.abort()
      live.current.itemRequest?.abort()
    }
  }, [])
  const isCurrent = useCallback(
    () =>
      live.current.mounted &&
      live.current.scope === scope &&
      live.current.generation === generation,
    [scope, generation],
  )
  const merge = useCallback(
    (before: readonly T[], after: readonly T[]) => {
      const items = new Map(before.map((item) => [idOf(item), item]))
      for (const item of after) {
        const old = items.get(idOf(item))
        items.set(idOf(item), old ? prefer(old, item) : item)
      }
      return [...items.values()]
    },
    [idOf, prefer],
  )
  const read = useCallback(
    async (cursor: ActivityAuthoringCursor | null) => {
      if (!path || !isCurrent()) return
      const ticket = ++live.current.epoch,
        controller = new AbortController(),
        observed = live.current.overlayVersion
      live.current.request?.abort()
      live.current.request = controller
      const current = () =>
        isCurrent() && live.current.epoch === ticket && !controller.signal.aborted
      setState((old) => ({
        scope,
        page: cursor && old.scope === scope ? old.page : null,
        loading: true,
        error: null,
      }))
      try {
        const query = new URLSearchParams({ limit: String(ACTIVITY_AUTHORING_PAGE_LIMIT) })
        if (cursor) query.set('after', JSON.stringify(cursor))
        const page = schema.parse(
          await activityRequest<unknown>(`${path}?${query}`, 'GET', undefined, controller.signal),
        )
        if (!current()) return
        const seen = new Set(page.items.map(idOf)),
          corrections: T[] = []
        for (const [id, entry] of live.current.overlays) {
          if (!seen.has(id) || entry.version > observed) corrections.push(entry.item)
          if (seen.has(id)) live.current.overlays.delete(id)
        }
        setState((old) => ({
          scope,
          page: {
            ...page,
            items: merge(
              merge(cursor && old.scope === scope ? (old.page?.items ?? []) : [], page.items),
              corrections,
            ),
          },
          loading: false,
          error: null,
        }))
      } catch (error) {
        if (current())
          setState((old) => ({ ...old, loading: false, error: activityErrorMessage(error) }))
      }
    },
    [scope, path, schema, isCurrent, merge, idOf],
  )
  useEffect(() => {
    void read(null)
    return () => {
      live.current.epoch++
      live.current.itemEpoch++
      live.current.request?.abort()
      live.current.itemRequest?.abort()
    }
  }, [read])
  const upsert = useCallback(
    (item: T) => {
      if (!isCurrent()) return
      live.current.overlays.set(idOf(item), { item, version: ++live.current.overlayVersion })
      // A point is not evidence of a complete first page; wait for its independent read/retry.
      setState((old) =>
        old.scope === scope && old.page
          ? { ...old, page: { ...old.page, items: merge(old.page.items, [item]) }, error: null }
          : old,
      )
    },
    [scope, isCurrent, merge, idOf],
  )
  const refreshItem = useCallback(
    async (url: string, itemSchema: z.ZodType<T>) => {
      if (!isCurrent()) return
      const ticket = ++live.current.itemEpoch,
        controller = new AbortController()
      live.current.itemRequest?.abort()
      live.current.itemRequest = controller
      const current = () =>
        isCurrent() && live.current.itemEpoch === ticket && !controller.signal.aborted
      try {
        const item = itemSchema.parse(
          await activityRequest<unknown>(url, 'GET', undefined, controller.signal),
        )
        if (current()) upsert(item)
      } catch (error) {
        if (current()) setState((old) => ({ ...old, error: activityErrorMessage(error) }))
      }
    },
    [isCurrent, upsert],
  )
  const page = state.scope === scope ? state.page : null
  return {
    page,
    loading: state.scope === scope && state.loading,
    error: state.scope === scope ? state.error : null,
    isCurrent,
    upsert,
    refreshItem,
    reload: () => read(null),
    more: () => (page?.hasMore ? read(page.nextCursor) : Promise.resolve()),
  }
}
