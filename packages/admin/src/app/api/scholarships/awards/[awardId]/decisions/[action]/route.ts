import { forwardUpstream } from '@/server/forward'
import { decideScholarship } from '@/server/scholarships'

export async function POST(
  request: Request,
  context: { params: Promise<{ awardId: string; action: string }> },
) {
  const { awardId, action } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await decideScholarship(awardId, action, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
