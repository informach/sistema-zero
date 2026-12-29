import { readAccessShadow } from '@/server/access-rights'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const days = Number(new URL(request.url).searchParams.get('days') ?? '7')
  const result = forwardUpstream(await readAccessShadow(days))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
