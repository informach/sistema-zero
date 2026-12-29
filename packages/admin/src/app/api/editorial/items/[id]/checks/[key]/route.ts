import { setEditorialCheck } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string; key: string }> },
) {
  const { id, key } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await setEditorialCheck(id, key, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
