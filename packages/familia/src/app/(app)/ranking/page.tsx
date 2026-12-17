import { PageBand } from '@/components/community/page'
import { ComunidadeTabs } from '@/components/familia/comunidade-tabs'
import { AVISO_RANKING_EQUIPE, readAdultScoreboard } from '@/lib/adult-scoreboard'
import { isOwnAdultAccountSession, isTeamAccount } from '@/server/own-account'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { RankingClient } from './ranking-client'
export const dynamic = 'force-dynamic'
export default async function RankingPage() {
  const session = await getSession()
  if (isTeamAccount(session))
    return (
      <PageBand kicker="Comunidade" title="Ranking e liga" lead={AVISO_RANKING_EQUIPE}>
        <ComunidadeTabs current="ranking" />
      </PageBand>
    )
  const [ranking, league] = await Promise.all([
    shell.members.getRankingReadonly({ limit: 20 }).catch(() => null),
    shell.members.getLeagueReadonly().catch(() => null),
  ])
  return (
    <RankingClient
      key={session?.id}
      viewerId={session && isOwnAdultAccountSession(session) ? session.id : null}
      initial={readAdultScoreboard(ranking)}
      league={readAdultScoreboard(league)}
    />
  )
}
