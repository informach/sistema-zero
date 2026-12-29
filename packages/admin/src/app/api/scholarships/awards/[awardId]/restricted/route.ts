import { forwardUpstream } from '@/server/forward'
import { readScholarshipRestricted } from '@/server/scholarships'

export const dynamic = 'force-dynamic'
export async function GET(_request: Request, context: { params: Promise<{ awardId: string }> }) {
  const { awardId } = await context.params
  const result = forwardUpstream(await readScholarshipRestricted(awardId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
