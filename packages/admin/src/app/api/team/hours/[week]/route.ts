import { forwardUpstream } from '@/server/forward'
import { saveMyTeamHours } from '@/server/team'

export const dynamic = 'force-dynamic'

export async function PUT(request: Request, context: { params: Promise<{ week: string }> }) {
  const { week } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await saveMyTeamHours(week, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
