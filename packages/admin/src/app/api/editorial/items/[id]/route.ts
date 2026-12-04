import { getEditorialItem, updateEditorialItem } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = forwardUpstream(await getEditorialItem(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await updateEditorialItem(id, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
