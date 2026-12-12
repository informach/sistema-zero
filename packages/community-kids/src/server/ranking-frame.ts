import { createHash } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LeagueMeView, RankingLeaderboardView } from '@/lib/types'

/** Uma renderização não combina placares de faixas diferentes, inclusive respostas paralelas no aniversário. */
export function rankingFrame(input: {
  viewerId: string
  ranking: RankingLeaderboardView | null
  league: LeagueMeView | null
  presentationBand?: AgeBand | null
}) {
  let { ranking, league } = input
  if (input.presentationBand !== undefined) {
    if (ranking?.band !== input.presentationBand) ranking = null
    if (league?.band !== input.presentationBand) league = null
  }
  if (ranking && league && ranking.band !== league.band) {
    ranking = null
    league = null
  }
  // Uma atualização SSR troca integralmente o estado paginado; promessas da instância antiga não entram na nova.
  const key = createHash('sha256')
    .update(JSON.stringify([input.viewerId, ranking, league]))
    .digest('hex')
  return { key, ranking, league }
}
