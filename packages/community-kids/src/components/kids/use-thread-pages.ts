'use client'

import type { MuralOrigin } from '@sistemazero/member-shell/components/mural-origin'
import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiGet } from '@/lib/api'
import type { HubPage, HubThreadView } from '@/lib/types'
import { listaQuery, type MuralSort } from './mural-sort'

const enc = encodeURIComponent

/** A turma filtra autores da oficina. Ao escolher a equipe, voltamos à ordem da faixa. */
export function useMuralFilters(turma = false, inicial: MuralSort = 'activity') {
  const [origin, setOrigin] = useState<MuralOrigin>('all')
  const [sort, setSort] = useState<MuralSort>(turma ? 'turma' : inicial)
  function onOriginChange(next: MuralOrigin) {
    if (next === 'team' && sort === 'turma') setSort('activity')
    setOrigin(next)
  }
  function onSortChange(next: MuralSort) {
    if (next === 'turma') setOrigin('all')
    setSort(next)
  }
  return { origin, sort, onOriginChange, onSortChange }
}

/**
 * A lista de tópicos de um canal (o Clube e o Mural) e as páginas dela, por cursor.
 *
 * O cursor do hub carrega a ORDEM do filtro do Mural, então trocar de filtro (ou de canal) é
 * recomeçar a lista, nunca continuar a de antes. Cada recomeço abre uma VEZ nova, e uma página
 * pedida na vez anterior que chega depois é descartada (full review de 11/09/2026). Antes, um
 * "Carregar mais" em voo na ordem antiga resolvia depois da troca de filtro e misturava as duas
 * listas; e, até a primeira página nova chegar, o botão seguia na tela com o cursor antigo, que o
 * hub recusa na ordem nova.
 */
export function useThreadPages(
  channelId: string | null,
  sort: MuralSort,
  onAudienceChange?: () => void,
  /** O Mural do Construtor: cada post traz o primeiro comentário (ver `listaQuery`). */
  primeiroComentario = false,
  origin: MuralOrigin = 'all',
) {
  const [threads, setThreads] = useState<HubThreadView[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const turn = useRef(0)
  const band = useRef<HubPage<HubThreadView>['audienceBand']>(undefined)

  /** Recomeça a lista e devolve a vez desta carga. Sem cursor, some o "Carregar mais". */
  const restart = useCallback(() => {
    turn.current += 1
    setThreads([])
    setCursor(null)
    setHasMore(false)
    setLoadingMore(false)
    return turn.current
  }, [])

  /** A carga ainda é a da vez? Um recomeço depois dela a aposenta. */
  const isTurn = useCallback((t: number) => t === turn.current, [])

  const showFirstPage = useCallback(
    (page: HubPage<HubThreadView>) => {
      const changed = band.current !== undefined && band.current !== page.audienceBand
      band.current = page.audienceBand
      setThreads(page.items)
      setCursor(page.nextCursor)
      setHasMore(page.hasMore)
      if (changed) onAudienceChange?.()
    },
    [onAudienceChange],
  )

  /** Muda UM tópico da lista, onde ele está (a reação tocada no cartão). */
  const patch = useCallback((id: string, change: (thread: HubThreadView) => HubThreadView) => {
    setThreads((prev) => prev.map((item) => (item.id === id ? change(item) : item)))
  }, [])

  const loadMore = useCallback(async () => {
    if (!channelId || !cursor || loadingMore) return
    const t = turn.current
    setLoadingMore(true)
    try {
      const page = await apiGet<HubPage<HubThreadView>>(
        `/api/hub/channels/${enc(channelId)}/threads?cursor=${enc(cursor)}${listaQuery(sort, primeiroComentario, '&', origin)}`,
      )
      if (t !== turn.current) return
      if (band.current !== page.audienceBand) {
        restart()
        onAudienceChange?.()
        return
      }
      setThreads((prev) => [...prev, ...page.items])
      setCursor(page.nextCursor)
      setHasMore(page.hasMore)
    } catch (error) {
      if (t === turn.current && (error as ApiError).code === 'MURAL_BAND_CHANGED') {
        restart()
        onAudienceChange?.()
        return
      }
      // A mensagem do hub (um cursor recusado, por exemplo) não é para criança.
      if (t === turn.current) toast.error('Não consegui trazer mais agora. Tente de novo!')
    } finally {
      if (t === turn.current) setLoadingMore(false)
    }
  }, [channelId, cursor, loadingMore, sort, origin, primeiroComentario, restart, onAudienceChange])

  // A busca da primeira página (ordem e primeiro comentário): quem carrega a lista usa esta.
  const firstPageQuery = listaQuery(sort, primeiroComentario, '?', origin)
  return {
    threads,
    hasMore,
    loadingMore,
    restart,
    isTurn,
    showFirstPage,
    loadMore,
    firstPageQuery,
    patch,
  }
}
