'use client'

import { type PublicPortfolioPage, PublicPortfolioPageSchema } from '@sistemazero/core/hub-access'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useState } from 'react'

/** Os projetos públicos de uma criança, com o "Ver mais" e o fechamento quando ela sai do ar. */
export function usePublicPortfolio({
  profileId,
  viewerId,
  initial,
}: {
  profileId: string
  viewerId: string
  initial: PublicPortfolioPage | null
}) {
  const [page, setPage] = useState(initial)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(initial === null)
  const [closed, setClosed] = useState(false)
  async function load() {
    setPending(true)
    setFailed(false)
    try {
      const query = page?.nextCursor ? `?cursor=${encodeURIComponent(page.nextCursor)}` : ''
      const response = await sessionFetch(
        `/api/perfil-publico/${encodeURIComponent(profileId)}/projetos${query}`,
        { headers: { 'x-sz-viewer': viewerId } },
      )
      if ([401, 403, 404, 409].includes(response.status)) {
        setPage(null)
        setClosed(true)
        return
      }
      if (!response.ok) throw new Error('unavailable')
      const next = PublicPortfolioPageSchema.parse(await response.json())
      if (next.profileId !== profileId) throw new Error('wrong-profile')
      const previous = page?.items ?? [],
        seen = new Set(previous.map((item) => item.publicationKey))
      setPage({
        ...next,
        items: [...previous, ...next.items.filter((item) => !seen.has(item.publicationKey))],
      })
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }
  return { page, pending, failed, closed, load }
}
