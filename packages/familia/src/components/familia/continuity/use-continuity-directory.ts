'use client'

import {
  type FamilyContinuityDirectoryPage,
  FamilyContinuityDirectoryPageSchema,
} from '@sistemazero/core/family-continuity'
import { useEffect, useRef, useState } from 'react'
import { apiGet } from '@/lib/api'
import { continuityFailure } from './continuity-errors'

/** Paginação e atualização sem instalar respostas anteriores à última escrita. */
export function useContinuityDirectory(initial: FamilyContinuityDirectoryPage | null) {
  const [pages, setPages] = useState<FamilyContinuityDirectoryPage[]>(initial ? [initial] : [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(
    initial ? null : 'Não foi possível conferir os perfis agora. Tente de novo.',
  )
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const items = pages.flatMap((page) => page.items)
  const cursor = pages.at(-1)?.nextCursor ?? null
  async function load(append = false) {
    if (pending.current || (append && !cursor)) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError(null)
    try {
      const query = append && cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''
      const page = FamilyContinuityDirectoryPageSchema.parse(
        await apiGet<unknown>(`/api/familia/continuidade/perfis${query}`, undefined, {
          signal: controller.signal,
        }),
      )
      if (controller.signal.aborted) return
      if (
        append &&
        page.items.some((item) => items.some((existing) => existing.profileId === item.profileId))
      )
        throw new Error('Diretório inconsistente.')
      setPages(append ? [...pages, page] : [page])
    } catch (cause) {
      if (!controller.signal.aborted) setError(continuityFailure(cause).message)
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  function changed() {
    // Uma leitura iniciada antes da escrita não pode recolocar o convite já retirado.
    pending.current?.abort()
    pending.current = null
    void load()
  }
  return { items, loaded: pages.length > 0, busy, error, cursor, load, changed }
}
