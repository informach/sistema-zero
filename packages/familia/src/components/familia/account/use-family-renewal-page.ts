'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { type CaptureRenewalInstance, renewalSessionEnded } from '@/lib/family-renewal'

type Page<Item, Cursor> = { items: readonly Item[]; nextCursor: Cursor | null }

/** Leituras limitadas; troca de escopo desmonta o consumidor e aborta a página anterior. */
export function useFamilyRenewalPage<Item, Cursor>({
  read,
  identity,
  capture,
  onSessionEnd,
}: {
  read: (cursor: Cursor | null, signal: AbortSignal) => Promise<Page<Item, Cursor>>
  identity: (item: Item) => string
  capture: CaptureRenewalInstance
  onSessionEnd: () => void
}) {
  const [state, setState] = useState<
    Page<Item, Cursor> & {
      loading: boolean
      loaded: boolean
      error: boolean
    }
  >({ items: [], nextCursor: null, loading: true, loaded: false, error: false })
  const pending = useRef<AbortController | null>(null)
  const load = useCallback(
    async (cursor: Cursor | null) => {
      if (pending.current) return
      const controller = new AbortController()
      pending.current = controller
      const current = capture()
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)])
      setState((previous) => ({ ...previous, loading: true, error: false }))
      try {
        const page = await read(cursor, signal)
        signal.throwIfAborted()
        if (!current()) return
        setState((previous) => ({
          items: [
            ...new Map(
              (cursor ? [...previous.items, ...page.items] : page.items).map((item) => [
                identity(item),
                item,
              ]),
            ).values(),
          ],
          nextCursor: page.nextCursor,
          loading: false,
          loaded: true,
          error: false,
        }))
      } catch (error) {
        if (controller.signal.aborted || !current()) return
        if (renewalSessionEnded(error)) onSessionEnd()
        else setState((previous) => ({ ...previous, loading: false, error: true }))
      } finally {
        if (pending.current === controller) pending.current = null
      }
    },
    [read, identity, capture, onSessionEnd],
  )
  useEffect(() => {
    void load(null)
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [load])
  return { ...state, load, setState }
}
