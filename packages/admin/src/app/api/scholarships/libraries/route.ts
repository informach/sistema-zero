import { forwardUpstream } from '@/server/forward'
import { listScholarshipLibraries } from '@/server/scholarships'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const result = forwardUpstream(await listScholarshipLibraries(new URL(request.url).searchParams))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
