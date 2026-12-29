import { forwardUpstream } from '@/server/forward'
import { listScholarshipAwards, nominateScholarship } from '@/server/scholarships'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const result = forwardUpstream(await listScholarshipAwards(new URL(request.url).searchParams))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await nominateScholarship(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
