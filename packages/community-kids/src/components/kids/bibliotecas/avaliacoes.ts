'use client'

import { ActivityAssessmentCandidatesSchema } from '@sistemazero/core/activity-learning'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'

/** O endereço dos diagnósticos e simulados desta biblioteca, quando ela tem algum. */
export function useAvaliacoes(libraryId: string, ligado: boolean): string | null {
  const [tem, setTem] = useState(false)
  useEffect(() => {
    if (!ligado) return
    const pedido = new AbortController()
    void sessionFetch(`/api/bibliotecas/avaliacoes?${new URLSearchParams({ libraryId })}`, {
      cache: 'no-store',
      signal: pedido.signal,
    })
      .then(async (resposta) => {
        if (!resposta.ok) return
        const { items } = ActivityAssessmentCandidatesSchema.parse(await resposta.json())
        if (!pedido.signal.aborted) setTem(items.length > 0)
      })
      .catch(() => undefined)
    return () => pedido.abort()
  }, [libraryId, ligado])
  return ligado && tem ? `/bibliotecas/${libraryId}/avaliacoes` : null
}
