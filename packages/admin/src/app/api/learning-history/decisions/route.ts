import { forwardUpstream } from '@/server/forward'
import { classifyLearningHistory } from '@/server/learning-history'

export const dynamic = 'force-dynamic'
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await classifyLearningHistory(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
