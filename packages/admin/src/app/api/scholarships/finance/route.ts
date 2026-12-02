import { forwardUpstream } from '@/server/forward'
import { readScholarshipFinance } from '@/server/scholarships'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await readScholarshipFinance())
  result.headers.set('cache-control', 'private, no-store')
  return result
}
