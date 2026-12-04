import { forwardUpstream } from '@/server/forward'
import { getTeamSettings, saveTeamSettings } from '@/server/team'

export const dynamic = 'force-dynamic'

export async function GET() {
  const result = forwardUpstream(await getTeamSettings())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await saveTeamSettings(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
