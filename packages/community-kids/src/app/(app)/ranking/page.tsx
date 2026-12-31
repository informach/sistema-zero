import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { redirect } from 'next/navigation'
import { RankingELiga } from '@/components/kids/espaco/ranking'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { SITUACAO } from '@/lib/situacao-do-placar'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { LeagueMeView } from '@/lib/types'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { rankingFrame } from '@/server/ranking-frame'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export default async function RankingPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')

  const [leagueRes, studioRes, gamRes, unlocksRes] = await Promise.all([
    getLeagueReadonly().catch(() => null),
    // Reutilizar as leituras do menu nesta requisição. O cartão de XP do Mural
    // ainda exige acesso ao Estúdio livre e as ferramentas da faixa.
    checkCreativeToolsAccessReadonly().catch(() => null),
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
  ])
  const liga = readScoreboard<LeagueMeView>(leagueRes)
  const gamification = gamRes?.status === 200 ? gamRes.body : null
  const quadro = rankingFrame({
    viewerId: session.id,
    ranking: null,
    league: liga.state === 'ok' ? liga.data : null,
    ...(gamification?.platform?.state === 'ready'
      ? { presentationBand: gamification.platform.presentationBand }
      : {}),
  })
  return (
    <>
      <FocusRefresh />
      <RankingELiga
        key={quadro.key}
        liga={{ situacao: SITUACAO[liga.state], dados: quadro.league }}
        faixaEsperada={
          gamification?.platform?.state === 'ready'
            ? gamification.platform.presentationBand
            : quadro.league?.band
        }
        podePublicar={canOpenFreeStudio(
          studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true,
          learnerTools(gamification),
          unlocksRes,
        )}
      />
    </>
  )
}
