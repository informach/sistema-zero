import { isOwnAdultAccountSession } from '@/server/own-account'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { RankingClient } from './ranking-client'
export const dynamic = 'force-dynamic'
export default async function RankingPage() {
  const [ranking, league, session] = await Promise.all([
    shell.members.getRankingReadonly({ limit: 20 }).catch(() => null),
    shell.members.getLeagueReadonly().catch(() => null),
    getSession(),
  ])
  return (
    <RankingClient
      viewerId={session && isOwnAdultAccountSession(session) ? session.id : null}
      initial={
        ranking?.status === 200 && ranking.body?.audience === 'adult'
          ? (ranking.body ?? null)
          : null
      }
      league={
        league?.status === 200 && league.body?.audience === 'adult' ? (league.body ?? null) : null
      }
    />
  )
}
