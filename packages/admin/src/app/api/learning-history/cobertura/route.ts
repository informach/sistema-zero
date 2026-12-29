import { forwardUpstream } from '@/server/forward'
import { getLearningHistoryCoverage } from '@/server/learning-history'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await getLearningHistoryCoverage())
  result.headers.set('cache-control', 'private, no-store')
  return result
}
