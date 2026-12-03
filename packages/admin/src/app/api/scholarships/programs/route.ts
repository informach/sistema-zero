import { forwardUpstream } from '@/server/forward'
import { createScholarshipProgram, listScholarshipPrograms } from '@/server/scholarships'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await listScholarshipPrograms())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await createScholarshipProgram(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
