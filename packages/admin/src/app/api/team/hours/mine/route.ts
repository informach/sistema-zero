import { forwardUpstream } from '@/server/forward'
import { getOwnTeamHours } from '@/server/team'
export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const week = new URL(request.url).searchParams.get('semana') ?? undefined
  const result = forwardUpstream(await getOwnTeamHours(week))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
