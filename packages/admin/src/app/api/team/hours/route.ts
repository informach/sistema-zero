import { forwardUpstream } from '@/server/forward'
import { getTeamHours } from '@/server/team'

export const dynamic = 'force-dynamic'

/** As horas da equipe: `?semana=AAAA-MM-DD` (uma segunda-feira) ou a semana atual. */
export async function GET(request: Request) {
  const week = new URL(request.url).searchParams.get('semana') ?? undefined
  const result = forwardUpstream(await getTeamHours(week))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
