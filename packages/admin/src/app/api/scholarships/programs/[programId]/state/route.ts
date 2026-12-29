import { forwardUpstream } from '@/server/forward'
import { transitionScholarshipProgram } from '@/server/scholarships'

export async function POST(request: Request, context: { params: Promise<{ programId: string }> }) {
  const { programId } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await transitionScholarshipProgram(programId, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
