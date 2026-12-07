'use client'

import { usePlatform } from '@/components/admin/platform-provider'
import { BandScoreboardContent } from './band-scoreboard-content'
import { RankingContent } from './ranking-content'

/**
 * Famílias › XP e liga. No Kids, o placar de cada faixa (trilhas por faixa, U4); na Família (os
 * adultos são todos Realizador, sem faixa nem chave dos pais), o XP acumulado de sempre.
 */
export default function RankingPage() {
  const platform = usePlatform()
  return platform === 'kids' ? (
    <BandScoreboardContent key={platform} />
  ) : (
    <RankingContent key={platform} platform={platform} />
  )
}
