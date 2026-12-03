import { grantManualAccess } from '@/server/access-rights'
import { forwardUpstream } from '@/server/forward'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await grantManualAccess(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
