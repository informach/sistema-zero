'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiGet } from '@/lib/api'
import type { RankingLeaderboardView } from '@/lib/types'

const PAGE_SIZE = 20

/**
 * A lista do ranking do mês com o "Ver mais". Se a faixa, o mês ou a sessão mudou no meio, a lista
 * é apagada e a página recomeça (`recomecar`): duas turmas nunca se misturam na mesma lista.
 */
export function useRankingDoMes(
  initialRanking: RankingLeaderboardView | null,
  recomecar: () => void,
) {
  const [items, setItems] = useState(initialRanking?.items ?? [])
  const [nextCursor, setNextCursor] = useState(initialRanking?.nextCursor ?? null)
  const [total, setTotal] = useState(initialRanking?.total ?? 0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [restarting, setRestarting] = useState(false)

  async function loadMore() {
    if (!nextCursor || loadingMore || restarting) return
    setLoadingMore(true)
    try {
      const page = await apiGet<RankingLeaderboardView>(
        `/api/members/gamification/ranking?limit=${PAGE_SIZE}&cursor=${encodeURIComponent(nextCursor)}`,
      )
      if (page.band !== initialRanking?.band || page.monthKey !== initialRanking?.monthKey) {
        setRestarting(true)
        recomecar()
        return
      }
      setItems((current) => [...current, ...page.items])
      setNextCursor(page.nextCursor)
      setTotal(page.total)
    } catch (error) {
      if (
        (error as ApiError).code === 'RANKING_COHORT_CHANGED' ||
        [401, 403].includes((error as ApiError).status)
      ) {
        setRestarting(true)
        setItems([])
        setNextCursor(null)
        setTotal(0)
        recomecar()
        return
      }
      toast.error('Não foi possível carregar mais posições. Tente de novo.')
    } finally {
      setLoadingMore(false)
    }
  }
  return { items, total, hasMore: nextCursor !== null, loadingMore, restarting, loadMore }
}
