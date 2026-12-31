'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'
import type { RankingLeaderboardView } from '@/lib/types'

/** Só existe enquanto o menu da conta está aberto. A própria linha vem
 * em me, mesmo quando o perfil está fora da primeira posição. */
export function PosicaoDoMenu() {
  const [posicao, setPosicao] = useState<number | null>(null)
  useEffect(() => {
    const pedido = new AbortController()
    void apiGet<RankingLeaderboardView>('/api/members/gamification/ranking?limit=1', undefined, {
      signal: pedido.signal,
    })
      .then((placar) => {
        const linha = placar.me
        if (!pedido.signal.aborted && linha?.isMe && linha.position > 0) setPosicao(linha.position)
      })
      .catch(() => {
        // A posição é opcional. Sem autorização ou sem resposta, mantemos o espaço da linha.
      })
    return () => pedido.abort()
  }, [])
  return posicao ? <>{posicao}º no ranking</> : <span aria-hidden>&nbsp;</span>
}
