import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { Trophy } from 'lucide-react'
import { redirect } from 'next/navigation'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { backToSection } from '@/components/kids/nav'
import { bandName } from '@/lib/band-tracks'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { LeagueMeView, RankingLeaderboardView } from '@/lib/types'
import {
  ageBandsReadonly,
  checkStudioAccessReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getRankingReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { RankingHub } from './ranking-hub'

export const dynamic = 'force-dynamic'

export default async function RankingPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')

  const [rankingRes, leagueRes, studioRes, gamRes, unlocksRes, catalog] = await Promise.all([
    getRankingReadonly({ limit: 20 }).catch(() => null),
    getLeagueReadonly().catch(() => null),
    // O jogo publicado no Mural só aparece como fonte de XP para quem abre o Estúdio
    // livre (posse do produto e o nível da jornada): produto vendido à parte não vira
    // caminho para quem não o tem. As duas buscas são as mesmas do layout (deduplicadas
    // por request) e, num soluço, o cartão só some.
    checkStudioAccessReadonly().catch(() => null),
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
  ])
  // Lote 12: "fora do acesso desta conta" e "os pais desligaram o ranking" são recados neutros,
  // não "Placar em pausa".
  const rankingRead = readScoreboard<RankingLeaderboardView>(rankingRes)
  const leagueRead = readScoreboard<LeagueMeView>(leagueRes)
  const ranking = rankingRead.state === 'ok' ? rankingRead.data : null
  const league = leagueRead.state === 'ok' ? leagueRead.data : null
  // Trilhas por faixa (G1): o placar é o da faixa de quem vê; o mês é o do ranking lido.
  const gamification = gamRes?.status === 200 ? gamRes.body : null
  const band = ranking?.band ?? league?.band ?? gamification?.ageBand?.band ?? null
  const bandLabel = band ? bandName(band, catalog) : null
  const month = monthName(ranking?.monthKey)
  const canPublish = canOpenFreeStudio(
    studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true,
    learnerTools(gamification),
    unlocksRes,
  )

  return (
    <>
      <FocusRefresh />
      {/* O hub traz as próprias faixas: as abas moram na faixa creme do cabeçalho e
          mudam o conteúdo da faixa de baixo, então o estado precisa estar nas duas. */}
      <RankingHub
        header={
          <KidsPageHeader
            back={backToSection('/ranking')}
            eyebrow={bandLabel ? `Placar da faixa ${bandLabel}` : 'Placar da sua faixa'}
            eyebrowIcon={Trophy}
            title="Ranking dos Criadores"
            subtitle={`No ranking do mês vale o XP de ${month ?? 'cada mês'}. Na sua liga, a disputa recomeça toda semana. Você disputa com quem também está na ${bandLabel ? `faixa ${bandLabel}` : 'sua faixa'}.`}
          />
        }
        initialRanking={ranking}
        league={league}
        rankingOutside={rankingRead.state === 'not-in-plan'}
        leagueOutside={leagueRead.state === 'not-in-plan'}
        hiddenByParent={
          rankingRead.state === 'hidden-by-parent' || leagueRead.state === 'hidden-by-parent'
        }
        canPublish={canPublish}
        bandLabel={bandLabel}
      />
    </>
  )
}

/** O nome do mês do ranking (`m:2026-12` → "dezembro"); `null` sem a chave ou fora do formato. */
function monthName(monthKey: string | undefined): string | null {
  const match = /^m:(d{4})-(d{2})$/.exec(monthKey ?? '')
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 15))
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(date)
}
