import { revokeFamilyPriceApproval } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await revokeFamilyPriceApproval(id, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
