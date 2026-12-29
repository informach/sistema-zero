import { resumeFamilyEarlyExit } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { operationId?: unknown } | null
  const operationId = typeof body?.operationId === 'string' ? body.operationId : ''
  return forwardUpstream(await resumeFamilyEarlyExit(operationId))
}
