import { readIdeas, writeIdea } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

export async function GET() {
  const result = forwardUpstream(await readIdeas())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await writeIdea(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
