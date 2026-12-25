import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { readScoreboard, type ScoreboardRead } from '@sistemazero/member-shell/lib/scoreboard'
import { redirect } from 'next/navigation'
import { RankingELiga, type SituacaoDoPlacar } from '@/components/kids/espaco/ranking'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { LeagueMeView, RankingLeaderboardView } from '@/lib/types'
import {
  checkStudioAccessReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getRankingReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { rankingFrame } from '@/server/ranking-frame'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const SITUACAO: Readonly<Record<ScoreboardRead<unknown>['state'], SituacaoDoPlacar>> = {
  ok: 'ok',
  // Não veio agora: a tela oferece "Tentar de novo".
  unavailable: 'ok',
  'hidden-by-parent': 'desligado',
  'not-in-plan': 'fora',
  'classification-required': 'conferir',
}

export default async function RankingPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')

  const [rankingRes, leagueRes, studioRes, gamRes, unlocksRes] = await Promise.all([
    getRankingReadonly({ limit: 20 }).catch(() => null),
    getLeagueReadonly().catch(() => null),
    // O jogo publicado no Mural só aparece como fonte de XP para quem abre o Estúdio livre: produto
    // vendido à parte não vira caminho para quem não o tem. São as mesmas leituras do layout, uma
    // vez por pedido, e sem resposta o cartão só some.
    checkStudioAccessReadonly().catch(() => null),
    getGamificationReadonly().catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
  ])
  const mes = readScoreboard<RankingLeaderboardView>(rankingRes)
  const liga = readScoreboard<LeagueMeView>(leagueRes)
  const gamification = gamRes?.status === 200 ? gamRes.body : null
  const quadro = rankingFrame({
    viewerId: session.id,
    ranking: mes.state === 'ok' ? mes.data : null,
    league: liga.state === 'ok' ? liga.data : null,
    ...(gamification?.platform?.state === 'ready'
      ? { presentationBand: gamification.platform.presentationBand }
      : {}),
  })
  // A chave da família vale para os dois placares.
  const desligado = [mes.state, liga.state].includes('hidden-by-parent')
  return (
    <>
      <FocusRefresh />
      <RankingELiga
        key={quadro.key}
        liga={{ situacao: desligado ? 'desligado' : SITUACAO[liga.state], dados: quadro.league }}
        mes={{ situacao: desligado ? 'desligado' : SITUACAO[mes.state], dados: quadro.ranking }}
        podePublicar={canOpenFreeStudio(
          studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true,
          learnerTools(gamification),
          unlocksRes,
        )}
      />
    </>
  )
}
